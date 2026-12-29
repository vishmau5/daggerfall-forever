// @ts-check
// CITY EVENTS (Daggerfall Ultimate): AN INVASION AND A DRAGON ATTACK, DFO's two newest world events. There a developer
// starts each by hand from a staff window; here they come by themselves, to the city nearest the player, in single player and
// in a private co-op game. The public servers' own are theirs: nothing here runs on one.
// The fights are DFO's (net/invasion/invasionBrain.js, net/dragon/dragonBrain.js); the waves are smaller, for a phone.
// Imports nothing of the game's.

/** Fewer foes than DFO's 6 to 15 a wave: each costs a phone its frame. */
export const INVASION_WAVES = 10;
const WAVE_SIZES = Object.freeze([3, 3, 4, 4, 4, 5, 5, 6, 6, 7]);
export const invasionWaveSize = (/** @type {number} */ k) => WAVE_SIZES[Math.max(0, Math.min(WAVE_SIZES.length - 1, k))];
/** The third phase's waves, each; and the most foes standing at once. */
export const INVASION_PHASE3_WAVE = 4;
export const INVASION_STANDING_MAX = 8;
export const INVASION_PHASE3_AT = 1 / 3;
export const INVASION_BOSS_SIZE = 300;
/** The boss's health: these seconds of every fighter's reference damage together (DFO's is a flat 60 000, made for a crowd). */
export const INVASION_BOSS_S = 200;

/** The families, `kinds` and `boss` MobileTypes numbers. */
export const INVASION_FAMILIES = Object.freeze([
  Object.freeze({ id: 'daedra', label: 'Daedra', kinds: Object.freeze([25, 26, 27, 29, 35, 36, 37, 38]), boss: 31 }),
  Object.freeze({ id: 'undead', label: 'Undead', kinds: Object.freeze([15, 17, 18, 19, 23, 28]), boss: 33 }),
  Object.freeze({ id: 'werewolves', label: 'Werewolves', kinds: Object.freeze([9, 14]), boss: 9 }),
  Object.freeze({ id: 'orcs', label: 'Orcs', kinds: Object.freeze([7, 12, 21]), boss: 24 }),
  Object.freeze({ id: 'humans', label: 'Humans', kinds: Object.freeze([144, 145, 143, 141, 136, 130, 129]), boss: 145 }),
  Object.freeze({ id: 'dwemer', label: 'Dwemer machines', kinds: Object.freeze([289, 6, 289, 270]), boss: 290 }),   // DWEMER: spheres, brass spiders and golems, a Steam Centurion their master
]);

export const DWEMER_FAMILY = INVASION_FAMILIES.length - 1;
export const CITY_INVASION = 1;
export const CITY_DRAGON = 2;
/** From its word to its start (ms at the game's own pace: 10 minutes are two game hours), and how long each stands. */
export const CITY_EVENT_WAIT_MS = 10 * 60 * 1000;
export const INVASION_RUN_MS = 2 * 60 * 60 * 1000;
/** The dragon's stay (net/dragon/dragonLaw.js DRAGON_STAY_MS, held equal by the test). */
export const DRAGON_RUN_MS = 40 * 60 * 1000;
/** One event every this many game days, and no farther than this from the player (map pixels). */
export const CITY_EVENT_EVERY_DAYS = 3;
export const CITY_EVENT_NEAR_PX = 40;

export const CITY_EVENT_ID_RE = /^c[0-9a-z]{9}$/;
/** @typedef {{ id: string, tb: 1|2, fm: number, nm: string, rg: number, px: number, py: number, at: number, go: number, ue: number, slot: number }} CityEvent */

const int = (/** @type {unknown} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Number.isSafeInteger(v) && /** @type {number} */ (v) >= lo && /** @type {number} */ (v) <= hi;
/** An event off the wire or a store, projected - or null. @param {any} e @returns {CityEvent|null} */
export function validCityEvent(e) {
  if (!e || typeof e !== 'object' || typeof e.id !== 'string' || !CITY_EVENT_ID_RE.test(e.id)) return null;
  if (e.tb !== CITY_INVASION && e.tb !== CITY_DRAGON) return null;
  if (!int(e.fm, 0, INVASION_FAMILIES.length - 1) || typeof e.nm !== 'string' || !e.nm) return null;
  if (!int(e.rg, 0, 255) || !int(e.px, -8192, 8192) || !int(e.py, -8192, 8192) || !int(e.slot, 0, 1e9)) return null;
  if (![e.at, e.go, e.ue].every((v) => Number.isSafeInteger(v)) || e.go < e.at || e.ue <= e.go || e.ue - e.at > 6 * 3_600_000) return null;
  return { id: e.id, tb: e.tb, fm: e.fm, nm: e.nm.slice(0, 60), rg: e.rg, px: e.px, py: e.py, at: e.at, go: e.go, ue: e.ue, slot: e.slot };
}
export const cityEventBegun = (/** @type {{go: number}} */ e, /** @type {number} */ now) => now >= e.go;
export const cityEventOver = (/** @type {{ue: number}} */ e, /** @type {number} */ now) => now >= e.ue;
export const familyOf = (/** @type {{tb: number, fm: number}} */ e) => (e?.tb === CITY_INVASION ? (INVASION_FAMILIES[e.fm] ?? null) : null);

/** A small even hash of two integers, 0..2^32-1. @param {number} a @param {number} b */
export function mix(a, b) {
  let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x7f4a7c15, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return (h ^ (h >>> 15)) >>> 0;
}
/** Which event a slot brings: the Dwemer's machines, another army, a dragon, in turn; the army's family by the slot. @param {number} slot */
export function eventOfSlot(slot) {
  return slot % 3 === 2 ? { tb: CITY_DRAGON, fm: 0 } : { tb: CITY_INVASION, fm: slot % 3 === 0 ? DWEMER_FAMILY : mix(slot, 7) % DWEMER_FAMILY };
}
/** The city nearest a pixel, within reach. @param {{x: number, y: number}} here @param {Iterable<any>} cities */
export function nearestCity(here, cities) {
  let best = null, bestD = CITY_EVENT_NEAR_PX;
  for (const c of cities ?? []) {
    const d = Math.hypot(c.px - here.x, c.py - here.y);
    if (d < bestD || (d === bestD && !best)) { best = c; bestD = d; }
  }
  return best;
}
/** THE EVENT for a slot at a city, told at `at`. @param {{ slot: number, city: any, at: number, rand?: () => number }} o @returns {CityEvent|null} */
export function newCityEvent({ slot, city, at, rand = Math.random, what = null, wait = CITY_EVENT_WAIT_MS }) {
  const { tb, fm } = what ?? eventOfSlot(slot);
  const id = `c${Array.from({ length: 9 }, () => Math.floor(rand() * 36).toString(36)).join('')}`;
  const go = Math.floor(at) + wait;
  return validCityEvent({ id, tb, fm, nm: String(city?.name ?? ''), rg: city?.region ?? 0, px: city?.px, py: city?.py, at: Math.floor(at), go, ue: go + (tb === CITY_DRAGON ? DRAGON_RUN_MS : INVASION_RUN_MS), slot });
}
