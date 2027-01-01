// @ts-check
// POLITICS SAVE/LOAD PERSISTENCE (Daggerfall Ultimate):
// Serializes the packed RealmSim political state (characters, titles, houses, councils,
// schemes, secrets, alliances, wars, guild estates, trade/embargoes, AE/coalitions,
// regional control, Numidium crisis, and pending dilemmas) per player save slot into
// IndexedDB with automatic localStorage (`appStorage()`) and in-memory headless fallback.
import { appStorage } from '../appStorage.js';

export const POLITICS_DB_NAME = 'dff-politics-db';
export const POLITICS_DB_VERSION = 1;
export const POLITICS_STORE_NAME = 'slots';
export const POLITICS_STORAGE_PREFIX = 'dff.politics.slot.';
export const POLITICS_SAVE_SCHEMA_VERSION = 2;

/**
 * Schema-versioned migration & resilience guard: safely upgrades v1/legacy/raw payloads
 * to schema v2 and returns null (never throws) on corrupted or invalid records.
 */
export function migratePoliticsPayload(/** @type {any} */ raw) {
  if (!raw || typeof raw !== 'object') return null;
  const sim = raw.sim && typeof raw.sim === 'object' ? raw.sim : raw;
  if (!sim || typeof sim !== 'object' || sim.v !== 1 || !Array.isArray(sim.c) || !Array.isArray(sim.t)) {
    return null;
  }
  return {
    v: POLITICS_SAVE_SCHEMA_VERSION,
    savedAt: Number.isFinite(Number(raw.savedAt)) ? Number(raw.savedAt) : Date.now(),
    sim,
  };
}

/** Headless/in-memory fallback when neither IndexedDB nor localStorage is available. */
const _memory = new Map();

const normalizeSlot = (/** @type {any} */ slotId) => {
  const s = String(slotId ?? 'default').trim();
  return s ? s.slice(0, 96) : 'default';
};

/** Opens IndexedDB if available in the current runtime; returns null in Node/headless or private mode. */
function openIdb() {
  return new Promise((resolve) => {
    try {
      const idb = globalThis.indexedDB;
      if (!idb || typeof idb.open !== 'function') { resolve(null); return; }
      const req = idb.open(POLITICS_DB_NAME, POLITICS_DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(POLITICS_STORE_NAME)) {
          db.createObjectStore(POLITICS_STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

/** Synchronous localStorage/memory write (fast path alongside `saveSlots.js` and `modSaveData`). */
export function savePoliticsSlotSync(/** @type {string} */ slotId, /** @type {any} */ packedState) {
  const key = normalizeSlot(slotId);
  const payload = JSON.stringify({ v: POLITICS_SAVE_SCHEMA_VERSION, savedAt: Date.now(), sim: packedState });
  _memory.set(key, payload);
  try {
    const st = appStorage();
    if (st) st.setItem(POLITICS_STORAGE_PREFIX + key, payload);
    return true;
  } catch {
    return true;
  }
}

/** Synchronous localStorage/memory read. Returns the migrated packed `sim` object or null. */
export function loadPoliticsSlotSync(/** @type {string} */ slotId) {
  const key = normalizeSlot(slotId);
  let raw = null;
  try {
    const st = appStorage();
    if (st) raw = st.getItem(POLITICS_STORAGE_PREFIX + key);
  } catch {
    raw = null;
  }
  if (!raw) raw = _memory.get(key) ?? null;
  if (!raw) return null;
  try {
    const migrated = migratePoliticsPayload(JSON.parse(raw));
    return migrated ? migrated.sim : null;
  } catch {
    return null;
  }
}

/** Saves packed political state to IndexedDB (when available) AND localStorage/memory. */
export async function savePoliticsSlot(/** @type {string} */ slotId, /** @type {any} */ packedState) {
  const key = normalizeSlot(slotId);
  savePoliticsSlotSync(key, packedState);
  const db = await openIdb();
  if (!db) return true;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(POLITICS_STORE_NAME, 'readwrite');
      tx.objectStore(POLITICS_STORE_NAME).put({ v: POLITICS_SAVE_SCHEMA_VERSION, savedAt: Date.now(), sim: packedState }, key);
      tx.oncomplete = () => { db.close(); resolve(true); };
      tx.onerror = () => { db.close(); resolve(true); };
    } catch {
      try { db.close(); } catch { /* ignore */ }
      resolve(true);
    }
  });
}

/** Loads packed political state from IndexedDB first, falling back to localStorage/memory. */
export async function loadPoliticsSlot(/** @type {string} */ slotId) {
  const key = normalizeSlot(slotId);
  const db = await openIdb();
  if (db) {
    const fromIdb = await new Promise((resolve) => {
      try {
        const tx = db.transaction(POLITICS_STORE_NAME, 'readonly');
        const req = tx.objectStore(POLITICS_STORE_NAME).get(key);
        req.onsuccess = () => { db.close(); resolve(req.result ?? null); };
        req.onerror = () => { db.close(); resolve(null); };
      } catch {
        try { db.close(); } catch { /* ignore */ }
        resolve(null);
      }
    });
    const migrated = migratePoliticsPayload(fromIdb);
    if (migrated) return migrated.sim;
  }
  return loadPoliticsSlotSync(key);
}

/** Deletes a saved political state slot from IndexedDB, localStorage, and memory. */
export async function deletePoliticsSlot(/** @type {string} */ slotId) {
  const key = normalizeSlot(slotId);
  _memory.delete(key);
  try {
    const st = appStorage();
    if (st) st.removeItem(POLITICS_STORAGE_PREFIX + key);
  } catch { /* ignore */ }
  const db = await openIdb();
  if (!db) return true;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(POLITICS_STORE_NAME, 'readwrite');
      tx.objectStore(POLITICS_STORE_NAME).delete(key);
      tx.oncomplete = () => { db.close(); resolve(true); };
      tx.onerror = () => { db.close(); resolve(true); };
    } catch {
      try { db.close(); } catch { /* ignore */ }
      resolve(true);
    }
  });
}

/** Lists all saved political slot IDs across IndexedDB, localStorage, and memory. */
export async function listPoliticsSlots() {
  const keys = new Set(_memory.keys());
  try {
    const st = appStorage();
    if (st) {
      for (let i = 0; i < st.length; i++) {
        const k = st.key(i);
        if (k && k.startsWith(POLITICS_STORAGE_PREFIX)) keys.add(k.slice(POLITICS_STORAGE_PREFIX.length));
      }
    }
  } catch { /* ignore */ }
  const db = await openIdb();
  if (db) {
    const idbKeys = await new Promise((resolve) => {
      try {
        const tx = db.transaction(POLITICS_STORE_NAME, 'readonly');
        const req = tx.objectStore(POLITICS_STORE_NAME).getAllKeys();
        req.onsuccess = () => { db.close(); resolve(Array.isArray(req.result) ? req.result : []); };
        req.onerror = () => { db.close(); resolve([]); };
      } catch {
        try { db.close(); } catch { /* ignore */ }
        resolve([]);
      }
    });
    for (const k of idbKeys) keys.add(String(k));
  }
  return [...keys].sort();
}

/** Clears all political slots (used by new-world reset or unit tests). */
export async function clearAllPoliticsSlots() {
  const slots = await listPoliticsSlots();
  for (const s of slots) await deletePoliticsSlot(s);
  _memory.clear();
}
