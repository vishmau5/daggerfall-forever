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
/** What is written of them, read back from a save or a friend. */
export function cleanEngines(/** @type {any} */ tr) {
  if (!Array.isArray(tr)) return null;
  const seen = new Set(), out = tr.slice(0, 16).filter((x) => x && Object.hasOwn(ENGINES, x.e) && Array.isArray(x.n) && x.n.length === 3 && x.n.every(Number.isFinite) && Number.isInteger(x.i) && !seen.has(x.i) && !!seen.add(x.i))
    .map((x) => ({ e: x.e, n: [...x.n], yaw: Number.isFinite(x.yaw) ? x.yaw : 0, i: x.i }));
  return out.length ? out : null;
}
/** Seconds a shot takes, and how high a stone goes over the straight line at share `u` of its way. */
export const flightOf = (/** @type {string} */ e, /** @type {number} */ far) => Math.max(0.15, far / (/** @type {any} */ (ENGINES)[e]?.speed ?? 30));
export const riseOf = (/** @type {string} */ e, /** @type {number} */ far, /** @type {number} */ u) => (e === 'catapult' ? far * 0.25 : far * 0.02) * 4 * u * (1 - u);
