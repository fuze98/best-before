import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectCategory, detectFood, FOODS, CATEGORIES } from '../js/foods.js';
import {
  addDays, daysBetween, createItem, getStatus, applyAction, groupItems, buildReminder, markNotified,
  itemsNeedingReminder, isValidISODate, relativeDay, stats, toICS, emptyState, normalizeState, canCook,
  canFreeze, primaryAction, reminderOptions, canOpen, actionLabel, profileOf,
} from '../js/core.js';

const TODAY = '2026-12-06'; // a Sunday
const at = (hour, iso = TODAY) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d, hour, 0, 0);
};
const stateWith = (...items) => ({ ...emptyState(), items, settings: { reminderHour: 9, notifications: true } });

test('date maths across month, year and DST boundaries', () => {
  assert.equal(addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2026-03-07', 2), '2026-03-09');
  assert.equal(daysBetween('2026-03-07', '2026-03-09'), 2);
  assert.equal(daysBetween('2026-11-01', '2026-10-31'), -1);
  assert.ok(isValidISODate('2026-02-28'));
  assert.ok(!isValidISODate('2026-02-30'));
  assert.ok(!isValidISODate('tomorrow'));
});

test('relative day wording', () => {
  assert.equal(relativeDay(TODAY, TODAY), 'today');
  assert.equal(relativeDay('2026-12-07', TODAY), 'tomorrow');
  assert.equal(relativeDay('2026-12-05', TODAY), 'yesterday');
  assert.equal(relativeDay('2026-12-11', TODAY), 'Friday');
  assert.equal(relativeDay('2026-12-20', TODAY), 'in 14 days');
  assert.equal(relativeDay('2026-12-03', TODAY), '3 days ago');
});

test('detects categories from free text, preferring the head noun', () => {
  const cases = {
    'Chicken thighs': 'poultry',
    'chicken': 'poultry',
    'Ground turkey': 'ground',
    'Sliced turkey': 'deli',
    'Chicken soup': 'prepared',
    'Leftover chicken': 'prepared',
    'cooked chicken': 'prepared',
    'Pork chops': 'meat',
    'Salmon fillets': 'seafood',
    'Smoked salmon': 'deli',
    'Greek yogurt': 'yogurt',
    'Cream cheese': 'yogurt',
    'Cheddar cheese': 'cheese',
    'Eggs': 'eggs',
    'Orange juice': 'drinks',
    'Strawberries': 'fruit',
    'Baby spinach': 'greens',
    'Red bell peppers': 'veg',
    'Graham crackers': 'dry',
    'Hamster bedding': 'other',
    'Sourdough loaf': 'bread',
    'Firm tofu': 'plant',
    '': 'other',
  };
  for (const [name, id] of Object.entries(cases)) {
    assert.equal(detectCategory(name).id, id, name);
  }
});

test('creating items: estimates when no date and uses category defaults', () => {
  const chicken = createItem({ name: '  Chicken   breasts ', expires: '2026-12-09' }, TODAY);
  assert.equal(chicken.name, 'Chicken breasts');
  assert.equal(chicken.categoryId, 'poultry');
  assert.equal(chicken.lead, 2);
  assert.equal(chicken.estimated, false);

  const spinach = createItem({ name: 'Spinach' }, TODAY);
  assert.equal(spinach.expires, addDays(TODAY, 5));
  assert.equal(spinach.estimated, true);

  const custom = createItem({ name: 'Mystery', expires: '2026-12-20', lead: 4, categoryId: 'meat' }, TODAY);
  assert.equal(custom.categoryId, 'meat');
  assert.equal(custom.lead, 4);

  assert.throws(() => createItem({ name: '  ' }, TODAY));
  assert.throws(() => createItem({ name: 'x', expires: '2026-02-31' }, TODAY));
});

test('chicken: fresh → coming up → cook today → check it', () => {
  const chicken = createItem({ name: 'Chicken', expires: '2026-12-12' }, TODAY);
  const on = (iso) => getStatus(chicken, iso);

  assert.equal(on(TODAY).level, 'fresh');
  assert.equal(on('2026-12-01').detail, 'Best before Sat Dec 12');
  assert.equal(on('2026-12-08').level, 'soon');
  assert.equal(on('2026-12-08').title, 'Cook soon');
  assert.equal(on('2026-12-09').title, 'Cook tomorrow');
  assert.equal(on('2026-12-10').level, 'act');
  assert.equal(on('2026-12-10').title, 'Cook today');
  assert.equal(on('2026-12-10').detail, 'Best before Saturday');
  assert.equal(on('2026-12-12').detail, 'Best before today — last day');
  assert.equal(on('2026-12-13').level, 'expired');
  assert.equal(on('2026-12-13').detail, 'Best before yesterday');
});

test('primary action depends on the food', () => {
  assert.equal(primaryAction(createItem({ name: 'Chicken' }, TODAY)), 'cook');
  assert.equal(primaryAction(createItem({ name: 'Milk' }, TODAY)), 'eat');
  assert.equal(primaryAction(createItem({ name: 'Bread', location: 'freezer' }, TODAY)), 'thaw');
  assert.ok(canCook(createItem({ name: 'Spinach' }, TODAY)), 'spinach can be cooked even if not the default');
  assert.ok(!canCook(createItem({ name: 'Milk' }, TODAY)));
  assert.ok(!canFreeze(createItem({ name: 'Eggs' }, TODAY)));
});

test('cooking creates a new timer for the cooked food', () => {
  const chicken = createItem({ name: 'Chicken thighs', expires: '2026-12-07' }, TODAY);
  const state = stateWith(chicken);
  const { state: next, message, newId } = applyAction(state, chicken.id, 'cook', TODAY);

  assert.equal(next.items.length, 1);
  const cooked = next.items[0];
  assert.equal(cooked.id, newId);
  assert.notEqual(cooked.id, chicken.id);
  assert.equal(cooked.name, 'Chicken thighs (cooked)');
  assert.equal(cooked.cooked, true);
  assert.equal(cooked.expires, '2026-12-10');
  assert.equal(cooked.lead, 1);
  assert.match(message, /cooked — good in the fridge until Thursday/);
  assert.deepEqual(next.log.map((l) => l.outcome), ['cooked']);
  assert.equal(state.items[0], chicken, 'original state is not mutated');

  // Cooked chicken is "eat" not "cook", and nudges the day before.
  assert.equal(primaryAction(cooked), 'eat');
  assert.equal(getStatus(cooked, '2026-12-08').level, 'soon');
  assert.equal(getStatus(cooked, '2026-12-09').title, 'Eat today');
});

test('cooked fish keeps 3 days, eggs 7', () => {
  const fish = createItem({ name: 'Salmon', expires: TODAY }, TODAY);
  assert.equal(applyAction(stateWith(fish), fish.id, 'cook', TODAY).state.items[0].expires, '2026-12-09');
  const eggs = createItem({ name: 'Eggs', expires: TODAY }, TODAY);
  assert.equal(applyAction(stateWith(eggs), eggs.id, 'cook', TODAY).state.items[0].expires, '2026-12-13');
});

test('freeze and thaw', () => {
  const beef = createItem({ name: 'Ground beef', expires: '2026-12-07' }, TODAY);
  const frozen = applyAction(stateWith(beef), beef.id, 'freeze', TODAY).state.items[0];
  assert.equal(frozen.location, 'freezer');
  assert.equal(frozen.expires, addDays(TODAY, 120));
  assert.equal(getStatus(frozen, TODAY).level, 'fresh');
  assert.equal(getStatus(frozen, addDays(TODAY, 110)).title, 'Thaw soon');

  const later = addDays(TODAY, 30);
  const thawed = applyAction(stateWith(frozen), frozen.id, 'thaw', later).state.items[0];
  assert.equal(thawed.location, 'fridge');
  assert.equal(thawed.expires, addDays(later, 1));
  assert.equal(getStatus(thawed, later).title, 'Cook today');
});

test('eat, toss and stats', () => {
  const a = createItem({ name: 'Milk' }, TODAY);
  const b = createItem({ name: 'Lettuce' }, TODAY);
  const c = createItem({ name: 'Yogurt' }, TODAY);
  let s = stateWith(a, b, c);
  s = applyAction(s, a.id, 'eat', TODAY).state;
  s = applyAction(s, b.id, 'eat', TODAY).state;
  s = applyAction(s, c.id, 'toss', TODAY).state;
  assert.equal(s.items.length, 0);
  assert.deepEqual(stats(s.log, TODAY), { saved: 2, tossed: 1, cooked: 0, rate: 67 });
  assert.equal(stats(s.log, addDays(TODAY, 31)).saved, 0);
  assert.equal(applyAction(s, 'missing', 'eat', TODAY).state, s);
});

test('grouping puts the most urgent first', () => {
  const items = [
    createItem({ name: 'Cheddar', expires: '2026-12-30' }, TODAY),
    createItem({ name: 'Milk', expires: '2026-12-07' }, TODAY),
    createItem({ name: 'Chicken', expires: '2026-12-08' }, TODAY),
    createItem({ name: 'Old salsa', expires: '2026-12-01' }, TODAY),
    createItem({ name: 'Peas', location: 'freezer' }, TODAY),
    createItem({ name: 'Steak', expires: '2026-12-10' }, TODAY),
  ];
  const g = groupItems(items, TODAY);
  assert.deepEqual(g.today.map((e) => e.item.name), ['Old salsa', 'Milk', 'Chicken']);
  assert.deepEqual(g.soon.map((e) => e.item.name), ['Steak']);
  assert.deepEqual(g.fresh.map((e) => e.item.name), ['Cheddar']);
  assert.deepEqual(g.freezer.map((e) => e.item.name), ['Peas']);
});

test('reminders: one item, wording and actions', () => {
  const chicken = createItem({ name: 'Chicken', expires: '2026-12-07' }, TODAY);
  const state = stateWith(chicken);

  assert.equal(buildReminder(state, at(8)), null, 'not before the reminder hour');
  const r = buildReminder(state, at(9));
  assert.equal(r.title, 'Cook your chicken today');
  assert.equal(r.body, 'Best before tomorrow. Once cooked it keeps 4 more days.');
  assert.equal(r.itemId, chicken.id);
  const opts = reminderOptions(r);
  assert.deepEqual(opts.actions.map((a) => a.action), ['cook', 'snooze']);

  const after = markNotified(state, r.ids, TODAY);
  assert.equal(buildReminder(after, at(18)), null, 'only once per day');
  assert.ok(buildReminder(after, at(9, '2026-12-07')), 'again the next day');
});

test('reminders: digest for several items, snooze, expired cut-off', () => {
  const items = [
    createItem({ name: 'Chicken', expires: '2026-12-07' }, TODAY),
    createItem({ name: 'Salmon', expires: '2026-12-06' }, TODAY),
    createItem({ name: 'Milk', expires: '2026-12-05' }, TODAY),
    createItem({ name: 'Ham', expires: '2026-12-01' }, TODAY),
    createItem({ name: 'Cheddar', expires: '2026-12-25' }, TODAY),
  ];
  const state = stateWith(...items);
  const due = itemsNeedingReminder(items, TODAY).map((i) => i.name);
  assert.deepEqual(due.sort(), ['Chicken', 'Milk', 'Salmon'], 'long-expired ham is not nagged about');

  const r = buildReminder(state, at(12));
  assert.equal(r.title, '3 foods need using');
  assert.equal(r.body.split('\n')[0], '• Milk — check it');
  assert.match(r.body, /Salmon — cook today/);
  assert.equal(reminderOptions(r).actions.length, 0);

  const snoozed = applyAction(state, items[0].id, 'snooze', TODAY).state;
  assert.equal(itemsNeedingReminder(snoozed.items, TODAY).length, 2);
  assert.equal(itemsNeedingReminder(snoozed.items, '2026-12-07').some((i) => i.name === 'Chicken'), true);

  const cookOnly = stateWith(items[0], items[1]);
  assert.equal(buildReminder(cookOnly, at(12)).title, '2 things to cook today');
});

test('normalizes untrusted state', () => {
  const s = normalizeState({ items: [{ id: 'a', name: 'x', expires: 'nope' }, { id: 'b', name: 'y', expires: TODAY }], settings: { reminderHour: 17 } });
  assert.equal(s.items.length, 1);
  assert.equal(s.settings.reminderHour, 17);
  assert.equal(s.settings.notifications, false);
  assert.deepEqual(normalizeState('garbage'), emptyState());
});

test('calendar export', () => {
  const chicken = createItem({ name: 'Chicken, thighs', expires: '2026-12-12' }, TODAY);
  const ics = toICS(chicken, TODAY, new Date('2026-12-06T12:00:00Z'));
  assert.match(ics, /DTSTART;VALUE=DATE:20261210/);
  assert.match(ics, /SUMMARY:Cook the chicken\\, thighs/);
  assert.match(ics, /DESCRIPTION:Best before Sat Dec 12/);
  assert.match(ics, /BEGIN:VALARM/);
  assert.ok(ics.includes('\r\n'));
});

test('recognises specific foods and their storage', () => {
  const cases = {
    'Sriracha mayo': ['sauce', 'sriracha-mayo', 'pantry'],
    'Kewpie mayonnaise': ['sauce', 'sriracha-mayo', 'pantry'],
    'Hellmann\'s mayo': ['sauce', 'mayonnaise', 'pantry'],
    'Sriracha': ['sauce', 'hot-sauce', 'pantry'],
    'Ketchup': ['sauce', 'ketchup', 'pantry'],
    'Peanut butter': ['sauce', 'peanut-butter', 'pantry'],
    'Butter': ['cheese', 'butter', 'fridge'],
    'Fresh mozzarella': ['cheese', 'fresh-mozzarella', 'fridge'],
    'Shredded mozzarella': ['cheese', 'shredded-cheese', 'fridge'],
    'Ice cream': ['frozen', 'ice-cream', 'freezer'],
    'Frozen peas': ['frozen', 'frozen-vegetables', 'freezer'],
    'Frozen lasagna': ['prepared', 'casserole', 'freezer'],
    'Chicken broth': ['canned', 'broth', 'pantry'],
    'Canned chickpeas': ['canned', 'canned-beans', 'pantry'],
    'Coconut milk': ['canned', 'coconut-milk', 'pantry'],
    'Oat milk': ['milk', 'oat-milk', 'fridge'],
    'Avocados': ['fruit', 'avocados', 'pantry'],
    'Red onion': ['veg', 'onions', 'pantry'],
    'Crème fraîche': ['milk', 'creme-fraiche', 'fridge'],
    'Prosecco': ['drinks', 'sparkling-wine', 'pantry'],
    'Hot dog buns': ['bread', 'hamburger-buns', 'pantry'],
    'Black forest ham': ['deli', 'deli-ham', 'fridge'],
    'Leftover steak': ['prepared', 'leftovers', 'fridge'],
    'Zorblax': ['other', null, 'fridge'],
  };
  for (const [name, [cat, food, where]] of Object.entries(cases)) {
    const p = detectFood(name);
    assert.deepEqual([p.categoryId, p.foodId, p.where], [cat, food, where], name);
  }
});

test('food table is well-formed', () => {
  const ids = new Set();
  const cats = new Set(CATEGORIES.map((c) => c.id));
  for (const f of FOODS) {
    assert.ok(!ids.has(f.id), `duplicate food id ${f.id}`);
    ids.add(f.id);
    assert.ok(cats.has(f.cat), `${f.name} has unknown category ${f.cat}`);
    for (const k of Object.keys(f.overrides)) assert.ok(k.length > 2, `${f.name}: unknown short key ${k}`);
    const p = detectFood(f.name);
    assert.equal(p.foodId, f.id, `"${f.name}" should be recognised as itself`);
  }
  assert.ok(FOODS.length > 250, `only ${FOODS.length} foods`);
});

test('sriracha mayo: long shelf life sealed, a month once opened, moves to fridge', () => {
  const mayo = createItem({ name: 'Sriracha mayo', expires: '2027-06-01' }, TODAY);
  assert.equal(mayo.location, 'pantry');
  assert.equal(mayo.opened, false);
  assert.ok(canOpen(mayo));
  assert.equal(actionLabel('open', mayo), 'Opened it');
  assert.equal(getStatus(mayo, TODAY).level, 'fresh');

  const { state, message } = applyAction(stateWith(mayo), mayo.id, 'open', TODAY);
  const opened = state.items[0];
  assert.equal(opened.opened, true);
  assert.equal(opened.openedOn, TODAY);
  assert.equal(opened.expires, addDays(TODAY, 30));
  assert.equal(opened.location, 'fridge');
  assert.equal(opened.lead, 5);
  assert.equal(message, 'Sriracha mayo opened — use within 30 days. Keep it in the fridge.');
  assert.equal(getStatus(opened, TODAY).detail, 'Use by Tue Jan 5, 2027');
  assert.ok(!canOpen(opened), 'can only open once');
  assert.equal(getStatus(opened, addDays(TODAY, 25)).title, 'Use within 5 days');
  assert.equal(getStatus(opened, addDays(TODAY, 28)).title, 'Use today');
});

test('opening never extends the printed date', () => {
  const milk = createItem({ name: 'Milk', expires: '2026-12-09' }, TODAY);
  const opened = applyAction(stateWith(milk), milk.id, 'open', TODAY).state.items[0];
  assert.equal(opened.expires, '2026-12-09');
  const fresh = createItem({ name: 'Milk', expires: '2026-12-30' }, TODAY);
  assert.equal(applyAction(stateWith(fresh), fresh.id, 'open', TODAY).state.items[0].expires, '2026-12-13');
});

test('adding something already opened or cut', () => {
  const cream = createItem({ name: 'Heavy cream', expires: '2027-01-10', opened: true }, TODAY);
  assert.equal(cream.opened, true);
  assert.equal(cream.expires, '2026-12-13');
  const avo = createItem({ name: 'Avocado', opened: true }, TODAY);
  assert.equal(avo.expires, addDays(TODAY, 2));
  assert.equal(avo.location, 'fridge', 'cut avocado belongs in the fridge');
  assert.equal(actionLabel('open', createItem({ name: 'Avocado' }, TODAY)), 'Cut it');
  const steak = createItem({ name: 'Steak', opened: true }, TODAY);
  assert.equal(steak.opened, false, 'opening is meaningless for steak');
});

test('canned goods: years sealed, days once opened', () => {
  const beans = createItem({ name: 'Canned black beans' }, TODAY);
  assert.equal(beans.location, 'pantry');
  assert.equal(beans.expires, addDays(TODAY, 730));
  const opened = applyAction(stateWith(beans), beans.id, 'open', TODAY).state.items[0];
  assert.equal(opened.expires, addDays(TODAY, 4));
  assert.equal(opened.location, 'fridge');
  assert.equal(getStatus(beans, TODAY).detail, 'Best before Tue Dec 5, 2028');
  assert.equal(getStatus(opened, addDays(TODAY, 3)).title, 'Use today');
});

test('freezer-native foods are eaten, not thawed', () => {
  const ice = createItem({ name: 'Ice cream' }, TODAY);
  assert.equal(ice.location, 'freezer');
  assert.equal(primaryAction(ice), 'eat');
  assert.ok(canOpen(ice));
  const opened = applyAction(stateWith(ice), ice.id, 'open', TODAY).state.items[0];
  assert.equal(opened.location, 'freezer');

  const fish = createItem({ name: 'Frozen shrimp' }, TODAY);
  assert.equal(primaryAction(fish), 'thaw');
  assert.equal(profileOf(fish).cookedDays, 3);
});

test('reminder wording for long nudge windows', () => {
  const mayo = createItem({ name: 'Sriracha mayo', expires: '2026-12-10', opened: true }, TODAY);
  const r = buildReminder(stateWith(mayo), at(10));
  assert.equal(r.title, 'Use your sriracha mayo within 4 days');
  const milk = createItem({ name: 'Milk', expires: '2026-12-07' }, TODAY);
  assert.equal(buildReminder(stateWith(milk), at(10)).title, 'Use your milk today');
  const soup = createItem({ name: 'Soup', expires: '2026-12-07' }, TODAY);
  assert.equal(buildReminder(stateWith(soup), at(10)).title, 'Eat your soup today');
});
