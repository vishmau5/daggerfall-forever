// @ts-check
// THE LIVES BEFORE THE GAME (Daggerfall Ultimate): one region's figures lived through a year at a time, 50 to 200 years, among the wars, fevers and
// beasts its chronicle already tells of - some die of them, some come out of them with a name. Pure: the same whenever it is asked.
import { ADULT, ROLES, mix } from './figureLaw.js';

/** What of the chronicle a figure may be caught up in: the chance in 100 of being there, and of dying of it. */
const TOUCHES = Object.freeze(/** @type {Record<string, [number, number]>} */ ({
  razed: [50, 35], plague: [45, 30], want: [30, 12], pwar: [35, 20], beast: [25, 20], raid: [30, 15], raidback: [25, 15], rising: [30, 10],
  atake: [35, 25], araze: [45, 30], aplague: [45, 30], ahunger: [30, 12], abeast: [20, 15], awar: [25, 10],
}));
/** How many of a region are known by name at once. */
export const knownAtOnce = (/** @type {number} */ towns) => (towns > 40 ? 5 : towns > 10 ? 4 : 3);
/** Half of them live in the great towns, where news is made. */
export function homeOf(/** @type {{ k: string, type: number }[]} */ towns, /** @type {number} */ dice) {
  const great = towns.filter((x) => x.type === 0), from = great.length && dice % 2 ? great : towns;
  return from[mix(dice, 5) % from.length].k;
}

/**
 * @param {{ seed: number, region: number, from: number, to: number, towns: { k: string, type: number }[], events: { id: string, y: number, t: string, k?: string }[] }} o
 * @returns {any[]} every figure of those years, the dead among them, in the order they came up
 */
export function livesOf(o) {
  const base = mix(mix(o.seed, 0xf16), o.region + 1), out = /** @type {any[]} */ ([]);
  if (!o.towns.length || !(o.to > o.from)) return out;
  let dice = 0;
  const roll = (/** @type {number} */ n) => mix(base, ++dice) % n, most = knownAtOnce(o.towns.length), byYear = /** @type {Map<number, any[]>} */ (new Map());
  for (const e of o.events) if (TOUCHES[e.t] && e.y >= o.from && e.y < o.to) { const l = byYear.get(e.y); if (l) l.push(e); else byYear.set(e.y, [e]); }
  let live = /** @type {any[]} */ ([]);
  function add(/** @type {number} */ y, /** @type {any} */ of = null) {
    const f = { id: `${o.region}.${out.length}`, r: o.region, p: mix(base, 1e6 + out.length) & 0x7fffffff, role: of && roll(100) < 60 ? of.role : ROLES[roll(ROLES.length)], b: of ? Math.min(y - ADULT, Math.max(of.b + 18, y - 18 - roll(16))) : y - 18 - roll(20), y, home: of ? of.home : homeOf(o.towns, roll(1e6)), ev: /** @type {string[]} */ ([]), ...(of ? { par: of.id } : {}) };
    out.push(f); live.push(f);
    return f;
  }
  /** Their child takes up the name, where they lived long enough to have one. */
  function end(/** @type {any} */ f, /** @type {number} */ y, /** @type {string} */ how) {
    f.d = y; f.dc = how; live = live.filter((x) => x !== f);
    if (y - f.b >= 18 + ADULT && roll(100) < 70 && live.length < most) add(y, f);
  }
  for (let i = 0; i < most; i++) add(o.from);
  for (let y = o.from + 1; y < o.to; y++) {
    for (const f of [...live]) {
      if (f.d != null) continue;
      const age = y - f.b;
      if (roll(1000) < (age < 50 ? 8 : age < 65 ? 35 : age < 75 ? 110 : age < 88 ? 280 : 750)) { end(f, y, 'age'); continue; }
      for (const e of byYear.get(y) ?? []) {
        const [there, dies] = TOUCHES[e.t];
        if ((e.k && e.k !== f.home && roll(3)) || roll(100) >= there) continue;
        if (f.ev.length < 6) f.ev.push(e.id);
        if (roll(100) < dies) { end(f, y, e.id); break; }
      }
      if (f.d != null) continue;
      if (!f.sp && age >= 20 && age < 46 && roll(100) < 6) {
        const q = live.find((x) => x !== f && !x.sp && (x.p & 1) !== (f.p & 1) && x.par !== f.id && f.par !== x.id && (!f.par || x.par !== f.par) && y - x.b >= 20 && y - x.b < 50);
        if (q) { f.sp = q.id; q.sp = f.id; }
      }
      if ((f.role === 'outlaw' || f.role === 'knight') && roll(100) < 2) {
        const q = live.find((x) => x.d == null && x.role === (f.role === 'outlaw' ? 'knight' : 'outlaw'));
        if (q) { end(roll(2) ? f : q, y, 'duel'); }
      }
    }
    if (live.length < most && roll(100) < 35) add(y);
  }
  return out;
}
