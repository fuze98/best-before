// Service worker: offline support, background reminders and notification
// actions ("Cooked it" / "Remind me tomorrow") that work without opening the app.

import { applyAction, buildReminder, markNotified, toISODate, attentionCount, reminderOptions } from './js/core.js';
import { loadState, saveState } from './js/store.js';

const CACHE = 'best-before-v1';
const ASSETS = [
  './',
  './index.html',
  './css/styles.css',
  './js/app.js',
  './js/core.js',
  './js/foods.js',
  './js/store.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/badge-96.png',
  './icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

// Network first (so updates always arrive), falling back to the cache offline.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(request).then((res) => {
    if (res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(request.mode === 'navigate' ? './index.html' : request, copy));
    }
    return res;
  }).catch(async () => (await caches.match(request, { ignoreSearch: true }))
    || (request.mode === 'navigate' ? caches.match('./index.html') : Response.error())));
});

// ------------------------------------------------------------ reminders ---

async function notifyClients() {
  const clients = await self.clients.matchAll({ type: 'window' });
  clients.forEach((c) => c.postMessage({ type: 'state-changed' }));
}

async function updateBadge(state) {
  try {
    const n = attentionCount(state.items, toISODate());
    if (n && self.navigator.setAppBadge) await self.navigator.setAppBadge(n);
    else if (self.navigator.clearAppBadge) await self.navigator.clearAppBadge();
  } catch { /* badging is optional */ }
}

async function checkReminders() {
  const state = await loadState();
  await updateBadge(state);
  if (!state.settings.notifications || self.Notification?.permission !== 'granted') return;
  const reminder = buildReminder(state);
  if (!reminder) return;
  await showReminder(reminder);
  await saveState(markNotified(state, reminder.ids, toISODate()));
  await notifyClients();
}

async function showReminder(reminder) {
  await self.registration.showNotification(reminder.title, reminderOptions(reminder));
}

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'best-before-check') event.waitUntil(checkReminders());
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'check-reminders') event.waitUntil(checkReminders());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const { itemId } = event.notification.data || {};
  event.waitUntil((async () => {
    if (itemId && ['cook', 'eat', 'thaw', 'snooze'].includes(event.action)) {
      const state = await loadState();
      const { state: next } = applyAction(state, itemId, event.action, toISODate());
      await saveState(next);
      await updateBadge(next);
      await notifyClients();
      return;
    }
    // Plain tap: open (or focus) the app, highlighting the item if there is one.
    const url = new URL(itemId ? `./?item=${encodeURIComponent(itemId)}` : './', self.registration.scope).href;
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const existing = clients.find((c) => c.url.startsWith(self.registration.scope));
    if (existing) {
      await existing.focus();
      existing.postMessage({ type: 'open-item', itemId });
    } else {
      await self.clients.openWindow(url);
    }
  })());
});
