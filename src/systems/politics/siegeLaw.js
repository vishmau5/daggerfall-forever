// @ts-check
// TOWN POLITICS, THE DEFENCES' LAW (Daggerfall Ultimate): the engines and traps a lord sets about a town. The player's own are placed by
// hand and written down - rec.tr [{ e, n: [x, y, z] natives, yaw, i }]; a town with a lord of its own has what its size affords,
// worked out and not written. Pure. scenes/siegeHost.js stands them and looses them, townHall.js sells them.
import { mix } from '../cityEvents/cityEventLaw.js';
import * as L from './townLaw.js';

/** `reach` m, `every` s between shots, `harm` a foe and `me` the player loses, `splash` m round where it lands, `speed` m/s, `volley` shafts,
 *  `near` m a trap is sprung at, `hold` s it holds. */
export const ENGINES = Object.freeze({
  ballista: Object.freeze({ gold: 400, wood: 12, ore: 4, reach: 45, every: 4, harm: 45, me: 18, splash: 0, speed: 42, volley: 1 }),
  launcher: Object.freeze({ gold: 300, wood: 10, ore: 2, reach: 30, every: 5, harm: 12, me: 5, splash: 0, speed: 34, volley: 5 }),
  catapult: Object.freeze({ gold: 700, wood: 20, ore: 6, reach: 60, least: 12, every: 8, harm: 40, me: 20, splash: 4, speed: 22, volley: 1 }),
  spikes: Object.freeze({ gold: 80, wood: 4, ore: 1, near: 1.4, every: 6, harm: 25, me: 10, splash: 1.4, hold: 1.5 }),
  fire: Object.freeze({ gold: 150, wood: 6, ore: 0, near: 1.8, every: 12, harm: 35, me: 14, splash: 3 }),
});
export const ENGINE_IDS = /** @type {(keyof typeof ENGINES)[]} */ (Object.keys(ENGINES));
export const isTrap = (/** @type {string} */ e) => /** @type {any} */ (ENGINES)[e]?.near != null;
/** What a city, a town and a village may set. */
export const enginesMost = (/** @type {L.Place|null} */ p) => [16, 12, 8][p?.type ?? 2] ?? 8;
export const APART_M = 2.5;
/** What a town with its own lord sets about it: more behind a bigger garrison, never the same for two towns. @returns {(keyof typeof ENGINES)[]} */
export function lordsEngines(/** @type {L.Place} */ p, /** @type {number} */ men) {
  if (p.wild || !(men > 0)) return [];
  const s = L.seedOf(p), base = [4, 3, 1][p.type] ?? 1, n = base + (men >= 20 ? 1 : 0) + (men >= 60 ? 1 : 0);
  return Array.from({ length: n }, (_, i) => { const r = mix(s, 0x91 + i) % 100; return p.type === 2 ? (r < 45 ? 'launcher' : r < 80 ? 'spikes' : 'ballista') : i === 0 ? 'ballista' : r < 30 ? 'launcher' : r < 50 ? 'ballista' : r < 65 ? 'catapult' : r < 85 ? 'spikes' : 'fire'; });
}
/** Half the gold comes back for one taken down. */
export const backFor = (/** @type {string} */ e) => Math.floor((/** @type {any} */ (ENGINES)[e]?.gold ?? 0) / 2);
// ---- THE FORT: walls, gates and towers the lord raises where they like, of what they like
/** `wide`, `tall`, `deep` m; `hp` by material; a tower shoots as an engine does. */
export const FORTS = Object.freeze({
  wall: Object.freeze({ gold: 40, wood: 5, ore: 0, wide: 4, tall: 3.2, deep: 0.6, hp: 1 }),
  gate: Object.freeze({ gold: 90, wood: 8, ore: 1, wide: 4, tall: 3.6, deep: 0.6, hp: 0.8 }),
  tower: Object.freeze({ gold: 220, wood: 12, ore: 2, wide: 3, tall: 5.6, deep: 3, hp: 1.6, reach: 42, every: 3.5, harm: 14, me: 5, splash: 0, speed: 38, volley: 1 }),
});
export const FORT_IDS = /** @type {(keyof typeof FORTS)[]} */ (Object.keys(FORTS));
export const isFort = (/** @type {string} */ e) => Object.hasOwn(FORTS, e);
/** What a thing is made of: its strength, its price beside timber, the seconds two sappers need to dig through 4 metres of it, whether it burns. */
export const MATS = Object.freeze([
  Object.freeze({ id: 'timber', hp: 260, cost: 1, ore: 0, dig: 14, burns: true }), Object.freeze({ id: 'clay', hp: 380, cost: 1.4, ore: 0, dig: 12, burns: false }),
  Object.freeze({ id: 'stone', hp: 700, cost: 2.4, ore: 2, dig: 30, burns: false }), Object.freeze({ id: 'iron', hp: 1150, cost: 4, ore: 6, dig: 48, burns: false })]);
export const matOf = (/** @type {any} */ x) => MATS[Number.isInteger(x?.m) && MATS[x.m] ? x.m : 0];
export const fortsMost = (/** @type {L.Place|null} */ p) => [72, 52, 36][p?.type ?? 2] ?? 36;
export const fortHp = (/** @type {any} */ x) => Math.round(matOf(x).hp * (/** @type {any} */ (FORTS)[x.e]?.hp ?? 1));
export const ENGINE_HP = 160;
export const fortCost = (/** @type {string} */ e, /** @type {number} */ m) => { const f = /** @type {any} */ (FORTS)[e], x = MATS[m] ?? MATS[0]; return { gold: Math.round(f.gold * x.cost), wood: Math.round(f.wood * (x.burns ? 1 : 0.4)), ore: Math.round(f.ore + x.ore) }; };
/** What a repair of `h` (0..100 of harm) asks, beside the whole price. */
export const mendCost = (/** @type {any} */ x) => Math.max(1, Math.round(fortCost(x.e, x.m ?? 0).gold * 0.6 * Math.min(100, x.h ?? 0) / 100));
/** Whole works laid out at a touch, each [what, right m, ahead m, quarter turns] of the player. */
export const LAYOUTS = Object.freeze(/** @type {Record<string, [keyof typeof FORTS, number, number, number][]>} */ ({
  row: [-2, -1, 0, 1, 2].map((i) => ['wall', i * 4, 4, 0]),
  gatehouse: [['tower', -4.2, 4, 0], ['gate', 0, 4, 0], ['tower', 4.2, 4, 0]],
  fort: [...[-1, 0, 1].flatMap((i) => /** @type {any[]} */ ([[i ? 'wall' : 'gate', i * 4, 8, 0], ['wall', i * 4, -8, 0], ['wall', 8, i * 4, 1], ['wall', -8, i * 4, 1]])), .../** @type {any[]} */ ([['tower', -7.6, 7.6, 0], ['tower', 7.6, 7.6, 0], ['wall', -6.5, -8, 0], ['wall', 6.5, -8, 0]])],
}));
/** What is written of them, read back from a save or a friend. */
export function cleanEngines(/** @type {any} */ tr) {
  if (!Array.isArray(tr)) return null;
  const seen = new Set(); let engines = 0, forts = 0;
  const out = tr.slice(0, 100).filter((x) => x && typeof x.e === 'string' && (Object.hasOwn(ENGINES, x.e) || isFort(x.e)) && Array.isArray(x.n) && x.n.length === 3 && x.n.every(Number.isFinite) && Number.isInteger(x.i) && !seen.has(x.i) && !!seen.add(x.i) && (isFort(x.e) ? ++forts <= 72 : ++engines <= 16))
    .map((x) => ({ e: x.e, n: [...x.n], yaw: Number.isFinite(x.yaw) ? x.yaw : 0, i: x.i, ...(isFort(x.e) ? { m: MATS[x.m] ? x.m : 0 } : {}), ...(x.h > 0 ? { h: Math.min(100, Math.round(x.h)) } : {}) }));
  return out.length ? out : null;
}

// ---- THE RULES OF A SIEGE, the player's to set
/** `wits` 0 they come straight on, 1 they plan, 2 they plan, remember and change their minds; the rest what they may bring, and what the town does. */
export const RULES = Object.freeze({ wits: 2, ram: 1, dig: 1, ladder: 1, fire: 1, learn: 1, mend: 1, shut: 0, dark: 1 });
export const RULE_IDS = /** @type {(keyof typeof RULES)[]} */ (Object.keys(RULES));
export function cleanRules(/** @type {any} */ r) { const out = /** @type {any} */ ({ ...RULES }); for (const k of RULE_IDS) if (Number.isInteger(r?.[k])) out[k] = Math.max(0, Math.min(k === 'wits' ? 2 : 1, r[k])); return out; }
/** What a town's enemies know of it: the traps they have met, by their number, and how each way in went: { t: [i], w: { way: [tried, got in] } }. */
export function cleanLore(/** @type {any} */ v) {
  const t = [...new Set((Array.isArray(v?.t) ? v.t : []).filter(Number.isInteger))].slice(-24), w = /** @type {Record<string, number[]>} */ ({});
  for (const k of WAYS) { const x = v?.w?.[k]; if (Array.isArray(x) && x.every(Number.isFinite) && x[0] > 0) w[k] = [Math.min(99, Math.floor(x[0])), Math.max(0, Math.min(99, Math.floor(x[1] ?? 0)))]; }
  return t.length || Object.keys(w).length ? { t, w } : null;
}
export const WAYS = Object.freeze(['open', 'ram', 'dig', 'ladder', 'burn', 'storm']);

/** Seconds a shot takes, and how high a stone goes over the straight line at share `u` of its way. */
export const flightOf = (/** @type {string} */ e, /** @type {number} */ far) => Math.max(0.15, far / (/** @type {any} */ (ENGINES)[e]?.speed ?? 30));
export const riseOf = (/** @type {string} */ e, /** @type {number} */ far, /** @type {number} */ u) => (e === 'catapult' ? far * 0.25 : far * 0.02) * 4 * u * (1 - u);
