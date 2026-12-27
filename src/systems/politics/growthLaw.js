// @ts-check
// TOWN POLITICS, WHAT A SETTLEMENT KNOWS AND WHO STANDS IN IT (Daggerfall Ultimate): the tech tree every village, town and city has, and
// the four factions inside it. Pure: townGrowth.js plays it. On a settlement's record:
//   tc { tech: 1 } what it knows, where it is not what its place and the day would have taught it     tq { id, day } what it studies
//   fa { faction: -50..50 } how far each has moved from its nature     nr the day until which its recruiting is spoiled
import { mix } from '../cityEvents/cityEventLaw.js';
import * as L from './townLaw.js';

// ---- the tech tree: three branches of four, each step resting on the one before
export const BRANCHES = Object.freeze({ war: Object.freeze(['drillbook', 'steel', 'walls', 'siege']), trade: Object.freeze(['fields', 'roads', 'charter', 'guildhall']), rule: Object.freeze(['couriers', 'healers', 'watch', 'academy']) });
export const TECHS = Object.freeze(Object.values(BRANCHES).flat());
/** `edge` soldiers', `hold` behind walls, `take` attacking, of 100; `tax`, `trade`, `goods` shares more; `guard` against plots; `grow` of settlers; `study` of days saved; `heal` of the fallen; `glad` the people's, a day. */
export const TECH_DOES = Object.freeze({
  drillbook: { edge: 4 }, steel: { edge: 6 }, walls: { hold: 12 }, siege: { take: 12 },
  fields: { goods: 0.2 }, roads: { trade: 0.25 }, charter: { tax: 0.12 }, guildhall: { tax: 0.1, goods: 0.2 },
  couriers: { study: 0.15 }, healers: { grow: 1, heal: 0.1 }, watch: { guard: 15 }, academy: { study: 0.2, glad: 0.15 } });
const DAYS = Object.freeze([4, 8, 14, 22]), GOLD = Object.freeze([150, 400, 900, 2000]);
export const branchOf = (/** @type {string} */ id) => /** @type {'war'|'trade'|'rule'} */ (Object.keys(BRANCHES).find((b) => /** @type {any} */ (BRANCHES)[b].includes(id)));
const step = (/** @type {string} */ id) => BRANCHES[branchOf(id)].indexOf(/** @type {never} */ (id));
/** What a settlement nobody meddled with has learnt by a day: a city more than a village, and all of them a little more each season. */
export function techBorn(/** @type {L.Place} */ p, /** @type {number} */ day) {
  const out = /** @type {Record<string, number>} */ ({}), seed = mix(L.seedOf(p), 0x7ec);
  if (p.wild) return out;
  const most = Math.min(TECHS.length, [4, 2, 0][p.type] + (seed % 3) + Math.floor(Math.max(0, day % 3600) / 360)), keys = /** @type {('war'|'trade'|'rule')[]} */ (Object.keys(BRANCHES));
  for (let i = 0, at = 0; i < most && at < 60; at++) { const b = BRANCHES[keys[mix(seed, at) % 3]], id = b.find((x) => !out[x]); if (id) { out[id] = 1; i++; } }
  return out;
}
export const techsOf = (/** @type {L.Place} */ p, /** @type {any} */ rec, /** @type {number} */ day) => rec?.tc ?? techBorn(p, day);
export const techDoes = (/** @type {Record<string, number>} */ have, /** @type {string} */ what) => TECHS.reduce((s, id) => s + (have[id] ? /** @type {any} */ (TECH_DOES)[id][what] ?? 0 : 0), 0);
/** 'known', 'open' or 'shut'. */
export const techState = (/** @type {Record<string, number>} */ have, /** @type {string} */ id) => { const i = step(id); return have[id] ? 'known' : i === 0 || have[BRANCHES[branchOf(id)][i - 1]] ? 'open' : 'shut'; };
export const techGold = (/** @type {string} */ id, /** @type {L.Place} */ p) => GOLD[step(id)] * ([3, 2, 1, 1][p.type] ?? 1);
export const techDays = (/** @type {string} */ id, /** @type {Record<string, number>} */ have) => Math.max(1, Math.round(DAYS[step(id)] * (1 - techDoes(have, 'study'))));

// ---- the factions
export const FACTIONS = Object.freeze(['nobles', 'merchants', 'temple', 'commons']);
/** Of 100, how much each counts in a place: cities have merchants, villages their commons. */
export function powersOf(/** @type {L.Place} */ p) {
  const base = [[25, 35, 20, 20], [20, 30, 20, 30], [15, 15, 25, 45], [10, 15, 20, 55]][p.type] ?? [15, 15, 25, 45], seed = mix(L.seedOf(p), 0xfac), raw = base.map((n, i) => n + (mix(seed, i) % 13));
  const all = raw.reduce((a, b) => a + b, 0), out = raw.map((n) => Math.round((n / all) * 100));
  return Object.fromEntries(FACTIONS.map((f, i) => [f, out[i]]));
}
/** What each makes of the laws, 0..100, before anything the lord did for or against them. */
export function likesOf(/** @type {{ tax: number, curfew: number, arms: number, levy: number, vote: number }} */ w, /** @type {number} */ rate) {
  const n = (/** @type {number} */ x) => L.clamp(Math.round(x), 0, 100);
  return /** @type {Record<string, number>} */ ({ nobles: n(56 - rate * 0.3 + (w.levy ? 8 : 0) - (w.vote ? 12 : 0) - (w.arms ? 8 : 0)), merchants: n(72 - rate * 0.9 - (w.curfew ? 12 : 0) + (w.arms ? 4 : 0)),
    temple: n(54 - rate * 0.2 + (w.curfew ? 6 : 0) + (w.arms ? 6 : 0) - (w.levy ? 8 : 0)), commons: n(62 - rate * 0.9 - (w.levy ? 15 : 0) - (w.curfew ? 6 : 0) + (w.vote ? 14 : 0)) });
}
export const moodOf = (/** @type {any} */ rec, /** @type {any} */ laws, /** @type {number} */ rate) => { const at = likesOf(laws, rate); return Object.fromEntries(FACTIONS.map((f) => [f, L.clamp(Math.round(at[f] + (Number(rec?.fa?.[f]) || 0)), 0, 100)])); };
export const GLAD = 65, ANGRY = 25, FACTION_REST = 5;
/** What the factions give, of what each would alone at full power: `edge` the nobles', `tax` the merchants', `rep` the temple's, `goods` the commons'. Those who are angry take it. */
export function factionsGive(/** @type {Record<string, number>} */ mood, /** @type {Record<string, number>} */ power) {
  const of = (/** @type {string} */ f, /** @type {number} */ n) => (mood[f] >= GLAD ? 1 : mood[f] <= ANGRY ? -1 : 0) * n * (0.5 + power[f] / 50);
  return { edge: of('nobles', 5), tax: of('merchants', 0.08), rep: of('temple', 0.2), goods: of('commons', 0.12) };
}
export const RECRUIT_DAYS = 30;

/** A record's own fields read back from a save or a friend, in place. */
export function cleanGrowth(/** @type {any} */ r) {
  const obj = (/** @type {any} */ v) => !!v && typeof v === 'object' && !Array.isArray(v);
  if (r.tc != null) { const have = /** @type {Record<string, number>} */ ({}); if (obj(r.tc)) for (const id of TECHS) if (r.tc[id]) have[id] = 1; if (obj(r.tc)) r.tc = have; else delete r.tc; }
  if (r.tq != null && !(obj(r.tq) && TECHS.includes(r.tq.id) && Number.isInteger(r.tq.day))) delete r.tq;
  if (r.fa != null) { const fa = obj(r.fa) ? Object.fromEntries(FACTIONS.map((f) => [f, L.clamp(Number(r.fa[f]) || 0, -50, 50)]).filter((x) => x[1])) : {}; if (Object.keys(fa).length) r.fa = fa; else delete r.fa; }
  if (r.nr != null && !Number.isInteger(r.nr)) delete r.nr;
  return r;
}
