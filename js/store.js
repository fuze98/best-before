// Tiny IndexedDB key-value store. IndexedDB (rather than localStorage) is
// used because the service worker needs to read the pantry to send
// reminders while the app is closed.

import { normalizeState } from './core.js';

const DB_NAME = 'best-before';
const STORE = 'kv';
const KEY = 'state';

let dbPromise;
function openDB() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

function run(mode, fn) {
  return openDB().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req && req.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  }));
}

export async function loadState() {
  try {
    return normalizeState(await run('readonly', (s) => s.get(KEY)));
  } catch (err) {
    console.warn('Falling back to localStorage', err);
    try {
      return normalizeState(JSON.parse(localStorage.getItem(DB_NAME) || 'null'));
    } catch {
      return normalizeState(null);
    }
  }
}

export async function saveState(state) {
  try {
    await run('readwrite', (s) => s.put(state, KEY));
  } catch (err) {
    console.warn('Saving to localStorage instead', err);
    localStorage.setItem(DB_NAME, JSON.stringify(state));
  }
}

/** Ask the browser not to evict our data under storage pressure. */
export async function requestPersistence() {
  try {
    if (navigator.storage && navigator.storage.persist && !(await navigator.storage.persisted())) {
      await navigator.storage.persist();
    }
  } catch { /* best effort */ }
}
