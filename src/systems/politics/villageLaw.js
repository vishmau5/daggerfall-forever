// @ts-check
// TOWN POLITICS, THE VILLAGE'S LAW (Daggerfall Ultimate): the tax a lord sets, what the villagers cut, pick and dig, the horsemen, and
// the people themselves - every villager and every soldier somebody, with a name and one thing they are good at. Pure: a person is a
// seed, worked out of the town and their number, so a thousand of them cost nothing to keep.
import { cleanState } from './annalsLaw.js';
import { mix } from '../cityEvents/cityEventLaw.js';
import { cleanGrowth } from './growthLaw.js';
import { cleanWorkers } from './workerLaw.js';
import { cleanLore, cleanEngines } from './siegeLaw.js';
import { cleanPatrolPosts, cleanSquads } from './patrolLaw.js';

const clamp = (/** @type {number} */ n, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, n));

// ---- tax, in percent
export const TAX_MOST = 60, TAX_STEP = 5;
export const taxRate = (/** @type {any} */ w) => (Number.isFinite(w?.tx) ? clamp(w.tx, 0, TAX_MOST) : [10, 20, 35][w?.tax ?? 1] ?? 20);
/** Gold a day of one villager. Past 40 of 100 much of it is hidden from the collector. */
export const taxGold = (/** @type {number} */ rate) => 0.0175 * (rate <= 40 ? rate : 40 + (rate - 40) * 0.5);
/** What a counter asks, against Daggerfall's price; and what the people think of it in a day. */
export const taxPrice = (/** @type {number} */ rate) => 1 + (rate - 20) * (rate < 20 ? 0.005 : 0.0067);
export const taxName = (/** @type {number} */ rate) => (rate < 20 ? (20 - rate) * 0.04 : (20 - rate) * 0.055);

// ---- work
export const GOODS = Object.freeze(['wood', 'fruit', 'ore']);
/** By good: a day's work of one villager, what the store fetches, the building that helps. */
export const GOOD = Object.freeze({
  wood: Object.freeze({ day: 0.25, gold: 3, works: 'lumber', skill: 'woodsman' }),
  fruit: Object.freeze({ day: 0.35, gold: 2, works: 'orchard', skill: 'grower' }),
  ore: Object.freeze({ day: 0.12, gold: 6, works: 'mine', skill: 'miner' }),
});
/** How rich a town's own land is in a good: 0.5 poor to 1.5 rich, the same always. */
export const richness = (/** @type {number} */ seed, /** @type {string} */ good) => 0.5 + (mix(seed, 0x90 + GOODS.indexOf(good)) % 101) / 100;
/** What the store keeps of a good: more with its building, and more in a bigger place. */
export const storeMost = (/** @type {number} */ level, folk = 0) => Math.round(([150, 400, 900, 2000][level] ?? 150) * Math.max(1, folk / 250));
export const WORKER_TAX = 0.5;   // who works for the lord pays half
export function cleanJobs(/** @type {any} */ j) { const out = /** @type {Record<string, number>} */ ({}); for (const g of GOODS) { const n = Math.floor(Number(j?.[g]) || 0); if (n > 0) out[g] = n; } return out; }
/** The villagers at each work, no more of them than there are: the last asked for goes short. */
export function jobsNow(/** @type {any} */ j, /** @type {number} */ folk) { let left = Math.floor(folk * 0.8); const out = /** @type {Record<string, number>} */ ({ wood: 0, fruit: 0, ore: 0 }); for (const g of GOODS) { const n = Math.min(left, Math.max(0, Math.floor(Number(j?.[g]) || 0))); out[g] = n; left -= n; } return out; }
export const jobsMost = (/** @type {number} */ folk) => Math.floor(folk * 0.8);
/** What `n` workers bring in a day. `skills` the ability of those best at it, the best first; `lead` of 1 what their foreman adds. */
export function dayOf(/** @type {string} */ good, /** @type {number} */ n, /** @type {number} */ level, /** @type {number} */ seed, /** @type {number[]} */ skills, lead = 0) {
  if (n <= 0) return 0;
  const apt = skills.slice(0, n).reduce((s, x) => s + x, 0) * 0.12 / n;
  return n * /** @type {any} */ (GOOD)[good].day * (0.6 + level * 0.3) * richness(seed, good) * (1 + apt + lead);
}
/** What of a price is paid in wood and ore from the store: { wood, ore, gold }. */
export function payIn(/** @type {number} */ gold, /** @type {any} */ st) {
  const wood = Math.min(Math.floor(st?.wood ?? 0), Math.floor((gold * 0.4) / 5)), ore = Math.min(Math.floor(st?.ore ?? 0), Math.floor((gold * 0.3) / 10));
  return { wood, ore, gold: Math.max(0, gold - wood * 5 - ore * 10) };
}

// ---- horsemen: a share of the garrison, 0..1
export const HORSE_GOLD = 40, HORSE_FRUIT = 3, HORSE_ORE = 1;
export const horseMost = (/** @type {number} */ level) => [0, 0.2, 0.35, 0.5][level] ?? 0;
/** What `share` of a force on horseback is worth, of 100: much on open ground attacking, less behind walls, least against foot in ranks. */
export const horseEdge = (/** @type {number} */ share, /** @type {boolean} */ attacking, /** @type {number} */ foot) => share * (attacking ? 60 : 30) * (1 - clamp(foot, 0, 100) * 0.005);

// ---- people
/** What a villager may be good at, and a soldier. */
export const TALENTS = Object.freeze(['woodsman', 'grower', 'miner', 'trader', 'healer', 'smith', 'builder', 'groom', 'hunter', 'singer']);
export const ARTS = Object.freeze(['shield', 'marksman', 'berserker', 'medic', 'scout', 'master', 'drummer', 'rider', 'duelist', 'veteran']);
/** @typedef {{ i: number, seed: number, art: string, skill: number }} Person */
/** The `i`th person a town has ever had, villager or soldier. `up` the skill the lord has had them taught, by seed. @returns {Person} */
export function person(/** @type {number} */ seed, /** @type {'folk'|'men'} */ of, /** @type {number} */ i, /** @type {any} */ up = null) {
  const s = mix(mix(seed, of === 'men' ? 0x3e7 : 0xf01), i), all = of === 'men' ? ARTS : TALENTS, r = mix(s, 2) % 100;
  return { i, seed: s, art: all[mix(s, 1) % all.length], skill: Math.min(5, (r < 40 ? 1 : r < 70 ? 2 : r < 88 ? 3 : r < 97 ? 4 : 5) + (Number(up?.[s]) || 0)) };
}
export function people(/** @type {number} */ seed, /** @type {'folk'|'men'} */ of, /** @type {number} */ from, /** @type {number} */ n, /** @type {any} */ up = null) { const out = /** @type {Person[]} */ ([]); for (let i = 0; i < n; i++) out.push(person(seed, of, from + i, up)); return out; }
/** By ability: how much of it a crowd has, a head: sum of skill over number. And the sorted skills of each. */
export function tally(/** @type {Person[]} */ all) {
  const by = /** @type {Record<string, number[]>} */ ({});
  for (const p of all) (by[p.art] ??= []).push(p.skill);
  for (const a of Object.values(by)) a.sort((x, y) => y - x);
  const n = Math.max(1, all.length);
  return { by, of: (/** @type {string} */ art) => (by[art] ?? []).reduce((s, x) => s + x, 0) / n, count: (/** @type {string} */ art) => by[art]?.length ?? 0 };
}
/** What the soldiers' own arts add to a fight, of 100, and the share of the fallen the medics save. */
export const artsEdge = (/** @type {ReturnType<typeof tally>} */ t, /** @type {boolean} */ attacking) =>
  (t.of('drummer') + t.of('duelist') + t.of('veteran')) * 6 + t.of(attacking ? 'berserker' : 'shield') * 10 + t.of(attacking ? 'shield' : 'berserker') * 4 + t.of('marksman') * 7 + t.of('scout') * (attacking ? 3 : 8) + t.of('rider') * (attacking ? 7 : 3);
export const saved = (/** @type {ReturnType<typeof tally>} */ t) => Math.min(0.35, t.of('medic') * 0.8);
export const CAPTAIN_EDGE = 2;   // of 100, by skill; twice in their own art
/** What one does in the street, as a fighter: `hit` and `life` beside a plain soldier, `mend` of a mate's life a second. */
export const ART_DOES = Object.freeze({ shield: { life: 0.12 }, marksman: { hit: 0.08 }, berserker: { hit: 0.1, life: -0.04 }, medic: { mend: 0.004 }, scout: { hit: 0.03 }, master: { hit: 0.05, life: 0.05 }, drummer: { all: 0.02 }, rider: { hit: 0.05 }, duelist: { hit: 0.09 }, veteran: { hit: 0.04, life: 0.08 } });
export const LEARN_GOLD = 60, LEARNT_MOST = 24;
/** What a save may hold of all this for one town; whatever is not right is dropped, so an old or a mended save opens. */
export function cleanTown(/** @type {any} */ r) {
  const obj = (/** @type {any} */ v) => !!v && typeof v === 'object' && !Array.isArray(v), num = (/** @type {any} */ v, a = 0, b = 1e6) => clamp(Number(v) || 0, a, b);
  const who = (/** @type {any} */ x) => obj(x) && Number.isFinite(x.s) && typeof x.a === 'string' ? { s: x.s, a: x.a, k: Math.round(num(x.k, 1, 5)) } : null;
  if (r.j != null) { r.j = cleanJobs(r.j); if (!Object.keys(r.j).length) delete r.j; }
  if (r.st != null) { if (obj(r.st)) r.st = Object.fromEntries(GOODS.map((g) => [g, num(r.st[g])])); else delete r.st; }
  if (r.hr != null) { r.hr = num(r.hr, 0, 0.5); if (!r.hr) delete r.hr; }
  if (r.d != null && !Number.isInteger(r.d)) delete r.d;
  if (r.ws != null) { r.ws = cleanState(r.ws); if (!r.ws) delete r.ws; }
  if (r.el != null) { r.el = num(r.el, 0, 0.2); if (!r.el) delete r.el; }
  if (r.ls != null && typeof r.ls !== 'string') delete r.ls;
  for (const f of ['sf', 'vf']) if (r[f] != null) { r[f] = Math.floor(num(r[f])); if (!r[f]) delete r[f]; }
  if (r.cp != null) { r.cp = who(r.cp); if (!r.cp) delete r.cp; }
  if (r.fm != null) { const fm = Object.fromEntries(GOODS.map((g) => [g, who(r.fm?.[g])]).filter((x) => x[1])); if (Object.keys(fm).length) r.fm = fm; else delete r.fm; }
  if (r.up != null) { const up = obj(r.up) ? Object.fromEntries(Object.entries(r.up).filter(([k, n]) => /^\d+$/.test(k) && Number(n) > 0).slice(0, LEARNT_MOST).map(([k, n]) => [k, Math.round(num(n, 1, 4))])) : {}; if (Object.keys(up).length) r.up = up; else delete r.up; }
  if (r.wk != null) { const wk = cleanWorkers(r.wk); if (wk) r.wk = wk; else delete r.wk; }
  if (r.pp != null) { const pp = cleanPatrolPosts(r.pp); if (pp) r.pp = pp; else delete r.pp; }
  if (r.sq != null) { const sq = cleanSquads(r.sq, r.wk ?? null, r.pp ?? null); if (sq) r.sq = sq; else delete r.sq; }
  if (r.tr != null) { const tr = cleanEngines(r.tr); if (tr) r.tr = tr; else delete r.tr; }
  if (r.sl != null) { const sl = cleanLore(r.sl); if (sl) r.sl = sl; else delete r.sl; }
  return cleanGrowth(r);
}
