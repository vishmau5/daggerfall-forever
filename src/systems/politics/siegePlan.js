// @ts-check
// TOWN POLITICS, HOW AN ARMY PLANS A SIEGE (Daggerfall Ultimate): from every side it looks at what stands there - what shoots, what is known to be a trap,
// what wall is in the way and of what it is made - and takes the side and the way in that cost it least. Pure. siegePlay.js carries the plan out.
import { ENGINES, FORTS, WAYS, fortHp, isFort, isTrap, matOf } from './siegeLaw.js';
import { mix } from '../cityEvents/cityEventLaw.js';

export const SIDES = 24, CAMP_LEAST = 38, CAMP_MOST = 62;
export const RAM = Object.freeze({ hp: 420, speed: 1.5, every: 3.2, harm: 75, crew: 3, near: 5 });
export const LADDER_S = 5, HACK = 9, BURN_S = 16;
const far = (/** @type {number[]} */ a, /** @type {number[]} */ b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** How near a point comes to the way from `a` to `b`, and at what share of it. */
export function offWay(/** @type {number[]} */ p, /** @type {number[]} */ a, /** @type {number[]} */ b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2));
  return { d: Math.hypot(p[0] - a[0] - dx * u, p[1] - a[1] - dz * u), u };
}
/** The two ends of a wall. */
export function endsOf(/** @type {any} */ w) { const y = (w.yaw * Math.PI) / 180, h = /** @type {any} */ (FORTS)[w.e].wide / 2, c = Math.cos(y), s = Math.sin(y); return [[w.at[0] - c * h, w.at[1] + s * h], [w.at[0] + c * h, w.at[1] - s * h]]; }
/** Where on the way from `a` to `b` a wall stands across it: its share of the way, or null. */
export function crosses(/** @type {any} */ w, /** @type {number[]} */ a, /** @type {number[]} */ b) {
  const [p, q] = endsOf(w), r = [b[0] - a[0], b[1] - a[1]], s = [q[0] - p[0], q[1] - p[1]], k = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(k) < 1e-9) return null;
  const u = ((p[0] - a[0]) * s[1] - (p[1] - a[1]) * s[0]) / k, v = ((p[0] - a[0]) * r[1] - (p[1] - a[1]) * r[0]) / k;
  return u >= 0 && u <= 1 && v >= -0.12 && v <= 1.12 ? u : null;
}
/** Seconds a way through a thing takes, or Infinity where it cannot be. `soil` { dig, wet } the ground they dig in. */
export function secondsOf(/** @type {string} */ way, /** @type {any} */ w, /** @type {any} */ rules, /** @type {any} */ soil = null) {
  const m = matOf(w), hp = w.hp ?? fortHp(w);
  if (way === 'ram') return rules.ram ? hp / RAM.harm * RAM.every * (w.e === 'gate' ? 0.6 : w.e === 'tower' ? 2 : 1) : Infinity;
  if (way === 'dig') return rules.dig && w.e !== 'tower' && !soil?.wet ? m.dig * (soil?.dig ?? 1) : Infinity;   // where water stands under the grass a tunnel drowns
  if (way === 'ladder') return rules.ladder && w.e === 'wall' ? LADDER_S * 3 : Infinity;   // one at a time over the top
  if (way === 'burn') return rules.fire && m.burns ? BURN_S : Infinity;
  if (way === 'storm') return hp / HACK / 3;
  return 0;
}

/**
 * `posts` [{ i, e, m, at: [x, z], yaw, hp }] what stands; `heart` [x, z] what they are after; `rules`, `lore` siegeLaw.js's; `men` how many come; `night`; `soil`;
 * `not` ways and sides given up already [{ way, side }]; `ok(x, z)` whether a camp may stand there.
 * @returns {{ side: number, camp: number[], way: string, wall: any, at: number[], shy: number[], cost: number, why: string[], seen: number }}
 */
export function planSiege(/** @type {any} */ { posts, heart, rules, lore = null, men = 10, night = false, soil = null, seed = 1, not = [], ok = null }) {
  const walls = posts.filter((/** @type {any} */ p) => isFort(p.e) && p.hp !== 0), guns = posts.filter((/** @type {any} */ p) => (isFort(p.e) ? p.e === 'tower' && p.hp !== 0 : !isTrap(p.e))), traps = posts.filter((/** @type {any} */ p) => !isFort(p.e) && isTrap(p.e) && rules.learn && rules.wits > 0 && lore?.t?.includes(p.i));
  const wide = Math.max(0, ...walls.map((/** @type {any} */ w) => far(w.at, heart))), R = Math.max(CAMP_LEAST, Math.min(CAMP_MOST, wide + 28)), all = /** @type {any[]} */ ([]);
  for (let s = 0; s < SIDES; s++) {
    const a = (s / SIDES) * Math.PI * 2, camp = [heart[0] + Math.sin(a) * R, heart[1] + Math.cos(a) * R];
    if (ok && !ok(camp[0], camp[1])) continue;
    const met = walls.map((/** @type {any} */ w) => ({ w, u: crosses(w, camp, heart) })).filter((/** @type {any} */ x) => x.u != null).sort((/** @type {any} */ x, /** @type {any} */ y) => x.u - y.u), first = met[0]?.w ?? null, end = first ? first.at : heart;
    // what shoots at them on the way, and while they are at the wall
    const under = (/** @type {number[]} */ p) => guns.reduce((/** @type {number} */ n, /** @type {any} */ g) => { const x = /** @type {any} */ (isFort(g.e) ? FORTS : ENGINES)[g.e], d = far(g.at, p); return n + (d <= x.reach && d >= (x.least ?? 0) ? x.harm * x.volley / x.every * (night && rules.dark ? 0.7 : 1) : 0); }, 0);
    let walk = 0; const steps = 8, len = far(camp, end); for (let i = 1; i <= steps; i++) walk += under([camp[0] + (end[0] - camp[0]) * i / steps, camp[1] + (end[1] - camp[1]) * i / steps]) * len / steps / 3;
    const snare = traps.filter((/** @type {any} */ x) => offWay(x.at, camp, end).d < 2.6).length * 60, spot = under(end);
    for (const way of first ? ['ram', 'dig', 'ladder', 'burn', 'storm'] : ['open']) {
      if (not.some((/** @type {any} */ n) => n.side === s && n.way === way)) continue;
      if (men < 4 && way === 'ram') continue;
      const time = first ? secondsOf(way, first, rules, soil) * (met.length > 1 ? 1 + 0.6 * (met.length - 1) : 1) : 0; if (!Number.isFinite(time)) continue;
      const past = lore?.w?.[way], tried = rules.learn && past ? Math.min(0.5, past[0] * 0.12) * (past[1] / past[0] < 0.4 ? 1 : -0.6) : 0;   // what failed here before is not tried first
      all.push({ side: s, camp, way, wall: first, at: [...end], shy: traps.map((/** @type {any} */ x) => x.i), cost: (walk + snare + spot * time + time * 1.5) * (1 + tried) + (mix(seed, s * 7 + WAYS.indexOf(way)) % 100) / 100 * 8, seen: guns.length + walls.length + traps.length, danger: walk + spot * time });
    }
  }
  if (!all.length) return { side: 0, camp: [heart[0], heart[1] + R], way: walls.length ? 'storm' : 'open', wall: walls[0] ?? null, at: walls[0]?.at ? [...walls[0].at] : [...heart], shy: [], cost: 0, why: [], seen: 0 };
  if (!rules.wits) { const s = mix(seed, 3) % SIDES, l = all.filter((x) => x.side === s); return { ...(l.find((x) => x.way === 'open') ?? l.find((x) => x.way === 'storm') ?? l[0] ?? all[0]), shy: [], why: [] }; }
  const best = all.reduce((x, y) => (x.cost <= y.cost ? x : y)), worst = all.reduce((x, y) => (x.danger >= y.danger ? x : y));
  const why = []; if (worst.danger > best.danger * 1.6 + 5) why.push('guns'); if (best.way !== 'open' && !all.some((x) => x.way === 'open')) why.push('ring'); else if (best.way === 'open' && walls.length) why.push('gap'); if (best.shy.length) why.push('traps'); if (soil?.wet) why.push('wet');
  return { ...best, why };
}
/** The way round what is known to be a trap: a point beside it to walk by, or null where the way is clear. */
export function sidestep(/** @type {number[]} */ from, /** @type {number[]} */ to, /** @type {any[]} */ traps, keep = 3) {
  for (const x of traps) {
    const o = offWay(x.at, from, to); if (o.d >= keep || o.u <= 0.02 || far(from, x.at) > 14) continue;
    const dx = to[0] - from[0], dz = to[1] - from[1], l = Math.hypot(dx, dz) || 1, side = (x.at[0] - from[0]) * dz - (x.at[1] - from[1]) * dx > 0 ? -1 : 1;
    return [x.at[0] + dz / l * side * (keep + 0.8), x.at[1] - dx / l * side * (keep + 0.8)];
  }
  return null;
}
