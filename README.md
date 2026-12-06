# Best Before

Stop wasting food. Tell it what you bought and when it's best before. Best Before
tells you **when to cook it, eat it, freeze it or use it up**, and keeps tracking the
food after you cook or open it.

## How it works

1. **Add food** when you unpack groceries. Type the name (e.g. "chicken thighs").
   The app recognises **~370 foods** and knows how each one behaves. Pick the date
   from the package, or choose *No date* and it estimates one.
2. **Get nudged in time.** Each food has its own reminder window. Raw chicken shows
   *Cook today* 2 days before its date, fish 1 day before, a jar of sriracha mayo a
   week before. Once a day you get a single notification listing everything that
   needs you.
3. **Tell it what you did.** One tap, and the timer follows the food:

   | Action | What happens |
   | --- | --- |
   | 🍳 **Cooked it** | A new timer starts for the cooked food (cooked chicken: 4 days, cooked fish: 3, hard-boiled eggs: 7). |
   | 📂 **Opened it** / 🔪 **Cut it** | The date becomes the **earlier** of the printed date and the opened life (opened milk: 7 days, sriracha mayo: 1 month, canned beans: 4 days, half an avocado: 2 days). It also tells you if the item should move to the fridge. |
   | ❄︎ **Freeze it** | Freezer timer starts (ground beef: 4 months, whole chicken: 1 year). |
   | 🌡 **Thawed it** | Back to the fridge with the thawed life (thawed ground meat: cook within 1 day). |
   | ✓ **Used it** / 🗑 **Tossed it** | Removed, and counted towards your "saved vs. tossed" record. |
   | ⏰ **Remind me tomorrow** | Snoozes that item's notification for a day. |

   Every action can be undone from the toast.

### What the food knowledge covers

Each food has values for: sealed shelf life, **once-opened (or once-cut) life**,
cooked life, freezer life, thawed life, how many days ahead to warn you, whether you
mainly cook it or just use it, where it's normally kept, and where it goes once opened
(ketchup: pantry → fridge). These cover raw meat, poultry, seafood, deli and cured
meats, dairy, cheeses (from burrata, 1–2 days once opened, to parmesan, 6 weeks),
produce (including cut melons, onions and avocados), bread, fresh pasta and doughs,
leftovers, condiments and sauces, canned and jarred goods, pantry staples that go stale
or rancid (nuts, flour, coffee, oils), drinks (opened wine, juice), frozen foods and
baby formula.

Values are deliberately on the cautious side and follow common food-safety guidance
such as the USDA FoodKeeper. Unknown foods fall back to their category, or to a general
default. You can always change the type and reminder window by tapping **Change** in
the add form.

## Reminders

- **Android / desktop Chrome or Edge:** install the app ("Install app" or "Add to Home
  screen"), turn on reminders, and it checks in the background about once a day, even
  when the app is closed. Notifications have **Cooked it / Used it** and **Remind me
  tomorrow** buttons that work without opening the app.
- **iPhone / iPad (iOS 16.4+):** in Safari tap Share → **Add to Home Screen**, open
  the app from the Home Screen and turn on reminders. iOS doesn't let web apps run on
  a schedule, so reminders appear when you open the app. Each item also has **Add
  to calendar**, which creates a calendar alarm on the day to act that always fires.
- The app badge shows how many items need you today, on platforms that support it.

Choose the time of day reminders start in Settings (default 9:00).

## Your data

Everything is stored **on your device** (IndexedDB). There's no account and no server.
Use **Settings → Export backup** to move your data to another phone.

## Running it

No build step and no dependencies. It's plain HTML, CSS and JavaScript modules.

```sh
npm start          # serves on http://localhost:8080
npm test           # runs the logic tests (Node 20+)
```

### Deploying (free, on GitHub Pages)

The included workflow (`.github/workflows/deploy.yml`) runs the tests and publishes
the app on every push to `main`. One-time setup: **Settings → Pages → Build and
deployment → Source: GitHub Actions**. The app will be at
`https://<your-username>.github.io/best-before/`. Open that on your phone and install
it. (Pages on a private repository needs a paid GitHub plan. Otherwise make the repo
public, or host the folder on any static host such as Netlify or Cloudflare Pages.)

## Project layout

```
index.html            app shell
css/styles.css        styles (light and dark)
js/foods.js           food knowledge base: categories + ~370 specific foods
js/core.js            pure logic: dates, status, actions, reminders, calendar export
js/store.js           IndexedDB persistence (shared with the service worker)
js/app.js             UI
sw.js                 service worker: offline, background reminders, notification actions
tests/core.test.js    tests for the logic and the food table
```

To add or tune a food, add a line to `js/foods.js`, e.g.

```js
F('sauce', 'Sriracha mayo|spicy mayo|kewpie', { d: 180, o: 30 }); // 6 months sealed, 30 days opened
```

The tests check that every food is recognised from its own name.
