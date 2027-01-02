// @ts-check
// THE REALM SIMULATION, NOBLE HOUSES & DYNASTIES (Daggerfall Ultimate): canonical Iliac Bay houses (House Gothryd, House Woodborne, House Akorithi,
// House Direnni, etc.), deterministic regional houses, yearly aging/infirmity milestones, and dynasty prestige. Pure.
import { mix } from '../cityEvents/cityEventLaw.js';
import { ADULT, ageOf, alive, dice } from './characters.js';
import { heldBy } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').House} House @typedef {import('./types.d.ts').Character} Character @typedef {import('./types.d.ts').Event} Event */

/** Canonical Iliac Bay noble houses keyed by region index. */
export const CANONICAL_HOUSES = Object.freeze(/** @type {Record<number, string>} */ ({
  9: 'House Direnni',
  17: 'House Gothryd',
  19: 'House Bridwell',
  20: 'House Akorithi',
  21: 'House Mynisera',
  22: 'House Shrike',
  23: 'House Woodborne',
  26: 'Clan Gortwog',
  5: 'House Dwynnen',
  18: 'House Glenpoint',
  32: 'House Northmoor',
  33: 'House Menevia',
  62: 'House Montclair',
  63: 'House Lhotun',
  64: 'House Solitude',
  65: 'House Hlaalu',
  66: 'House Alinor',
  67: 'House Camoran',
  68: 'House Anequina',
  69: 'Clan Archein',
  70: 'House Septim',
}));

const PREFIX = Object.freeze(['Val', 'Cor', 'Mor', 'Bel', 'Ald', 'Fen', 'Gar', 'Hal', 'Kel', 'Lor', 'Mar', 'Nor', 'Ost', 'Pel', 'Ran', 'Sel', 'Tor', 'Var', 'Wes', 'Zan']);
const SUFFIX = Object.freeze(['mont', 'borne', 'wick', 'crest', 'mere', 'ford', 'garde', 'thorne', 'vale', 'stead', 'well', 'helm', 'croft', 'bridge', 'march', 'hold']);

/** Deterministic noble house name for a region/seed. */
export function houseNameFor(/** @type {number} */ region, /** @type {number} */ seed) {
  if (region in CANONICAL_HOUSES) return CANONICAL_HOUSES[region];
  const a = PREFIX[mix(seed, 0x401) % PREFIX.length];
  const b = SUFFIX[mix(seed, 0x402) % SUFFIX.length];
  return `House ${a}${b}`;
}

/** Ensures a noble House exists for a ruler and links `c.houseId`. */
export function ensureHouse(/** @type {RealmState} */ s, /** @type {Character} */ c, /** @type {number} */ region, /** @type {string|null} */ forcedName = null) {
  const houses = (s.houses ??= {});
  if (c.houseId && houses[c.houseId]) return houses[c.houseId];
  const id = `h${region >= 0 && !houses[`h${region}`] ? region : s.next++}`;
  const name = forcedName ?? houseNameFor(region, c.seed);
  const h = /** @type {House} */ ({ id, name, founder: c.id, region, prestige: region in CANONICAL_HOUSES ? 120 : 40, founded: s.day });
  houses[id] = h;
  c.houseId = id;
  if (c.house == null) c.house = c.seed;
  return h;
}

/** House record of a character, or null. */
export const houseOf = (/** @type {RealmState} */ s, /** @type {Character|null|undefined} */ c) => (c?.houseId ? s.houses?.[c.houseId] ?? null : null);

/** Living members of a noble House. */
export const houseMembers = (/** @type {RealmState} */ s, /** @type {string} */ houseId) =>
  Object.values(s.chars).filter((c) => alive(c) && c.houseId === houseId);

/**
 * Yearly aging, coming-of-age, infirmity, and dynasty prestige tick.
 * Called once per year (`s.day % YEAR === 0`) inside `dayOf()`.
 */
export function yearlyTick(/** @type {RealmState} */ s, /** @type {Event[]} */ out) {
  const houses = s.houses ?? {};
  for (const c of Object.values(s.chars)) {
    if (!alive(c)) continue;
    const age = ageOf(s, c);
    if (age === ADULT) {
      out.push({ t: 'cameOfAge', day: s.day, region: c.region, who: c.seed, name: c.name, houseId: c.houseId });
    }
    if (!c.kept && !c.infirm && age >= 60 && dice(s, c.seed, 0x1af, 100) < Math.min(45, (age - 55) * 2)) {
      c.infirm = true;
      out.push({ t: 'infirm', day: s.day, region: c.region, who: c.seed, name: c.name });
    }
    if (c.houseId && houses[c.houseId]) {
      const held = heldBy(s, c.id);
      if (held.length) {
        let gain = 0;
        for (const t of held) gain += t.tier === 'kingdom' ? 12 : t.tier === 'duchy' ? 5 : 1;
        houses[c.houseId].prestige = Math.min(10000, houses[c.houseId].prestige + gain);
      }
    }
  }
}
