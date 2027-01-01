// @ts-check
// THE CREATION KIT, THE SHELF (Daggerfall Ultimate): the mods on this device - each kept whole under its own key, which of them are
// on, and the one file a mod is shared as.
import { appStorage } from '../appStorage.js';
import { cleanMod, MOD_BYTES, newId } from './kitLaw.js';

const LIST = 'dff-kit', KEY = (/** @type {string} */ id) => `dff-kit:${id}`;
const box = () => appStorage();
const read = (/** @type {string} */ k) => { try { return JSON.parse(box()?.getItem(k) ?? 'null'); } catch { return null; } };
const write = (/** @type {string} */ k, /** @type {any} */ v) => { try { const b = box(); if (!b) return false; b.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

/** The shelf: [{ id, name, by, ver, on, n }]. */
export const shelf = () => { const l = read(LIST)?.mods; return Array.isArray(l) ? l.filter((m) => m && typeof m.id === 'string') : []; };
export const lastOpen = () => read(LIST)?.open ?? null;
const keep = (/** @type {any[]} */ mods, open = lastOpen()) => write(LIST, { mods, open });
export const setOpen = (/** @type {string|null} */ id) => keep(shelf(), id);
export const loadMod = (/** @type {string} */ id) => cleanMod(read(KEY(id)));
/** Kept whole; false where this device has no room. */
export function saveMod(/** @type {any} */ mod) {
  const m = cleanMod(mod);
  if (!m || !write(KEY(m.id), m)) return false;
  const l = shelf(), at = l.findIndex((x) => x.id === m.id), row = { id: m.id, name: m.name, by: m.by, ver: m.ver, on: at < 0 ? 1 : l[at].on };
  if (at < 0) l.push(row); else l[at] = row;
  return keep(l, m.id);
}
export function dropMod(/** @type {string} */ id) { try { box()?.removeItem(KEY(id)); } catch { /* gone already */ } keep(shelf().filter((m) => m.id !== id), lastOpen() === id ? null : lastOpen()); }
export function turnMod(/** @type {string} */ id, /** @type {boolean} */ on) { const l = shelf(), m = l.find((x) => x.id === id); if (m) { m.on = on ? 1 : 0; keep(l); } }
/** Every mod that is on, whole. `only`: one mod alone (the Test button). */
export const activeMods = (/** @type {string|null} */ only = null) => shelf().filter((m) => (only ? m.id === only : m.on)).map((m) => loadMod(m.id)).filter(Boolean);

// ---- SHARING: one file, `<name>.dfkit.json`
export const fileName = (/** @type {any} */ mod) => `${(mod.name || 'mod').replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/ +/g, '-') || 'mod'}.dfkit.json`;
export const toText = (/** @type {any} */ mod) => JSON.stringify({ dfkit: 1, mod: cleanMod(mod) });
/** A mod out of a file's words, or `{ why }`: 'size', 'file'. */
export function fromText(/** @type {string} */ text) {
  if (typeof text !== 'string' || text.length > MOD_BYTES) return { why: 'size' };
  let d = null;
  try { d = JSON.parse(text.trim()); } catch { return { why: 'file' }; }
  const mod = cleanMod(d?.dfkit ? d.mod : d);
  return mod ? { mod } : { why: 'file' };
}
export const copyOf = (/** @type {any} */ mod, /** @type {string} */ name) => ({ ...structuredClone(mod), id: newId(), name });

// ---- THE TEST: the mod the Test button plays, kept over the page's own reload so quitting the game comes back to the kit
const TEST = 'dff-kit-test';
const session = () => { try { return globalThis.sessionStorage ?? null; } catch { return null; } };
export const setTest = (/** @type {any} */ v) => { try { if (v) session()?.setItem(TEST, JSON.stringify(v)); else session()?.removeItem(TEST); } catch { /* no session: the test ends with the page */ } };
/** `{ id, map?, dungeon? }` or null. */
export const testing = () => { try { const v = JSON.parse(session()?.getItem(TEST) ?? 'null'); return v && typeof v.id === 'string' ? v : null; } catch { return null; } };
