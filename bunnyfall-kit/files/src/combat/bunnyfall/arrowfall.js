// Daggerfall Ultimate - ARROWFALL (after xmdroy3's Arrowfall for Daggerfall Unity, Nexus 1448: "every miss leaves" its
// arrow; the port's own code). The game already keeps a missed shaft where it struck (combat/arrowFlight.js STUCK-
// ARROWS: stuck in a wall, a door, the floor or a tree, and taken back with a press). Arrowfall's other two outcomes come
// here, for the player's own real arrows:
//   - RICOCHET: a shaft that meets a wall at a shallow angle (under 28 degrees) skips off it most of the time - and now
//     and then even a steeper one - losing most of its speed, then tumbles under its own weight and comes to rest lying
//     where it falls (still a shaft to pick up). A tumbling shaft hurts nothing.
//   - SHATTER: a shaft driven nearly straight into a wall sometimes breaks there - nothing to pick up.
// The surface's slope is found by touch: two more rays a few centimetres beside the shaft's own give the struck plane.
// Pref bfArrowfall (default on; Settings > Controls "Arrowfall: ricochet and shatter").
import { getPref } from '../../systems/uiPrefs.js';
import { ARROW_FLIGHT_SPEED } from '../../systems/spellcast.js';

export const AF = Object.freeze({
  shallowDeg: 28,        // a graze under this skips off...
  shallowChance: 0.85,   // ...this often
  steepChance: 0.12,     // and a steeper strike this often
  breakDeg: 60,          // a strike steeper than this...
  breakChance: 0.08,     // ...breaks this often
  keep: 0.32,            // the speed a skip keeps
  lift: 0.12,            // and the little hop it takes
  gravity: 9.8,          // m/s² on a tumbling shaft
  tumbleS: 5,            // the longest a shaft tumbles before it is set down where it is
});

export const arrowfallOn = () => getPref('bfArrowfall') !== false;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : null; };

/** The struck plane's normal (towards the shaft), from the shaft's own ray and two beside it - null where the wall is
 *  too small or ragged to tell. `c.raycast(origin, dir, max)` -> distance. */
export function surfaceNormal(c, pos, unit, stop) {
  if (!c?.raycast) return null;
  const p0 = [pos[0] + unit[0] * stop, pos[1] + unit[1] * stop, pos[2] + unit[2] * stop];
  const up = Math.abs(unit[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const a = norm(cross(unit, up)), b = a && norm(cross(unit, a));
  if (!a || !b) return null;
  const E = 0.06, max = stop + 1;
  const hit = (off) => {
    const o = [pos[0] + off[0] * E, pos[1] + off[1] * E, pos[2] + off[2] * E];
    let d;
    try { d = c.raycast(o, unit, max); } catch { return null; }
    return Number.isFinite(d) && d <= max ? [o[0] + unit[0] * d, o[1] + unit[1] * d, o[2] + unit[2] * d] : null;
  };
  const p1 = hit(a), p2 = hit(b);
  if (!p1 || !p2) return null;
  let n = norm(cross(sub(p1, p0), sub(p2, p0)));
  if (!n) return null;
  if (dot(n, unit) > 0) n = [-n[0], -n[1], -n[2]];
  return n;
}

/** A player's shaft met the world at `stop` along `unit`: 'bounce' (it skips on - its flight changed here), 'break'
 *  (gone), or null (it sticks, as it always has). */
export function afImpact(m, c, unit, stop, rolls = Math.random) {
  if (!arrowfallOn() || !m?.fromPlayer || m.visual || m.orb || m.summoned || m.arc) return null;
  if (m.tumble) return null;   // a tumbling shaft comes to rest where it lands
  const n = surfaceNormal(c, m.pos, unit, stop);
  if (!n) return null;
  const graze = Math.asin(Math.min(1, Math.abs(dot(unit, n)))) * 180 / Math.PI;   // 0 = along the wall, 90 = straight in
  if (graze >= AF.breakDeg && rolls() < AF.breakChance) return 'break';
  if (rolls() >= (graze < AF.shallowDeg ? AF.shallowChance : AF.steepChance)) return null;
  const sp = Math.hypot(m.dir[0], m.dir[1], m.dir[2]) || 1;
  const k = 2 * dot(unit, n);
  const r = [unit[0] - k * n[0], unit[1] - k * n[1], unit[2] - k * n[2]];
  const keep = AF.keep * sp;
  m.dir = [r[0] * keep, r[1] * keep + AF.lift, r[2] * keep];
  const back = Math.max(0, stop - 0.05);
  m.pos = [m.pos[0] + unit[0] * back + n[0] * 0.05, m.pos[1] + unit[1] * back + n[1] * 0.05, m.pos[2] + unit[2] * back + n[2] * 0.05];
  m.tumble = true;
  m.tumbleAge = 0;
  m.age = 0;
  return 'bounce';
}

/** Each frame of a tumbling shaft: it falls (its |dir| is its share of the flight speed). */
export function afTumble(m, dt) {
  if (!m?.tumble) return;
  const sp = ARROW_FLIGHT_SPEED * (m.speedScale ?? 1);
  m.dir[1] -= AF.gravity * dt / sp;
  m.tumbleAge = (m.tumbleAge ?? 0) + dt;
}

/** A tumbled shaft lies flat where it lands: its direction along the ground. */
export function afFlat(dir) {
  const l = Math.hypot(dir[0], dir[2]);
  return l > 1e-6 ? [dir[0] / l, -0.05, dir[2] / l] : [1, -0.05, 0];
}
