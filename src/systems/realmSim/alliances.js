// @ts-check
// THE REALM SIMULATION, MARRIAGE ALLIANCES (Daggerfall Ultimate): AI marriages forge automatic defensive alliances between ruling houses. Pure.
import { alive } from './characters.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Alliance} Alliance @typedef {import('./types.d.ts').Event} Event */

export const ALLIANCES_MOST = 120;

/** Canonical unordered pair key for two characters. */
const samePair = (/** @type {Alliance} */ al, /** @type {string} */ a, /** @type {string} */ b) =>
  (al.a === a && al.b === b) || (al.a === b && al.b === a);

/** Whether two rulers currently share an active defensive marriage alliance. */
export function areAllied(/** @type {RealmState} */ s, /** @type {string} */ a, /** @type {string} */ b) {
  if (!a || !b || a === b || !s.alliances?.length) return false;
  return s.alliances.some((al) => samePair(al, a, b) && alive(s.chars[al.a]) && alive(s.chars[al.b]));
}

/** Returns all living defensive allies of `charId`. */
export function alliesOf(/** @type {RealmState} */ s, /** @type {string} */ charId) {
  if (!s.alliances?.length) return [];
  const out = /** @type {string[]} */ ([]);
  for (const al of s.alliances) {
    const other = al.a === charId ? al.b : al.b === charId ? al.a : null;
    if (other && alive(s.chars[other]) && !out.includes(other)) out.push(other);
  }
  return out;
}

/** Registers a defensive marriage alliance between two heads of house (`a`, `b`) bound via spouses `[s1, s2]`. */
export function formMarriageAlliance(/** @type {RealmState} */ s, /** @type {string} */ a, /** @type {string} */ b, /** @type {[string, string]} */ via, /** @type {Event[]|null} */ out = null) {
  if (!a || !b || a === b || !alive(s.chars[a]) || !alive(s.chars[b])) return null;
  const list = (s.alliances ??= []);
  if (list.length >= ALLIANCES_MOST) return null;
  const existing = list.find((al) => samePair(al, a, b));
  if (existing) return existing;
  const al = /** @type {Alliance} */ ({ a, b, via, since: s.day });
  list.push(al);
  if (out) {
    out.push({ t: 'allianceFormed', day: s.day, region: s.chars[a].region, a: s.chars[a].seed, b: s.chars[b].seed, aName: s.chars[a].name, bName: s.chars[b].name });
  }
  return al;
}

/** Prunes alliances whose rulers or both bridge spouses have died. */
export function pruneAlliances(/** @type {RealmState} */ s) {
  if (!s.alliances?.length) return;
  s.alliances = s.alliances.filter((al) => {
    const aliveA = alive(s.chars[al.a]);
    const aliveB = alive(s.chars[al.b]);
    const bridgeAlive = alive(s.chars[al.via[0]]) || alive(s.chars[al.via[1]]);
    return aliveA && aliveB && bridgeAlive;
  });
}
