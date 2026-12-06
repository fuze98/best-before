import { CATEGORIES, SUGGESTIONS, detectFood } from './foods.js';
import {
  toISODate, addDays, daysBetween, formatDate, relativeDay, createItem, getStatus, groupItems, applyAction,
  updateItem, buildReminder, reminderOptions, markNotified, attentionCount, stats, toICS, canCook, canFreeze,
  primaryAction, actionLabel, baseName, estimateDays, defaultLead, normalizeState, leadFor, profileOf, resolveProfile,
  canOpen, canThaw, expiryLabel, actionHeadline,
} from './core.js';
import { loadState, saveState, requestPersistence } from './store.js';

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const today = () => toISODate();

let state;
let swReg = null;

// ------------------------------------------------------------- persistence

async function commit(next, { undoable = null } = {}) {
  const prev = state;
  state = next;
  render();
  await saveState(state);
  updateBadge();
  if (undoable) showToast(undoable, async () => { state = prev; render(); await saveState(state); updateBadge(); });
}

async function reload() {
  state = await loadState();
  render();
}

// ------------------------------------------------------------------ render

const SECTIONS = [
  { key: 'today', title: 'Deal with today', empty: null },
  { key: 'soon', title: 'Coming up', empty: null },
  { key: 'fresh', title: 'Fresh', empty: null },
  { key: 'freezer', title: 'Freezer', empty: null },
];

function render() {
  const t = today();
  $('#today-label').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const groups = groupItems(state.items, t);
  renderHero(groups, t);
  renderBanner();

  const list = $('#list');
  if (!state.items.length) {
    list.innerHTML = '';
    return;
  }
  list.innerHTML = SECTIONS.filter((s) => groups[s.key].length).map((s) => `
    <section class="group group-${s.key}">
      <h2>${s.title} <span class="count">${groups[s.key].length}</span></h2>
      <ul class="cards">${groups[s.key].map((e) => card(e, s.key)).join('')}</ul>
    </section>`).join('');
}

function renderHero(groups, t) {
  const hero = $('#hero');
  const s = stats(state.log, t);
  const statLine = s.saved + s.tossed > 0
    ? `<p class="stat">Last 30 days: <b>${s.saved}</b> used up · <b>${s.tossed}</b> tossed${s.rate !== null ? ` · <b>${s.rate}%</b> saved` : ''}</p>`
    : '';

  if (!state.items.length) {
    hero.className = 'hero empty';
    hero.innerHTML = `
      <div class="hero-emoji" aria-hidden="true">🧺</div>
      <h2>Nothing tracked yet</h2>
      <p>Back from the shops? Add what you bought and its best-before date. I'll tell you when to cook it or eat it — before it goes to waste.</p>
      ${statLine}`;
    return;
  }
  const urgent = groups.today;
  if (urgent.length) {
    const cook = urgent.filter((e) => e.status.action === 'cook' && e.status.level !== 'expired');
    const headline = urgent.length === 1
      ? esc(actionHeadline(urgent[0].item, urgent[0].status))
      : cook.length === urgent.length ? `${urgent.length} things to cook today` : `${urgent.length} things need you today`;
    hero.className = 'hero alert';
    hero.innerHTML = `
      <p class="eyebrow">Today</p>
      <h2>${headline}</h2>
      <p>${urgent.length === 1 ? esc(urgent[0].status.detail) : esc(urgent.slice(0, 3).map((e) => baseName(e.item.name)).join(', ') + (urgent.length > 3 ? '…' : ''))}</p>
      ${statLine}`;
    return;
  }
  const next = [...groups.soon, ...groups.fresh, ...groups.freezer][0];
  const when = next ? addDays(next.item.expires, -leadFor(next.item)) : null;
  hero.className = 'hero calm';
  hero.innerHTML = `
    <p class="eyebrow">All good</p>
    <h2>Nothing needs you today</h2>
    ${next ? `<p>Next up: ${esc(baseName(next.item.name))} — ${next.status.action === 'cook' ? 'cook' : next.status.action === 'thaw' ? 'thaw' : 'use'} it ${esc(relativeDay(when, today()) === 'today' ? 'soon' : relativeDay(when, today()).replace(/^(\w+day)$/, 'on $1'))}.</p>` : ''}
    ${statLine}`;
}

function card({ item, status }, group) {
  const p = profileOf(item);
  const quick = group === 'today' || group === 'soon';
  const pct = Math.round(status.progress * 100);
  const tags = [
    item.location === 'pantry' ? '<span class="tag">Pantry</span>' : '',
    item.location === 'freezer' && group === 'today' ? '<span class="tag">❄︎ Freezer</span>' : '',
    item.cooked ? '<span class="tag">Cooked</span>' : '',
    item.opened ? `<span class="tag">${p.openVerb === 'cut' ? 'Cut' : 'Opened'}</span>` : '',
    item.estimated ? '<span class="tag" title="No date was entered; this is an estimate">Est.</span>' : '',
  ].join('');
  return `
    <li class="card lvl-${status.level}" data-id="${esc(item.id)}">
      <button class="card-main" data-open="${esc(item.id)}" aria-label="${esc(item.name)}: ${esc(status.title)}, ${esc(status.detail)}">
        <span class="emoji" aria-hidden="true">${p.emoji}</span>
        <span class="card-text">
          <span class="name">${esc(item.name)} ${tags}</span>
          <span class="status"><b>${esc(status.title)}</b> · ${esc(status.detail)}</span>
          <span class="bar" aria-hidden="true"><span style="width:${pct}%"></span></span>
        </span>
      </button>
      ${quick ? `<button class="quick" data-act="${status.level === 'expired' && status.action !== 'thaw' ? 'eat' : status.action}" data-id="${esc(item.id)}">${actionLabel(status.action)}</button>` : ''}
    </li>`;
}

// ----------------------------------------------------------- notifications

function notifySupported() {
  return 'Notification' in window && 'serviceWorker' in navigator;
}

function isStandalone() {
  return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}

const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function renderBanner() {
  const el = $('#notify-banner');
  const dismissed = localStorage.getItem('bb-banner-dismissed') === today();
  if (!state.items.length || dismissed || (state.settings.notifications && Notification?.permission === 'granted')) {
    el.hidden = true;
    return;
  }
  if (isIOS && !isStandalone()) {
    el.innerHTML = `<p><b>Get reminders on your iPhone:</b> tap <span class="share-glyph" aria-label="Share">⎋</span> Share → <b>Add to Home Screen</b>, then open Best Before from there.</p>
      <button class="icon-btn small" data-dismiss-banner aria-label="Dismiss">✕</button>`;
  } else if (!notifySupported()) {
    el.innerHTML = `<p>This browser can't show reminders. Open the app each day or add reminders to your calendar from each item.</p>
      <button class="icon-btn small" data-dismiss-banner aria-label="Dismiss">✕</button>`;
  } else if (Notification.permission === 'denied') {
    el.innerHTML = `<p>Notifications are blocked for this site. Allow them in your browser's site settings to get reminders.</p>
      <button class="icon-btn small" data-dismiss-banner aria-label="Dismiss">✕</button>`;
  } else {
    el.innerHTML = `<p><b>Turn on reminders</b> so I can tell you when to cook things — even when the app is closed.</p>
      <button class="btn primary small" data-enable-notifications>Turn on</button>`;
  }
  el.hidden = false;
}

async function enableNotifications() {
  if (!notifySupported()) return showToast('Notifications are not supported in this browser');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') {
    render();
    return showToast('Reminders stay off — you can still see everything here');
  }
  await commit({ ...state, settings: { ...state.settings, notifications: true } });
  await registerBackgroundCheck();
  showToast(`Reminders on — I'll check every day from ${hourLabel(state.settings.reminderHour)}`);
  checkReminders();
}

async function registerBackgroundCheck() {
  if (!swReg || !('periodicSync' in swReg)) return false;
  try {
    const status = await navigator.permissions.query({ name: 'periodic-background-sync' });
    if (status.state !== 'granted') return false;
    await swReg.periodicSync.register('best-before-check', { minInterval: 6 * 60 * 60 * 1000 });
    return true;
  } catch {
    return false;
  }
}

async function checkReminders() {
  if (!state?.settings.notifications || !notifySupported() || Notification.permission !== 'granted' || !swReg) return;
  const reminder = buildReminder(state);
  if (!reminder) return;
  await swReg.showNotification(reminder.title, reminderOptions(reminder));
  state = markNotified(state, reminder.ids, today());
  await saveState(state);
}

async function updateBadge() {
  try {
    const n = attentionCount(state.items, today());
    if (n && navigator.setAppBadge) await navigator.setAppBadge(n);
    else if (navigator.clearAppBadge) await navigator.clearAppBadge();
  } catch { /* optional */ }
}

const hourLabel = (h) => new Date(2000, 0, 1, h).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

// -------------------------------------------------------------- add / edit

const addDialog = $('#add-dialog');
let editingId = null;
let manualCategory = false;
let manualLead = false;
let manualLocation = false;

function fillStaticOptions() {
  $('#suggestions').innerHTML = SUGGESTIONS.map((s) => `<option value="${esc(s)}">`).join('');
  $('#f-category').innerHTML = CATEGORIES.map((c) => `<option value="${c.id}">${c.emoji} ${esc(c.label)}</option>`).join('');
}

function currentProfile() {
  const name = $('#f-name').value;
  return manualCategory ? resolveProfile(name, $('#f-category').value) : detectFood(name);
}

function currentLocation() {
  return $('#add-form').location.value;
}

function syncForm() {
  const p = currentProfile();
  if (!manualCategory) $('#f-category').value = p.categoryId;
  if (!manualLocation) {
    const wantsOpened = p.openedDays > 0 && $('#f-opened').checked;
    $('#add-form').location.value = (wantsOpened && p.after) || p.where;
  }
  const editingItem = editingId && state.items.find((i) => i.id === editingId);
  const cooked = editingItem?.cooked || false;
  const location = currentLocation();

  // "Already opened / cut" only matters for foods where opening shortens their life.
  const canBeOpened = p.openedDays > 0 && !cooked && (location !== 'freezer' || p.where === 'freezer');
  $('#f-opened-row').hidden = !canBeOpened || Boolean(editingItem?.opened);
  $('#f-opened-label').textContent = p.openVerb === 'cut' ? 'Already cut' : 'Already opened';
  const opened = canBeOpened && $('#f-opened').checked;

  if (!manualLead) $('#f-lead').value = String(defaultLead(p, cooked, opened || editingItem?.opened));
  const lead = Number($('#f-lead').value);
  const name = $('#f-name').value.trim();

  const bits = [`<b>${p.emoji} ${esc(p.food ? p.food.name : p.label)}</b>`];
  if (p.food) bits.push(esc(p.label));
  if (p.openedDays > 0 && !cooked) bits.push(`${p.openVerb === 'cut' ? 'once cut' : 'once opened'}: ${esc(durationText(p.openedDays))}${p.after && p.after !== p.where ? ` in the ${p.after}` : ''}`);
  if (p.cookedDays && !cooked && p.primary === 'cook') bits.push(`${p.cookedDays} days once cooked`);
  bits.push(lead === 0 ? 'reminds you on the day' : `reminds you ${plural(lead, 'day')} before`);
  $('#f-detected').innerHTML = name
    ? `<span>${bits.join(' · ')}</span> <button type="button" class="link" id="f-toggle-adv">${$('#f-advanced').hidden ? 'Change' : 'Done'}</button>`
    : '';

  // Quick date chips
  const t = today();
  const est = estimateDays(p, location, cooked);
  const chips = [
    ['Today', t], ['Tomorrow', addDays(t, 1)], ['+3 days', addDays(t, 3)], ['+1 week', addDays(t, 7)],
    ['+2 weeks', addDays(t, 14)],
  ];
  const selected = $('#f-date').value;
  $('#f-quick').innerHTML = chips.map(([label, iso]) =>
    `<button type="button" class="chip${selected === iso ? ' on' : ''}" data-date="${iso}">${label}</button>`).join('')
    + `<button type="button" class="chip${!selected ? ' on' : ''}" data-date="">No date</button>`;
  let hint;
  if (selected) {
    hint = `${formatDate(selected, t)} — ${relativeDay(selected, t)}${daysBetween(t, selected) < 0 ? ' (already passed)' : ''}`;
    if (opened && daysBetween(t, selected) > p.openedDays) hint += `. As it's open, I'll remind you based on ${durationText(p.openedDays)} from today.`;
  } else {
    const days = opened && location !== 'freezer' ? Math.min(est, p.openedDays) : est;
    hint = `No date printed? I'll estimate ${durationText(days)}${name ? ` for ${esc((p.food?.name || p.label).toLowerCase())}` : ''}${location === 'freezer' && p.where !== 'freezer' ? ' in the freezer' : ''}.`;
  }
  $('#f-date-hint').textContent = hint;
}

function durationText(days) {
  if (days >= 730 && days % 365 < 30) return plural(Math.round(days / 365), 'year');
  if (days >= 60) return plural(Math.round(days / 30), 'month');
  if (days >= 14 && days % 7 === 0) return plural(days / 7, 'week');
  return plural(days, 'day');
}

function openAdd(item = null) {
  editingId = item?.id || null;
  const form = $('#add-form');
  form.reset();
  $('#f-error').textContent = '';
  $('#f-added').textContent = '';
  $('#f-advanced').hidden = true;
  manualCategory = Boolean(item);
  manualLead = Boolean(item);
  manualLocation = Boolean(item);
  $('#add-title').textContent = item ? 'Edit' : 'Add food';
  $('#f-submit').textContent = item ? 'Save' : 'Add';
  $('#f-next').hidden = Boolean(item);
  if (item) {
    $('#f-name').value = item.name;
    $('#f-category').value = item.categoryId;
    $('#f-lead').value = String(item.lead);
    $('#f-date').value = item.expires;
    form.location.value = item.location;
  }
  syncForm();
  addDialog.showModal();
  if (!item) setTimeout(() => $('#f-name').focus(), 50);
}

async function submitAdd(keepOpen) {
  const name = $('#f-name').value.trim();
  if (!name) {
    $('#f-error').textContent = 'Give it a name first.';
    $('#f-name').focus();
    return;
  }
  const t = today();
  const profile = currentProfile();
  const values = {
    name,
    categoryId: profile.categoryId,
    lead: Number($('#f-lead').value),
    expires: $('#f-date').value || null,
    location: currentLocation(),
    opened: !$('#f-opened-row').hidden && $('#f-opened').checked,
  };
  try {
    if (editingId) {
      const old = state.items.find((i) => i.id === editingId);
      const changes = {
        name: values.name, categoryId: values.categoryId, foodId: profile.foodId, lead: values.lead, location: values.location,
      };
      if (values.expires && values.expires !== old.expires) Object.assign(changes, { expires: values.expires, estimated: false });
      if (!values.expires) {
        const fresh = createItem({ ...values, cooked: old.cooked }, t);
        Object.assign(changes, { expires: fresh.expires, estimated: true, start: t });
      }
      if (values.opened && !old.opened) {
        const fresh = createItem({ ...values, expires: changes.expires || old.expires, cooked: old.cooked }, t);
        Object.assign(changes, { opened: true, openedOn: t, expires: fresh.expires });
      }
      await commit(updateItem(state, editingId, changes));
      addDialog.close();
      showToast(`${baseName(name)} updated`);
      return;
    }
    const item = createItem(values, t);
    await commit({ ...state, items: [...state.items, item] }, {
      undoable: keepOpen ? null : `${item.name} added — ${getStatus(item, t).detail.toLowerCase()}`,
    });
    if (keepOpen) {
      $('#f-added').textContent = `✓ ${item.name} added`;
      $('#f-name').value = '';
      $('#f-date').value = '';
      $('#f-opened').checked = false;
      manualCategory = false;
      manualLead = false;
      manualLocation = false;
      $('#f-advanced').hidden = true;
      syncForm();
      $('#f-name').focus();
    } else {
      addDialog.close();
    }
  } catch (err) {
    $('#f-error').textContent = err.message === 'Invalid date' ? 'That date doesn’t look right.' : err.message;
  }
}

$('#add-form').addEventListener('submit', (e) => { e.preventDefault(); submitAdd(false); });
$('#f-next').addEventListener('click', () => submitAdd(true));
$('#f-name').addEventListener('input', () => { $('#f-error').textContent = ''; manualLead = Boolean(editingId) && manualLead; syncForm(); });
$('#f-date').addEventListener('input', syncForm);
$('#f-location').addEventListener('change', () => { manualLocation = true; syncForm(); });
$('#f-opened').addEventListener('change', () => { manualLead = false; syncForm(); });
$('#f-category').addEventListener('change', () => { manualCategory = true; manualLead = false; manualLocation = false; syncForm(); });
$('#f-lead').addEventListener('change', () => { manualLead = true; syncForm(); });
addDialog.addEventListener('click', (e) => {
  const chip = e.target.closest('[data-date]');
  if (chip) {
    $('#f-date').value = chip.dataset.date;
    syncForm();
  }
  if (e.target.closest('#f-toggle-adv')) {
    $('#f-advanced').hidden = !$('#f-advanced').hidden;
    syncForm();
  }
});

// ----------------------------------------------------------- item details

const itemDialog = $('#item-dialog');

function openItem(id) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return;
  const t = today();
  const status = getStatus(item, t);
  const p = profileOf(item);
  const primary = status.level === 'expired' && status.action !== 'thaw' ? 'eat' : primaryAction(item);
  const secondary = [];
  if (canOpen(item)) secondary.push(['open', `${p.openVerb === 'cut' ? '🔪' : '📂'} ${actionLabel('open', item)}`]);
  if (canCook(item) && primary !== 'cook') secondary.push(['cook', '🍳 Cooked it']);
  if (canThaw(item) && primary !== 'thaw') secondary.push(['thaw', '🌡 Thawed it']);
  if (primary !== 'eat') secondary.push(['eat', '✓ Used it']);
  if (canFreeze(item)) secondary.push(['freeze', '❄︎ Freeze it']);
  if ((status.level === 'act' || status.level === 'expired') && item.snoozedUntil !== addDays(t, 1)) secondary.push(['snooze', '⏰ Remind me tomorrow']);
  secondary.push(['toss', '🗑 Tossed it']);

  const remindOn = addDays(item.expires, -status.lead);
  const timeline = [
    ['Added', formatDate(item.addedAt || item.start)],
  ];
  if (item.opened && item.openedOn) timeline.push([p.openVerb === 'cut' ? 'Cut' : 'Opened', formatDate(item.openedOn)]);
  timeline.push(
    [expiryLabel(item), `${formatDate(item.expires)}${item.estimated ? ' (estimate)' : ''}`],
    ['Reminder', daysBetween(t, remindOn) <= 0 ? 'Now' : `${formatDate(remindOn)} (${relativeDay(remindOn, t)})`],
  );
  if (canOpen(item)) {
    timeline.push([p.openVerb === 'cut' ? 'Once cut' : 'Once opened',
      `use within ${durationText(p.openedDays)}${p.after && p.after !== item.location ? `, in the ${p.after}` : ''}`]);
  }
  if (canCook(item)) timeline.push(['Once cooked', `keeps ${plural(p.cookedDays, 'day')} in the fridge`]);
  if (canFreeze(item)) timeline.push(['Frozen', `keeps ${durationText(item.cooked ? 90 : p.freezerDays)}`]);

  itemDialog.innerHTML = `
    <div class="sheet-head">
      <h2><span aria-hidden="true">${p.emoji}</span> ${esc(item.name)}</h2>
      <button type="button" class="icon-btn" data-close aria-label="Close">✕</button>
    </div>
    <div class="detail lvl-${status.level}">
      <p class="detail-title">${esc(status.title)}</p>
      <p>${esc(status.detail)}</p>
    </div>
    <dl class="timeline">${timeline.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    <button class="btn primary block" data-act="${primary}" data-id="${esc(item.id)}">${primary === 'cook' ? '🍳 ' : primary === 'thaw' ? '🌡 ' : '✓ '}${actionLabel(primary)}</button>
    <div class="action-grid">
      ${secondary.map(([a, label]) => `<button class="btn ghost" data-act="${a}" data-id="${esc(item.id)}">${label}</button>`).join('')}
    </div>
    <div class="row-links">
      <button class="link" data-edit="${esc(item.id)}">Edit</button>
      <button class="link" data-ics="${esc(item.id)}">Add to calendar</button>
      <button class="link danger" data-act="delete" data-id="${esc(item.id)}">Delete</button>
    </div>`;
  if (!itemDialog.open) itemDialog.showModal();
}

async function act(action, id) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return;
  const { state: next, message } = applyAction(state, id, action, today());
  if (itemDialog.open) itemDialog.close();
  await commit(next, { undoable: message });
}

function downloadICS(id) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return;
  const blob = new Blob([toICS(item, today())], { type: 'text/calendar' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${baseName(item.name).replace(/[^\w -]+/g, '').trim() || 'food'}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// --------------------------------------------------------------- settings

const settingsDialog = $('#settings-dialog');

function openSettings() {
  const s = stats(state.log, today(), 365);
  const on = state.settings.notifications && notifySupported() && Notification.permission === 'granted';
  const hours = Array.from({ length: 17 }, (_, i) => i + 6);
  settingsDialog.innerHTML = `
    <div class="sheet-head">
      <h2>Settings</h2>
      <button type="button" class="icon-btn" data-close aria-label="Close">✕</button>
    </div>
    <section class="settings-block">
      <h3>Reminders</h3>
      <label class="switch-row">
        <span>Daily reminders</span>
        <input type="checkbox" id="s-notify" ${on ? 'checked' : ''} ${notifySupported() ? '' : 'disabled'}>
      </label>
      <label class="switch-row">
        <span>Remind me from</span>
        <select id="s-hour">${hours.map((h) => `<option value="${h}" ${h === state.settings.reminderHour ? 'selected' : ''}>${hourLabel(h)}</option>`).join('')}</select>
      </label>
      ${on ? '<button class="btn ghost small" id="s-test">Send a test reminder</button>' : ''}
      <p class="hint">${isIOS && !isStandalone()
        ? 'On iPhone, reminders need the app on your Home Screen: tap Share → Add to Home Screen.'
        : 'Once a day, from the time above, you get one reminder covering everything that needs cooking or eating. On Android/Chrome this works with the app closed once it’s installed; elsewhere reminders arrive when you open the app. For a guaranteed alarm, use “Add to calendar” on any item.'}</p>
    </section>
    <section class="settings-block">
      <h3>Your record</h3>
      <p>Past year: <b>${s.saved}</b> used up · <b>${s.cooked}</b> cooked · <b>${s.tossed}</b> tossed${s.rate !== null ? ` · <b>${s.rate}%</b> saved` : ''}</p>
    </section>
    <section class="settings-block">
      <h3>Backup</h3>
      <p class="hint">Everything stays on this device. Export a backup to move to a new phone.</p>
      <div class="row-buttons">
        <button class="btn ghost small" id="s-export">Export backup</button>
        <button class="btn ghost small" id="s-import">Import backup</button>
      </div>
    </section>
    <section class="settings-block">
      <button class="link danger" id="s-clear">Delete all data</button>
    </section>`;
  settingsDialog.showModal();
}

settingsDialog.addEventListener('change', async (e) => {
  if (e.target.id === 's-notify') {
    if (e.target.checked) await enableNotifications();
    else await commit({ ...state, settings: { ...state.settings, notifications: false } });
    openSettings();
  }
  if (e.target.id === 's-hour') {
    await commit({ ...state, settings: { ...state.settings, reminderHour: Number(e.target.value) } });
    checkReminders();
  }
});

settingsDialog.addEventListener('click', async (e) => {
  const id = e.target.id;
  if (id === 's-test' && swReg) {
    swReg.showNotification('Cook your chicken today', reminderOptions({
      body: 'This is a test — reminders look like this.', tag: 'best-before-test',
    }));
  }
  if (id === 's-export') {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `best-before-backup-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  if (id === 's-import') $('#import-file').click();
  if (id === 's-clear' && confirm('Delete every item and your history? This cannot be undone.')) {
    await commit({ ...normalizeState(null), settings: state.settings });
    settingsDialog.close();
    showToast('All data deleted');
  }
});

$('#import-file').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = normalizeState(JSON.parse(await file.text()));
    if (!confirm(`Replace your current ${plural(state.items.length, 'item')} with ${plural(data.items.length, 'item')} from the backup?`)) return;
    await commit({ ...data, settings: { ...data.settings, notifications: state.settings.notifications } }, { undoable: 'Backup imported' });
    settingsDialog.close();
  } catch {
    showToast('That file isn’t a Best Before backup');
  }
});

// ------------------------------------------------------------------ toast

let toastTimer;
function showToast(message, undo) {
  const el = $('#toast');
  clearTimeout(toastTimer);
  el.innerHTML = `<span>${esc(message)}</span>${undo ? '<button class="link" id="toast-undo">Undo</button>' : ''}`;
  el.hidden = false;
  requestAnimationFrame(() => el.classList.add('show'));
  if (undo) {
    $('#toast-undo').onclick = () => {
      hideToast();
      undo();
    };
  }
  toastTimer = setTimeout(hideToast, undo ? 6000 : 3500);
}

function hideToast() {
  const el = $('#toast');
  el.classList.remove('show');
  setTimeout(() => { if (!el.classList.contains('show')) el.hidden = true; }, 250);
}

// ----------------------------------------------------------------- wiring

document.addEventListener('click', (e) => {
  const t = e.target;
  const actBtn = t.closest('[data-act]');
  if (actBtn) return act(actBtn.dataset.act, actBtn.dataset.id);
  const open = t.closest('[data-open]');
  if (open) return openItem(open.dataset.open);
  const edit = t.closest('[data-edit]');
  if (edit) {
    const item = state.items.find((i) => i.id === edit.dataset.edit);
    itemDialog.close();
    return openAdd(item);
  }
  const ics = t.closest('[data-ics]');
  if (ics) return downloadICS(ics.dataset.ics);
  if (t.closest('[data-close]')) return t.closest('dialog').close();
  if (t.closest('[data-enable-notifications]')) return enableNotifications();
  if (t.closest('[data-dismiss-banner]')) {
    localStorage.setItem('bb-banner-dismissed', today());
    return renderBanner();
  }
});

// Tap on the backdrop closes a sheet.
for (const dlg of document.querySelectorAll('dialog')) {
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
}

$('#add-btn').addEventListener('click', () => openAdd());
$('#settings-btn').addEventListener('click', openSettings);

let lastDay = today();
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible') return;
  await reload();
  lastDay = today();
  checkReminders();
});
// Roll over at midnight and re-check reminders while the app stays open.
setInterval(() => {
  if (today() !== lastDay) {
    lastDay = today();
    render();
  }
  checkReminders();
}, 5 * 60 * 1000);

// ------------------------------------------------------------------- boot

async function boot() {
  fillStaticOptions();
  state = await loadState();
  render();
  updateBadge();
  requestPersistence();

  if ('serviceWorker' in navigator) {
    try {
      swReg = await navigator.serviceWorker.register('sw.js', { type: 'module' });
      await navigator.serviceWorker.ready;
      swReg = await navigator.serviceWorker.getRegistration() || swReg;
      navigator.serviceWorker.addEventListener('message', (e) => {
        if (e.data?.type === 'state-changed') reload();
        if (e.data?.type === 'open-item' && e.data.itemId) openItem(e.data.itemId);
      });
      if (state.settings.notifications) registerBackgroundCheck();
    } catch (err) {
      console.warn('Service worker unavailable', err);
    }
  }
  checkReminders();

  const params = new URLSearchParams(location.search);
  if (params.get('item')) {
    openItem(params.get('item'));
    history.replaceState(null, '', location.pathname);
  } else if (params.get('add') !== null) {
    openAdd();
    history.replaceState(null, '', location.pathname);
  }
}

boot();
