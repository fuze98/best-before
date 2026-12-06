// Pure application logic: no DOM, no storage. Shared by the page, the
// service worker and the tests.

import { makeProfile, detectFood } from './foods.js';

export const FREEZER_LEAD = 14; // nudge two weeks before frozen food passes its best
export const COOKED_LEAD = 1;   // cooked food: nudge the day before
export const SOON_WINDOW = 2;   // days beyond the nudge window that count as "coming up"

// ---------------------------------------------------------------- dates ---
// Dates are stored as local calendar days ("YYYY-MM-DD"). Doing the maths on
// UTC midnights keeps it immune to daylight-saving shifts.

const DAY = 86400000;
const pad = (n) => String(n).padStart(2, '0');

export function toISODate(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function toUTC(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDays(iso, n) {
  const d = new Date(toUTC(iso) + n * DAY);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** Whole days from `from` until `to` (negative if `to` is in the past). */
export function daysBetween(from, to) {
  return Math.round((toUTC(to) - toUTC(from)) / DAY);
}

export function isValidISODate(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return false;
  return addDays(iso, 0) === iso;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Sat Dec 12", with the year added when it isn't the reference year. */
export function formatDate(iso, today = toISODate()) {
  const d = new Date(toUTC(iso));
  const base = `${WEEKDAYS[d.getUTCDay()].slice(0, 3)} ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
  return iso.slice(0, 4) === today.slice(0, 4) ? base : `${base}, ${iso.slice(0, 4)}`;
}

/** "today", "tomorrow", "Friday", "in 12 days", "yesterday", "3 days ago". */
export function relativeDay(iso, today) {
  const n = daysBetween(today, iso);
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n === -1) return 'yesterday';
  if (n < 0) return `${-n} days ago`;
  if (n < 7) return WEEKDAYS[new Date(toUTC(iso)).getUTCDay()];
  return `in ${n} days`;
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// ---------------------------------------------------------------- items ---

let idCounter = 0;
export function newId() {
  idCounter = (idCounter + 1) % 1000;
  return `${Date.now().toString(36)}${idCounter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function emptyState() {
  return {
    version: 1,
    items: [],
    log: [],
    settings: { reminderHour: 9, notifications: false },
  };
}

/** Make sure anything loaded from storage or a backup has the right shape. */
export function normalizeState(raw) {
  const base = emptyState();
  if (!raw || typeof raw !== 'object') return base;
  const items = Array.isArray(raw.items) ? raw.items.filter((i) => i && i.id && i.name && isValidISODate(i.expires)) : [];
  return {
    version: 1,
    items,
    log: Array.isArray(raw.log) ? raw.log.slice(-1000) : [],
    settings: { ...base.settings, ...(raw.settings || {}) },
  };
}

/** Everything we know about how this item behaves (category + specific food). */
export function profileOf(item) {
  return makeProfile(item.categoryId, item.foodId);
}

/**
 * Work out the profile for a name, honouring a manually chosen category.
 * If the chosen category differs from what we detected, the specific food
 * no longer applies and we fall back to the category defaults.
 */
export function resolveProfile(name, categoryId) {
  const detected = detectFood(name);
  if (!categoryId || categoryId === detected.categoryId) return detected;
  return makeProfile(categoryId);
}

/**
 * Build a new item from the add form.
 * `expires` may be omitted, in which case we estimate from the food profile.
 * `opened` marks something already opened/cut, which can shorten its life.
 */
export function createItem({ name, expires, categoryId, location, lead, cooked = false, opened = false }, today) {
  const cleanName = String(name || '').trim().replace(/\s+/g, ' ');
  if (!cleanName) throw new Error('Name is required');
  const profile = resolveProfile(cleanName, categoryId);
  const isOpened = Boolean(opened) && profile.openedDays > 0;
  const where = location || (isOpened && profile.after) || profile.where;
  const estimated = !expires;
  let exp = expires || addDays(today, estimateDays(profile, where, cooked));
  if (!isValidISODate(exp)) throw new Error('Invalid date');
  if (isOpened && where !== 'freezer') exp = minDate(exp, addDays(today, profile.openedDays));
  return {
    id: newId(),
    name: cleanName,
    categoryId: profile.categoryId,
    foodId: profile.foodId,
    location: where,
    cooked: Boolean(cooked),
    opened: isOpened,
    openedOn: isOpened ? today : undefined,
    expires: exp,
    estimated,
    start: today,
    lead: Number.isFinite(lead) ? Math.max(0, Math.round(lead)) : defaultLead(profile, cooked, isOpened),
    addedAt: today,
  };
}

const minDate = (a, b) => (a < b ? a : b);

/** Nudge window once opened: proportional to how long it lasts open. */
export function openedLead(openedDays) {
  if (openedDays <= 4) return 1;
  if (openedDays <= 14) return 2;
  if (openedDays <= 60) return 5;
  return 14;
}

export function defaultLead(profile, cooked = false, opened = false) {
  if (cooked) return COOKED_LEAD;
  if (opened) return Math.min(profile.lead, openedLead(profile.openedDays));
  return profile.lead;
}

export function estimateDays(profile, location = 'fridge', cooked = false) {
  if (location === 'freezer' && profile.where !== 'freezer') return profile.freezerDays || 90;
  if (cooked) return profile.cookedDays || 4;
  return profile.defaultDays;
}

/** The base food name without any "(cooked)" / "(thawed)" suffixes. */
export function baseName(name) {
  return String(name).replace(/\s*\((cooked|thawed)\)\s*$/i, '').trim();
}

// ---------------------------------------------------------------- status --

export function leadFor(item) {
  return item.location === 'freezer' ? FREEZER_LEAD : item.lead;
}

export function canCook(item) {
  if (item.cooked) return false;
  const p = profileOf(item);
  if (item.location === 'freezer') return p.where === 'freezer' && p.primary === 'cook' && p.cookedDays > 0;
  return p.cookedDays > 0;
}

export function canFreeze(item) {
  if (item.location === 'freezer') return false;
  return item.cooked ? true : profileOf(item).freezerDays > 0;
}

/** Can this be marked as opened (or cut)? Only once, and only if it matters. */
export function canOpen(item) {
  if (item.opened || item.cooked) return false;
  const p = profileOf(item);
  if (!(p.openedDays > 0)) return false;
  return item.location !== 'freezer' || p.where === 'freezer';
}

export function canThaw(item) {
  return item.location === 'freezer' && (item.cooked ? true : profileOf(item).thawDays > 0);
}

/** The single most useful action for this item right now. */
export function primaryAction(item) {
  if (canThaw(item)) return 'thaw';
  const p = profileOf(item);
  if (canCook(item) && p.primary === 'cook') return 'cook';
  return 'eat';
}

const VERBS = { cook: 'Cook', eat: 'Eat', thaw: 'Thaw' };
const USE_CATEGORIES = new Set(['sauce', 'canned', 'dry', 'milk', 'cheese', 'drinks', 'yogurt', 'greens', 'eggs', 'frozen']);

/** "Eat" for meals and snacks, "Use" for ingredients like milk or mayo. */
export function eatVerb(item) {
  if (item.cooked) return 'Eat';
  return USE_CATEGORIES.has(item.categoryId) ? 'Use' : 'Eat';
}
const DONE_LABEL = { cook: 'Cooked it', eat: 'Used it', thaw: 'Thawed it', open: 'Opened it', cut: 'Cut it' };

export function actionLabel(action, item) {
  if (action === 'open' && item) return DONE_LABEL[profileOf(item).openVerb === 'cut' ? 'cut' : 'open'];
  return DONE_LABEL[action] || action;
}

/**
 * Work out where an item stands.
 *   level: 'expired' | 'act' | 'soon' | 'fresh'
 *   title: the instruction shown to the user, e.g. "Cook today"
 *   detail: supporting text, e.g. "Best before tomorrow"
 *   progress: 0..1 share of its life remaining
 */
export function getStatus(item, today) {
  const daysLeft = daysBetween(today, item.expires);
  const lead = leadFor(item);
  const action = primaryAction(item);
  const verb = action === 'eat' ? eatVerb(item) : VERBS[action];
  const what = expiryLabel(item);
  const total = Math.max(1, daysBetween(item.start || item.addedAt || today, item.expires));
  const progress = Math.max(0, Math.min(1, daysLeft / total));

  let level;
  let title;
  if (daysLeft < 0) {
    level = 'expired';
    title = item.location === 'freezer' ? 'Use or toss' : 'Check it';
  } else if (daysLeft <= lead) {
    level = 'act';
    if (action === 'thaw' && daysLeft > 1) title = 'Thaw soon';
    else if (daysLeft > 2 && lead > 3) title = `${verb} within ${daysLeft} days`;
    else title = `${verb} today`;
  } else if (daysLeft <= lead + SOON_WINDOW) {
    level = 'soon';
    title = `${verb} ${daysLeft - lead === 1 ? 'tomorrow' : 'soon'}`;
  } else {
    level = 'fresh';
    title = 'Fresh';
  }

  let detail;
  if (daysLeft < 0) detail = `${what} ${relativeDay(item.expires, today)}`;
  else if (daysLeft === 0) detail = `${what} today — last day`;
  else if (daysLeft >= 7) detail = `${what} ${formatDate(item.expires, today)}`;
  else detail = `${what} ${relativeDay(item.expires, today)}`;

  return { level, title, detail, daysLeft, lead, action, progress, urgency: daysLeft - lead };
}

export function expiryLabel(item) {
  if (item.location === 'freezer') return 'Best quality until';
  if (item.cooked) return 'Good until';
  if (item.opened) return 'Use by';
  return 'Best before';
}

const LEVEL_RANK = { expired: 0, act: 1, soon: 2, fresh: 3 };

/** Items grouped into the sections shown on the home screen. */
export function groupItems(items, today) {
  const withStatus = items.map((item) => ({ item, status: getStatus(item, today) }));
  withStatus.sort((a, b) =>
    LEVEL_RANK[a.status.level] - LEVEL_RANK[b.status.level] ||
    a.status.urgency - b.status.urgency ||
    a.status.daysLeft - b.status.daysLeft ||
    a.item.name.localeCompare(b.item.name));
  const groups = { today: [], soon: [], fresh: [], freezer: [] };
  for (const entry of withStatus) {
    const { level } = entry.status;
    if (level === 'expired' || level === 'act') groups.today.push(entry);
    else if (entry.item.location === 'freezer') groups.freezer.push(entry);
    else if (level === 'soon') groups.soon.push(entry);
    else groups.fresh.push(entry);
  }
  return groups;
}

// --------------------------------------------------------------- actions --

/**
 * Apply a user action to the state. Returns { state, message } where state is
 * a new object (the input is not mutated) and message describes what
 * happened, for the undo toast.
 */
export function applyAction(state, id, action, today) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return { state, message: null };
  const others = state.items.filter((i) => i.id !== id);
  const p = profileOf(item);
  const name = baseName(item.name);
  const logEntry = (outcome) => ({ name: item.name, categoryId: item.categoryId, outcome, date: today });

  switch (action) {
    case 'cook': {
      const days = p.cookedDays || 4;
      const cooked = {
        ...item,
        opened: false,
        openedOn: undefined,
        id: newId(),
        name: `${name} (cooked)`,
        cooked: true,
        location: 'fridge',
        start: today,
        expires: addDays(today, days),
        estimated: false,
        lead: COOKED_LEAD,
        notifiedOn: undefined,
        snoozedUntil: undefined,
        from: item.id,
      };
      return {
        state: { ...state, items: [...others, cooked], log: [...state.log, logEntry('cooked')] },
        message: `${name} cooked — good in the fridge until ${relativeDay(cooked.expires, today)}`,
        newId: cooked.id,
      };
    }
    case 'eat':
      return {
        state: { ...state, items: others, log: [...state.log, logEntry('eaten')] },
        message: `Nice — ${name} saved from the bin`,
      };
    case 'toss':
      return {
        state: { ...state, items: others, log: [...state.log, logEntry('tossed')] },
        message: `${name} tossed`,
      };
    case 'delete':
      return { state: { ...state, items: others }, message: `${name} removed` };
    case 'freeze': {
      const days = item.cooked ? 90 : p.freezerDays || 90;
      const frozen = {
        ...item,
        location: 'freezer',
        start: today,
        expires: addDays(today, days),
        estimated: false,
        notifiedOn: undefined,
        snoozedUntil: undefined,
      };
      return {
        state: { ...state, items: [...others, frozen] },
        message: `${name} frozen — best within ${plural(Math.round(days / 30), 'month')}`,
      };
    }
    case 'thaw': {
      const days = item.cooked ? 3 : p.thawDays || 2;
      const thawed = {
        ...item,
        location: 'fridge',
        start: today,
        expires: addDays(today, days),
        estimated: false,
        lead: item.cooked ? COOKED_LEAD : Math.min(item.lead, days),
        notifiedOn: undefined,
        snoozedUntil: undefined,
      };
      return {
        state: { ...state, items: [...others, thawed] },
        message: `${name} moved to the fridge — use by ${relativeDay(thawed.expires, today)}`,
      };
    }
    case 'open': {
      if (!canOpen(item)) return { state, message: null };
      const days = p.openedDays;
      const limit = addDays(today, days);
      const opened = {
        ...item,
        opened: true,
        openedOn: today,
        expires: item.location === 'freezer' ? item.expires : minDate(item.expires, limit),
        start: today,
        estimated: false,
        lead: Math.min(item.lead, openedLead(days)),
        location: p.after && item.location !== 'freezer' ? p.after : item.location,
        notifiedOn: undefined,
        snoozedUntil: undefined,
      };
      const verb = p.openVerb === 'cut' ? 'cut' : 'opened';
      const move = opened.location !== item.location ? ` Keep it in the ${opened.location}.` : '';
      const within = days >= 60 && days % 30 < 5 ? plural(Math.round(days / 30), 'month') : plural(days, 'day');
      return {
        state: { ...state, items: state.items.map((i) => (i.id === id ? opened : i)) },
        message: `${name} ${verb} — use within ${within}.${move}`,
      };
    }
    case 'snooze': {
      const snoozed = { ...item, snoozedUntil: addDays(today, 1) };
      return {
        state: { ...state, items: state.items.map((i) => (i.id === id ? snoozed : i)) },
        message: `OK, I'll remind you about ${name} tomorrow`,
      };
    }
    default:
      throw new Error(`Unknown action: ${action}`);
  }
}

export function updateItem(state, id, changes) {
  return { ...state, items: state.items.map((i) => (i.id === id ? { ...i, ...changes, notifiedOn: undefined } : i)) };
}

// ---------------------------------------------------------- notifications --

/** Items that deserve a push notification today. */
export function itemsNeedingReminder(items, today) {
  return items.filter((item) => {
    if (item.snoozedUntil && item.snoozedUntil > today) return false;
    if (item.notifiedOn === today) return false;
    const s = getStatus(item, today);
    // Remind while in the action window, and once more the day after it passes.
    return s.level === 'act' || (s.level === 'expired' && s.daysLeft >= -1);
  });
}

/**
 * Decide whether to send a reminder now, and what it should say.
 * Returns null when nothing should be sent. `now` is a Date.
 */
export function buildReminder(state, now = new Date()) {
  const today = toISODate(now);
  if (now.getHours() < (state.settings.reminderHour ?? 9)) return null;
  const due = itemsNeedingReminder(state.items, today);
  if (!due.length) return null;

  const ranked = due
    .map((item) => ({ item, status: getStatus(item, today) }))
    .sort((a, b) => a.status.urgency - b.status.urgency);
  const ids = ranked.map((r) => r.item.id);

  if (ranked.length === 1) {
    const { item, status } = ranked[0];
    const name = baseName(item.name);
    const title = actionHeadline(item, status);
    return {
      title,
      body: `${status.detail}. ${hintFor(item, status)}`,
      tag: 'best-before-daily',
      ids,
      itemId: item.id,
      action: status.action,
    };
  }

  const lines = ranked.slice(0, 4).map(({ item, status }) => `• ${baseName(item.name)} — ${status.title.toLowerCase()}`);
  if (ranked.length > 4) lines.push(`…and ${ranked.length - 4} more`);
  const cookCount = ranked.filter((r) => r.status.action === 'cook').length;
  return {
    title: cookCount === ranked.length
      ? `${plural(ranked.length, 'thing')} to cook today`
      : `${plural(ranked.length, 'food')} need using`,
    body: lines.join('\n'),
    tag: 'best-before-daily',
    ids,
  };
}

/** A full-sentence instruction, e.g. "Cook your chicken today". */
export function actionHeadline(item, status) {
  const lower = baseName(item.name).toLowerCase();
  if (status.level === 'expired') return `Check your ${lower}`;
  if (status.title === 'Thaw soon') return `Time to thaw your ${lower}`;
  if (/ today$/.test(status.title)) return `${status.title.replace(/ today$/, '')} your ${lower} today`;
  return status.title.replace(/^(\w+)/, `$1 your ${lower}`);
}

function hintFor(item, status) {
  const p = profileOf(item);
  if (status.level === 'expired') return 'Give it a look and a sniff before using.';
  if (status.action === 'cook') return `Once cooked it keeps ${plural(p.cookedDays, 'more day')}.`;
  if (status.action === 'thaw') return 'Move it to the fridge to use this week.';
  if (canFreeze(item)) return 'Not going to get to it? Freeze it.';
  return 'Use it up before it goes to waste.';
}

/** Options for showNotification(), shared by the page and the service worker. */
export function reminderOptions(reminder) {
  const done = { cook: 'Cooked it', thaw: 'Thawed it', eat: 'Used it' };
  return {
    body: reminder.body,
    tag: reminder.tag,
    renotify: true,
    icon: './icons/icon-192.png',
    badge: './icons/badge-96.png',
    data: { itemId: reminder.itemId || null },
    actions: reminder.itemId
      ? [{ action: reminder.action, title: done[reminder.action] }, { action: 'snooze', title: 'Remind me tomorrow' }]
      : [],
  };
}

export function markNotified(state, ids, today) {
  const set = new Set(ids);
  return { ...state, items: state.items.map((i) => (set.has(i.id) ? { ...i, notifiedOn: today } : i)) };
}

export function attentionCount(items, today) {
  return items.filter((i) => {
    const l = getStatus(i, today).level;
    return l === 'act' || l === 'expired';
  }).length;
}

// ----------------------------------------------------------------- stats --

export function stats(log, today, days = 30) {
  const since = addDays(today, -days);
  const recent = log.filter((e) => e.date > since);
  const saved = recent.filter((e) => e.outcome === 'eaten').length;
  const tossed = recent.filter((e) => e.outcome === 'tossed').length;
  const cooked = recent.filter((e) => e.outcome === 'cooked').length;
  return { saved, tossed, cooked, rate: saved + tossed ? Math.round((saved / (saved + tossed)) * 100) : null };
}

// -------------------------------------------------------------- calendar --

/** An .ics calendar event that reminds you on the day to act. */
export function toICS(item, today, now = new Date()) {
  const status = getStatus(item, today);
  const when = status.daysLeft <= status.lead ? today : addDays(item.expires, -status.lead);
  const d = when.replace(/-/g, '');
  const end = addDays(when, 1).replace(/-/g, '');
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const name = baseName(item.name);
  const verb = { cook: 'Cook', eat: 'Use', thaw: 'Thaw' }[status.action];
  const esc = (s) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Best Before//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${item.id}-${d}@best-before`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${d}`,
    `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${esc(`${verb} the ${name.toLowerCase()}`)}`,
    `DESCRIPTION:${esc(`Best before ${formatDate(item.expires, today)}. Don't let it go to waste!`)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(`${verb} the ${name.toLowerCase()} today`)}`,
    'TRIGGER:PT9H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
