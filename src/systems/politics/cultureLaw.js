// @ts-check
// TOWN POLITICS, THE PEOPLES' LAW (Daggerfall Ultimate): how Bretons and Redguards each train their soldiers and spy on each other.
// A Breton town has a tilt yard and its kingdom's knightly order; a town of the Crowns a Hall of the Virtues of War, with its sword-singers;
// a Forebear port a naval garrison and its marines. Pure: whose a town is comes of its region, its coast and its seed.
import { mix } from '../cityEvents/cityEventLaw.js';

const clamp = (/** @type {number} */ n, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, n));
/** @typedef {'breton'|'crown'|'forebear'} Culture */
export const CULTURES = /** @type {readonly Culture[]} */ (Object.freeze(['breton', 'crown', 'forebear']));
export const ORC_LAND = 26;   // Orsinium: under Breton names, but no Breton's
/** `race` the region's (REGION_RACES: 0 Breton, 1 Redguard), `coast` whether the sea is by it. @returns {Culture|null} */
export function cultureOf(/** @type {number} */ region, /** @type {number|null|undefined} */ race, /** @type {boolean} */ coast, /** @type {number} */ seed) {
  if (race === 0) return region === ORC_LAND ? null : 'breton';
  if (race !== 1) return null;
  return (mix(seed, 0xc40) % 100 < 85) === coast ? 'forebear' : 'crown';   // the Forebears hold the ports, the Crowns the sands, and a few each of the other's
}
export const redguard = (/** @type {Culture|null} */ c) => c === 'crown' || c === 'forebear';
/** The Bay's ten knightly orders, by the region each serves (UESP, Daggerfall:Knightly Orders). */
export const ORDER_OF = Object.freeze({ 17: 'dragon', 21: 'flame', 18: 'owl', 23: 'rose', 5: 'raven', 20: 'candle', 22: 'horn', 54: 'hawk', 43: 'wheel', 51: 'scarab' });
const BRETON_ORDERS = Object.freeze(['dragon', 'flame', 'owl', 'rose', 'raven']);
/** The order that trains a region's knights: its own, or one of High Rock's that keeps a chapter there. Hammerfell's regions without one have none. */
export const orderOf = (/** @type {number} */ region, /** @type {Culture|null} */ c) => /** @type {any} */ (ORDER_OF)[region] ?? (c === 'breton' ? BRETON_ORDERS[mix(region, 0x0d) % 5] : null);

// ---- lessons: one at a time, stronger with the ground's level and the soldiers' skill
export const LESSONS = Object.freeze({
  breton: Object.freeze(['joust', 'blade', 'ward']), crown: Object.freeze(['footwork', 'scimitar', 'singing']), forebear: Object.freeze(['boarding', 'bows', 'harbour']),
});
/** At their best, beside a plain soldier: `hit`, `life`, `pace`, `horse` (a rider's hit), `bow` (an archer's); `edge` of 100 where nobody watches; `ride` of 100 by the share of riders. */
export const LESSON_DOES = /** @type {Readonly<Record<string, any>>} */ (Object.freeze({
  joust: { horse: 0.4, edge: 1, ride: 25 }, blade: { hit: 0.14, edge: 6 }, ward: { life: 0.25, edge: 6 },
  footwork: { pace: 0.2, life: 0.1, edge: 6 }, scimitar: { hit: 0.18, life: -0.05, edge: 6 }, singing: { hit: 0.05, edge: 3, learn: 1.5, elite: 0.25 },
  boarding: { hit: 0.08, life: 0.1, edge: 6 }, bows: { bow: 0.45, edge: 5 }, harbour: { edge: 2, hold: 6, trade: 0.1, guard: 10 },
}));
export const lessonOf = (/** @type {any} */ rec, /** @type {Culture|null} */ c) => (c ? (LESSONS[c].includes(rec?.ls) ? rec.ls : LESSONS[c][0]) : null);
/** 0..1. */
export const lessonForce = (/** @type {number} */ level, /** @type {number} */ q) => (clamp(level, 0, 3) / 3) * (0.3 + 0.7 * (clamp(q, 0, 100) / 100));
export function lessonDoes(/** @type {string|null} */ id, /** @type {number} */ force) {
  const d = (id && LESSON_DOES[id]) || {}, x = (/** @type {string} */ f) => (d[f] ?? 0) * force;
  return { hit: x('hit'), life: x('life'), pace: x('pace'), horse: x('horse'), bow: x('bow'), elite: x('elite'), trade: x('trade'), guard: x('guard'), learn: x('learn'), edge: x('edge'), hold: x('hold'), ride: x('ride') };
}

// ---- the best of them: knights of an order, sword-singers, marines
export const ELITE_SKILL = 45, ELITE_GOLD = 110;
export const eliteMost = (/** @type {number} */ level) => [0, 0, 0.1, 0.2][level] ?? 0;
export const ELITE_DOES = Object.freeze({ breton: { hit: 1.35, life: 1.4 }, crown: { hit: 1.6, life: 1.2 }, forebear: { hit: 1.35, life: 1.35 } });
export const eliteEdge = (/** @type {number} */ share) => clamp(share, 0, 0.2) * 60;

/** How a town's own army leans, of 100: Breton lords ride, the Crowns fight on foot, the Forebears shoot. [more of, less of] */
export const LEANS = Object.freeze({ breton: ['knight', 'foot'], crown: ['foot', 'archer'], forebear: ['archer', 'knight'] });

// ---- intrigue
export const RINGS_MOST = 3, RING_SHARE = 0.3, RING_BUST = 0.015, EYES_DAYS = 60, SPIES_DAYS = 40, SPIES_TAX = 0.1, SIDE_REST = 30;
/** Which plots only one people's courts know; the rest are everyone's. */
export const PLOT_OF = Object.freeze({ informant: 'breton', scandal: 'breton', sabotage: 'redguard', falseflag: 'redguard', merchants: 'redguard' });
export const plotFits = (/** @type {string} */ kind, /** @type {Culture|null} */ c) => { const of = /** @type {any} */ (PLOT_OF)[kind]; return !of || (of === 'breton' ? c === 'breton' : redguard(c)); };
/** What a Crown or Forebear lord thinks of one who has taken a side. */
export const sideThinks = (/** @type {string|undefined} */ side, /** @type {Culture|null} */ c) => (!side || !redguard(c) ? 0 : side === c ? 15 : -20);
/** The night's work between Crowns and Forebears in a region: [who did it, who was struck], or null. The same for every game. */
export function covert(/** @type {number} */ region, /** @type {number} */ day, /** @type {{ culture: Culture|null }[]} */ towns) {
  const d = mix(mix(region, 0xc0e), day);
  if (d % 100 >= 7) return null;
  const by = towns.filter((x) => x.culture === (d & 128 ? 'crown' : 'forebear')), to = towns.filter((x) => x.culture === (d & 128 ? 'forebear' : 'crown'));
  return by.length && to.length ? [by[mix(d, 1) % by.length], to[mix(d, 2) % to.length]] : null;
}
