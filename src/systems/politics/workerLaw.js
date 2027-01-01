// @ts-check
// TOWN POLITICS, THE WORKERS' LAW (Daggerfall Ultimate): each villager's strength, weakness and two traits; the work a lord may give
// them and how good they are at it; what they earn, spend and keep; and the errands they may be sent on. Pure: who somebody is comes
// from their seed (and, on the street, from the resident's own temper), so only those given work are written down:
//   rec.wk { [id]: { j job or null, d the day it was given, g gold they had then, n name, s seed, o their own trade, v their temper, t errand, td its day, p patrol place } }
import { mix } from '../cityEvents/cityEventLaw.js';
import * as V from './villageLaw.js';
import { isPatrolPlace, cleanSoldierGear, SOLDIER_LEVEL_MAX, MAX_ENLISTED_TIER } from './patrolLaw.js';

const clamp = (/** @type {number} */ n, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, n));

const two = (/** @type {any} */ n) => Math.round((Number(n) || 0) * 100) / 100;
/** A resident of the living town as a soul, and what of one is written down and read again when the town is far away. @returns {Soul} */
export const soulOf = (/** @type {any} */ res, /** @type {number} */ seed) => ({ id: res.id, seed, name: res.name, job: res.job, temper: res.temper, social: two(res.social), pious: two(res.pious), drink: two(res.drink) });
export const written = (/** @type {Soul} */ w) => ({ n: w.name, s: w.seed, ...(w.job ? { o: w.job } : {}), ...(w.social != null ? { v: [w.temper ?? 1, w.social, w.pious ?? 0, w.drink ?? 0] } : {}) });
/** @returns {Soul} */
export const readSoul = (/** @type {string} */ id, /** @type {any} */ x) => ({ id, seed: x.s, name: x.n, job: x.o, ...(x.v ? { temper: x.v[0], social: x.v[1], pious: x.v[2], drink: x.v[3] } : {}) });

// ---- the work
export const WORKER_JOBS = Object.freeze(['farmer', 'woodcutter', 'miner', 'soldier', 'hunter', 'smith', 'builder', 'trader', 'healer', 'fisher', 'guard', 'messenger', 'ringer', 'trainer', 'thief']);
const BORN_FOR = 9;   // the first of them: what somebody is born for stays what it was
/** By work: the good it brings and a day's worth of it, the pay a day, and how the living town plans their day (livingWorld/dayPlan.js). */
export const WORK = Object.freeze({
  farmer: Object.freeze({ good: 'fruit', times: 5, pay: 4, plan: 'farmer' }),
  woodcutter: Object.freeze({ good: 'wood', times: 5, pay: 4, plan: 'farmer' }),
  miner: Object.freeze({ good: 'ore', times: 5, pay: 6, plan: 'farmer' }),
  soldier: Object.freeze({ pay: 5, plan: 'town-soldier' }),
  hunter: Object.freeze({ good: 'fruit', day: 0.6, pay: 4, plan: 'hunter' }),
  smith: Object.freeze({ pay: 6, plan: 'smith' }),
  builder: Object.freeze({ pay: 5, plan: 'labourer' }),
  trader: Object.freeze({ pay: 7, plan: 'trader' }),
  healer: Object.freeze({ pay: 5, plan: 'priest' }),
  fisher: Object.freeze({ good: 'fruit', day: 0.7, pay: 4, plan: 'fisher' }),
  guard: Object.freeze({ pay: 5, plan: 'town-soldier' }),
  messenger: Object.freeze({ pay: 4, plan: 'courier' }),
  ringer: Object.freeze({ pay: 3, plan: 'ringer' }),
  trainer: Object.freeze({ pay: 6, plan: 'horse-trainer' }),
  thief: Object.freeze({ pay: 3, plan: 'thief' }),
});
/** What the town's own trades earn a day (livingWorld/census.js JOBS). Whoever is not here has a middling trade. */
const TRADE_PAY = /** @type {Record<string, number>} */ (Object.freeze({ beggar: 0, homemaker: 2, labourer: 3, farmer: 3, helper: 3, server: 3, fisher: 4, hunter: 4, crafter: 4, clerk: 5, scholar: 5, priest: 5, smith: 6, sailor: 5, guildsman: 6, innkeeper: 7, keeper: 7, merchant: 7, courtier: 9, noble: 12 }));
/** The work that is near enough a trade's own to be known already. */
const KNOWS = /** @type {Record<string, string>} */ (Object.freeze({ farmer: 'farmer', hunter: 'hunter', smith: 'smith', crafter: 'smith', labourer: 'builder', merchant: 'trader', keeper: 'trader', innkeeper: 'trader', priest: 'healer', mercenary: 'soldier', retainer: 'soldier', homemaker: 'healer', fisher: 'fisher', sailor: 'fisher', courier: 'messenger', helper: 'messenger', guard: 'guard', carter: 'trainer', beggar: 'thief' }));
export const WORKERS_MOST = 60;

// ---- strengths and weaknesses: what each is good for; a weakness is the same turned about
export const GIFTS = Object.freeze({
  strong: Object.freeze(['woodcutter', 'miner', 'smith', 'builder', 'soldier', 'guard', 'ringer']), nimble: Object.freeze(['hunter', 'farmer', 'soldier', 'smith', 'thief', 'messenger']),
  clever: Object.freeze(['trader', 'healer', 'smith', 'builder']), patient: Object.freeze(['farmer', 'healer', 'miner', 'hunter', 'fisher', 'trainer', 'ringer']),
  brave: Object.freeze(['soldier', 'hunter', 'miner', 'guard', 'trainer']), sharp: Object.freeze(['hunter', 'trader', 'soldier', 'woodcutter', 'guard', 'thief', 'fisher']),
  hardy: Object.freeze(['miner', 'woodcutter', 'farmer', 'builder', 'messenger', 'fisher']), charming: Object.freeze(['trader', 'healer', 'messenger']) });
export const GIFT_IDS = /** @type {(keyof typeof GIFTS)[]} */ (Object.keys(GIFTS));
export const GIFT_EDGE = 0.3;
/** `work` a share more or less done, `cost` more spent a day, `mood`, `stays` never leaves the work given. */
export const TRAITS = Object.freeze({
  early: Object.freeze({ work: 0.08 }), owl: Object.freeze({ work: -0.05 }), drinker: Object.freeze({ work: -0.1, cost: 1.5, mood: 8 }), pious: Object.freeze({ mood: 5 }),
  merry: Object.freeze({ mood: 15 }), loner: Object.freeze({ mood: -5, work: 0.05 }), worker: Object.freeze({ work: 0.2 }), lazy: Object.freeze({ work: -0.2 }),
  thrifty: Object.freeze({ cost: -1 }), greedy: Object.freeze({ mood: -10, work: 0.1 }), loyal: Object.freeze({ mood: 10, stays: 1 }), restless: Object.freeze({ mood: -12 }) });
const OPPOSED = Object.freeze([['early', 'owl'], ['worker', 'lazy'], ['merry', 'loner'], ['loyal', 'restless'], ['thrifty', 'greedy']]);
const ALL_TRAIT_KEYS = Object.freeze(Object.keys(TRAITS));
const STREET_TRAIT_SET = new Set(['early', 'owl', 'drinker', 'pious', 'merry', 'loner']);
const EXTRA_TRAIT_KEYS = Object.freeze(ALL_TRAIT_KEYS.filter((x) => !STREET_TRAIT_SET.has(x)));
const against = (/** @type {string} */ a, /** @type {string} */ b) => a === b || OPPOSED.some((x) => x.includes(a) && x.includes(b));

/** @typedef {{ id: string, seed: number, name: string, job?: string, temper?: number, social?: number, pious?: number, drink?: number, coin?: number }} Soul - one of a town's people: a resident of the living town, or one worked out of the town's number */
/** Who somebody is, the same always. @param {Soul} w @returns {{ strength: string, weakness: string, traits: string[], skill: number, gift: string }} */
export function natureOf(w) {
  const s = w.seed >>> 0, a = mix(s, 0x57) % GIFT_IDS.length, b = (a + 1 + (mix(s, 0x58) % (GIFT_IDS.length - 1))) % GIFT_IDS.length;
  const traits = /** @type {string[]} */ ([]), add = (/** @type {string} */ x) => { if (traits.length < 2 && !traits.some((y) => against(x, y))) traits.push(x); };
  // what the street already shows of them comes first
  if ((w.drink ?? 0) > 0.8) add('drinker');
  if ((w.pious ?? 0) > 0.8) add('pious');
  if (w.temper === 0) add('early');
  if (w.temper === 2) add('owl');
  if (w.social != null && w.social > 0.85) add('merry');
  if (w.social != null && w.social < 0.1) add('loner');
  const all = w.social == null ? ALL_TRAIT_KEYS : EXTRA_TRAIT_KEYS;
  for (let i = 0; traits.length < 2 && i < 40; i++) add(all[mix(s, 0x60 + i) % all.length]);
  const r = mix(s, 0x59) % 100;
  return { strength: GIFT_IDS[a], weakness: GIFT_IDS[b], traits, skill: r < 45 ? 1 : r < 78 ? 2 : r < 95 ? 3 : 4, gift: WORKER_JOBS[mix(s, 0x5a) % BORN_FOR] };
}
const sumOf = (/** @type {string[]} */ traits, /** @type {string} */ what) => traits.reduce((n, x) => n + (/** @type {any} */ (TRAITS)[x]?.[what] ?? 0), 0);
/** 1..5: born skill, one more at the work they have a gift for or already do, and one for each twenty days at it. */
export function skillAt(/** @type {Soul} */ w, /** @type {string} */ job, days = 0) {
  const n = natureOf(w);
  return clamp(n.skill + (n.gift === job || KNOWS[w.job ?? ''] === job ? 1 : 0) + Math.floor(Math.max(0, days) / 20), 1, 5);
}
/** How much of a plain hand's work they do: about 0.6 to 2. */
export function ableAt(/** @type {Soul} */ w, /** @type {string} */ job, days = 0) {
  const n = natureOf(w), g = /** @type {Record<string, readonly string[]>} */ (GIFTS);
  const by = 1 + (g[n.strength].includes(job) ? GIFT_EDGE : 0) - (g[n.weakness].includes(job) ? GIFT_EDGE : 0) + sumOf(n.traits, 'work');
  return Math.max(0.3, (0.7 + 0.15 * skillAt(w, job, days)) * by);
}
/** What of a good one worker brings in a day. */
export function bringsOf(/** @type {string} */ job, /** @type {number} */ able, /** @type {number} */ level, /** @type {number} */ seed) {
  const x = /** @type {any} */ (WORK)[job];
  if (!x?.good) return 0;
  return x.day ? x.day * able : V.dayOf(x.good, 1, level, seed, []) * x.times * able;
}

// ---- their money: nobody eats for nothing, and only work pays
export const LIVING = 2;            // a day's bread
export const PURSE_MOST = 400;
/** One in eight of those who hire out by the day has found nobody to hire them. */
export const workless = (/** @type {Soul} */ w, /** @type {any} */ x) => !x?.j && (w.job === 'beggar' || (['labourer', 'homemaker'].includes(w.job ?? '') && mix(w.seed >>> 0, 0x5b) % 8 === 0));
/** What somebody earns a day, and keeps of it once they have eaten. */
export function payOf(/** @type {Soul} */ w, /** @type {any} */ x, /** @type {number} */ day) {
  const n = natureOf(w), pay = x?.j ? /** @type {any} */ (WORK)[x.j].pay * ableAt(w, x.j, day - x.d) : workless(w, x) ? 0 : (TRADE_PAY[w.job ?? ''] ?? 4) * (0.85 + 0.1 * n.skill);
  return { pay, keeps: pay - Math.max(0.5, LIVING + sumOf(n.traits, 'cost')) };
}
/** The gold in their purse. Those nobody gave work to spend theirs as the month goes round. */
export function purseOf(/** @type {Soul} */ w, /** @type {any} */ x, /** @type {number} */ day) {
  if (Number.isFinite(w.coin)) return clamp(Math.floor(/** @type {number} */ (w.coin)), 0, PURSE_MOST);   // THE TOWN'S COIN (npcAutonomy/npcPurse.js): what they truly have
  const { keeps } = payOf(w, x, day), own = mix(w.seed >>> 0, 0x5c);
  if (x) return clamp(Math.round((Number(x.g) || 0) + keeps * Math.max(0, day - x.d)), 0, PURSE_MOST);
  return keeps <= 0 ? own % 4 : clamp(Math.round((own % 30) + keeps * (((day + own) % 28) + 1)), 0, PURSE_MOST);
}
/** 0..100, how they like their life: work that suits them, gold in the purse, and their nature. */
export function moodOf(/** @type {Soul} */ w, /** @type {any} */ x, /** @type {number} */ day) {
  const n = natureOf(w), g = /** @type {Record<string, readonly string[]>} */ (GIFTS), purse = purseOf(w, x, day);
  const suits = x?.j ? (n.gift === x.j ? 15 : 0) + (g[n.strength].includes(x.j) ? 10 : 0) - (g[n.weakness].includes(x.j) ? 22 : 0) : 0;
  return clamp(Math.round(52 + suits + (workless(w, x) ? -25 : 0) + (purse > 60 ? 12 : purse < 5 ? -14 : 0) + sumOf(n.traits, 'mood')), 0, 100);
}
export const LEAVES_AT = 30;        // as unhappy as this, somebody may walk away from the work given them
export const leaves = (/** @type {Soul} */ w, /** @type {any} */ x, /** @type {number} */ day) => !!x?.j && x.j !== 'soldier' && day - x.d >= 5 && !sumOf(natureOf(w).traits, 'stays') && moodOf(w, x, day) < LEAVES_AT && mix(mix(w.seed >>> 0, day), 0x5d) % 100 < 12;

// ---- errands: one thing, a day or two, then back to their work
export const ERRANDS = Object.freeze({
  wood: Object.freeze({ as: 'woodcutter', days: 1 }), food: Object.freeze({ as: 'hunter', days: 1 }), ore: Object.freeze({ as: 'miner', days: 2 }),
  build: Object.freeze({ as: 'builder', days: 1 }), market: Object.freeze({ as: 'trader', days: 1 }), drill: Object.freeze({ as: 'soldier', days: 1 }),
  praise: Object.freeze({ as: 'trader', days: 1 }), heal: Object.freeze({ as: 'healer', days: 2 }) });
export const ERRAND_IDS = /** @type {(keyof typeof ERRANDS)[]} */ (Object.keys(ERRANDS));
export const ERRANDS_MOST = 8;      // out at once
/** What an errand done brings: { wood, fruit, ore, days, gold, drill, rep, folk }. */
export function errandGives(/** @type {string} */ id, /** @type {number} */ able) {
  const n = (/** @type {number} */ x) => Math.max(1, Math.round(x * able));
  return id === 'wood' ? { wood: n(4) } : id === 'food' ? { fruit: n(4) } : id === 'ore' ? { ore: n(3) } : id === 'build' ? { days: 1 } : id === 'market' ? { gold: n(12) }
    : id === 'drill' ? { drill: Math.round(3 * able * 10) / 10 } : id === 'praise' ? { rep: Math.min(3, n(1.5)) } : id === 'heal' ? { folk: n(1) } : {};
}

// ---- their hours, where no living town keeps them
/** [hour, what] through a day: the same words the living town's own plans use. */
export function hoursOf(/** @type {Soul} */ w, /** @type {any} */ x) {
  const n = natureOf(w), up = n.traits.includes('early') ? 5 : n.traits.includes('owl') ? 8 : 6, plan = x?.j ? /** @type {any} */ (WORK)[x.j].plan : w.job;
  const out = ['farmer', 'hunter'].includes(plan), at = workless(w, x) ? 'social' : out ? 'fields' : plan === 'town-soldier' ? 'post' : plan === 'merchant' || plan === 'trader' ? 'stall' : plan === 'fisher' ? 'dock' : plan === 'thief' ? 'market' : plan === 'horse-trainer' ? 'fields' : 'work';
  return /** @type {[number, string][]} */ ([[0, 'home'], [up + 1, at], [12, out ? at : 'market'], [13, at], [18, n.traits.includes('drinker') ? 'tavern' : n.traits.includes('pious') ? 'temple' : n.traits.includes('loner') ? 'home' : 'social'], [n.traits.includes('owl') ? 24 : 21, 'home']]).filter(([h]) => h < 24);
}
/** What is written of the workers, read back from a save or a friend. */
export function cleanWorkers(/** @type {any} */ wk) {
  if (!wk || typeof wk !== 'object' || Array.isArray(wk)) return null;
  const out = /** @type {Record<string, any>} */ ({}), whole = (/** @type {any} */ v) => Number.isInteger(v);
  for (const [id, x] of Object.entries(wk).slice(0, WORKERS_MOST)) {
    if (!/^[\w.~:-]{1,40}$/.test(id) || id === '__proto__' || !x || typeof x !== 'object' || !Number.isFinite(x.s) || !whole(x.d)) continue;
    const j = WORKER_JOBS.includes(x.j) ? x.j : null;
    const t = Object.hasOwn(ERRANDS, x.t) && whole(x.td) ? x.t : null;
    if (!j && !t) continue;
    const p = j === 'soldier' && isPatrolPlace(x.p) && x.p !== 'all' ? x.p : null;
    const lv = j === 'soldier' && whole(x.lv) ? clamp(x.lv, 1, SOLDIER_LEVEL_MAX) : 1;
    const xp = j === 'soldier' && whole(x.xp) && x.xp > 0 ? clamp(x.xp, 0, 1e6) : 0;
    const kl = j === 'soldier' && whole(x.kl) && x.kl > 0 ? clamp(x.kl, 0, 1e6) : 0;
    const ms = j === 'soldier' && whole(x.ms) && x.ms > 0 ? clamp(x.ms, 0, 1e6) : 0;
    const rk = j === 'soldier' && whole(x.rk) && x.rk > 0 ? clamp(x.rk, 0, MAX_ENLISTED_TIER) : 0;
    const eq = j === 'soldier' ? cleanSoldierGear(x.eq) : null;
    out[id] = {
      j,
      d: x.d,
      g: clamp(Number(x.g) || 0, 0, PURSE_MOST),
      n: String(x.n ?? '?').slice(0, 40),
      s: x.s >>> 0,
      ...(typeof x.o === 'string' ? { o: x.o.slice(0, 16) } : {}),
      ...(Array.isArray(x.v) && x.v.length === 4 && x.v.every(Number.isFinite) ? { v: x.v } : {}),
      ...(t ? { t, td: x.td } : {}),
      ...(p ? { p } : {}),
      ...(lv > 1 ? { lv } : {}),
      ...(xp > 0 ? { xp } : {}),
      ...(kl > 0 ? { kl } : {}),
      ...(ms > 0 ? { ms } : {}),
      ...(rk > 0 ? { rk } : {}),
      ...(eq ? { eq } : {}),
    };
  }
  return Object.keys(out).length ? out : null;
}
