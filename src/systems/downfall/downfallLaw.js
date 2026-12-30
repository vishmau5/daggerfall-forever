// @ts-check
// BEATEN, NOT DEAD (Daggerfall Ultimate), THE LAW: what becomes of a player struck down offline or in a private co-op world, by who did it. People rob
// or take prisoners; a beast leaves you for dead. Pure, and the record kept with the character; scenes/downfallHost.js plays it. It stands on the
// port's own offline respawn (systems/deathRespawn.js): with that off, death is death.
import { registerModSaveData } from '../modSaveData.js';
import { MOBILE_TYPES } from '../../characters/mobile/mobileTypes.js';

export const DOWNFALL_PREF = 'downfall';
export const TRIES_MOST = 3, WOUND_DAYS = 3, THIEF_DAYS = 40, REST_DAYS = 2;
const M = /** @type {Record<string, number>} */ (MOBILE_TYPES);
const ORCS = new Set([M.Orc, M.OrcSergeant, M.OrcShaman, M.OrcWarlord]);
/** 'person' | 'orc' | 'watch' | 'beast' (anything that takes nothing and keeps nobody). */
export const sortOf = (/** @type {number|null|undefined} */ type) => (type == null ? 'none' : type === M.Knight_CityWatch ? 'watch' : ORCS.has(type) ? 'orc' : type >= 128 && type < 256 ? 'person' : 'beast');

/**
 * What becomes of the fallen: 'taken', 'robbed', 'wounded', 'thrown' (a prisoner struck down: put out on the road), or null, the ordinary waking.
 * @param {{ sort: string, dice: number, captive?: boolean, thief?: boolean, days?: number, foe?: boolean }} o `dice` 0-99, `days` since the last capture, `foe` one with a grudge alone
 */
export function fateOf(o) {
  if (o.captive) return 'thrown';
  if (o.foe) return 'wounded';
  if (o.sort === 'none' || o.sort === 'watch') return null;
  if (o.sort === 'beast') return o.dice < 75 ? 'wounded' : null;
  if (o.dice < 45 && (o.days ?? 99) >= 4) return 'taken';
  if (o.dice < 85 && !o.thief) return 'robbed';
  return 'wounded';
}
export const ransomOf = (/** @type {number} */ level, fiefs = 0) => 150 + level * 70 + fiefs * 250;
export const guardsOf = (/** @type {number} */ level) => (level < 5 ? 2 : level < 14 ? 3 : 4);
const clamp = (/** @type {number} */ n, /** @type {number} */ lo, /** @type {number} */ hi) => Math.max(lo, Math.min(hi, Math.round(n)));
/** In 100: slipping away in the dark, and talking them round. */
export const slipChance = (/** @type {number} */ stealth, tries = 0) => clamp(25 + stealth * 0.6 - tries * 8, 10, 85);
export const talkChance = (/** @type {number} */ speech, tries = 0) => clamp(8 + speech * 0.5 - tries * 6, 5, 65);
/** What thieves take of a purse, and how many things out of a pack. */
export const theirShare = (/** @type {number} */ gold) => Math.floor(Math.max(0, gold) * 0.6);
export const thingsTaken = (/** @type {number} */ dice) => 1 + (dice % 3);
/** The best of a pack, by `worth`. @template T @param {T[]} items @param {number} n @param {(i: T) => number} worth @returns {T[]} */
export const bestOf = (items, n, worth) => [...items].sort((a, b) => worth(b) - worth(a)).slice(0, n);

const isObj = (/** @type {any} */ v) => !!v && typeof v === 'object' && !Array.isArray(v), int = (/** @type {any} */ v, d = 0) => (Number.isInteger(v) ? v : d);
const items = (/** @type {any} */ v) => (Array.isArray(v) ? v.filter((x) => isObj(x) && Number.isInteger(x.templateIndex)) : []);
/** cap: held by whom. stash: what they took of a prisoner. thief: who has the rest. wound: the day it heals. last: the day of the last capture. */
export const fresh = () => ({ v: 1, cap: /** @type {any} */ (null), stash: /** @type {any[]} */ ([]), gold: 0, thief: /** @type {any} */ (null), wound: /** @type {any} */ (null), last: -99 });
export function clean(/** @type {any} */ r) {
  const s = fresh();
  if (!isObj(r)) return s;
  if (isObj(r.cap) && typeof r.cap.by === 'string') s.cap = { by: r.cap.by.slice(0, 60), sort: r.cap.sort === 'orc' ? 'orc' : 'person', px: int(r.cap.px), py: int(r.cap.py), d: int(r.cap.d), n: clamp(int(r.cap.n, 2), 1, 5), tries: clamp(int(r.cap.tries), 0, 9), ransom: Math.max(0, int(r.cap.ransom)), ...(typeof r.cap.e === 'string' ? { e: r.cap.e.slice(0, 40) } : {}), ...(Array.isArray(r.cap.n3) && r.cap.n3.length === 3 && r.cap.n3.every(Number.isFinite) ? { n3: r.cap.n3.map(Number), yaw: r.cap.yaw === 90 ? 90 : 0, cage: !!r.cap.cage } : {}) };
  s.stash = items(r.stash); s.gold = Math.max(0, int(r.gold)); s.last = int(r.last, -99);
  if (isObj(r.thief) && typeof r.thief.n === 'string') s.thief = { n: r.thief.n.slice(0, 60), t: int(r.thief.t, M.Thief), items: items(r.thief.items), gold: Math.max(0, int(r.thief.gold)), k: typeof r.thief.k === 'string' ? r.thief.k.slice(0, 12) : null, d: int(r.thief.d), at: int(r.thief.at), ...(typeof r.thief.e === 'string' ? { e: r.thief.e.slice(0, 40) } : {}) };
  if (isObj(r.wound) && Number.isInteger(r.wound.u)) s.wound = { u: r.wound.u };
  return s;
}
let S = fresh(), loads = 0;
export const record = () => S;
/** How many times the record was put in place: a host keeps nothing over a load. */
export const recordLoads = () => loads;
export const setRecord = (/** @type {any} */ r) => { S = clean(r); loads++; _pending = null; };
registerModSaveData('dff-downfall', { newSaveData: () => fresh(), getSaveData: () => ({ ...S }), restoreSaveData: setRecord, newGame: () => setRecord(null) });

// ---- the fate of a death that stands, from the blow to the waking; the death screen reads it for its words
let _pending = /** @type {any} */ (null);
export const pendingFate = () => _pending;
export const setPendingFate = (/** @type {any} */ f) => { _pending = f; };
