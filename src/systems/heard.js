// @ts-check
// HEARD STEPS (Daggerfall Ultimate): who can be heard moving near the player, and from which side. Each body near by is watched a few
// times a second; one that moves makes steps as long as its stride, and every step is a mark for the sound bar beside fatigue
// (ui/hud/hudHeard.js) and a footfall the host plays where it fell. Pure: the host (scenes/hearingHost.js) hands bodies in.

export const TICK_S = 0.2;
/** Nothing slower than this is movement (m/s): a body shifting its weight. */
export const STILL = 0.35;
export const HOLD_S = 0.9, MARKS_MAX = 6;
/** How far steps carry, by pace (m): a walk, a brisk walk, a run. */
export const reachOf = (/** @type {number} */ speed) => (speed < 1.8 ? 13 : speed < 3.6 ? 19 : 27);
const strideOf = (/** @type {number} */ speed) => (speed < 3.6 ? 1.5 : 2.3);
/** HOW LOUD THE PLAYER IS: how far their own steps carry (m), as another's do - less when crouched or going softly, and less for a good
 *  Stealth - and the same from 0 to 1 for the bar. */
export function ownNoise(/** @type {{ speed: number, low?: boolean, stealth?: number }} */ { speed, low = false, stealth = 0 }) {
  if (!(speed > STILL) || speed > 24) return { reach: 0, n: 0 };
  const reach = reachOf(speed) * (low ? 0.5 : 1) * (1 - 0.5 * Math.max(0, Math.min(100, stealth)) / 100);
  return { reach, n: Math.max(0.12, Math.min(1, reach / 27)) };
}
/** The side a point is on, from where the player looks: 0 ahead, a quarter turn to the right is plus. */
export function bearing(/** @type {ArrayLike<number>} */ me, /** @type {number} */ yaw, /** @type {ArrayLike<number>} */ at) { const a = Math.atan2(at[0] - me[0], at[2] - me[2]) - yaw; return Math.atan2(Math.sin(a), Math.cos(a)); }
/** Where a side stands along the bar, 0 to 1: ahead in the middle, left and right at the quarters, behind at either end. */
export const along = (/** @type {number} */ b) => 0.5 + b / (Math.PI * 2);

export function createHeard() {
  const was = new Map();   // body -> { x, y, z, left, mark }
  let clock = 0;
  return {
    /** `bodies` [{ key, pos, kind: 'foe'|'folk', big, fly }], `me` { feet, yaw, ear }, `walled(pos)` whether a wall stands between.
     *  Answers the steps that fell this tick: [{ pos, speed, strength, big }]. */
    tick(/** @type {any[]} */ bodies, /** @type {any} */ me, /** @type {number} */ dt, /** @type {(p: any) => boolean} */ walled = () => false) {
      const steps = [], seen = new Set();
      clock += dt;
      for (const b of bodies) {
        const d = Math.hypot(b.pos[0] - me.feet[0], b.pos[1] - me.feet[1], b.pos[2] - me.feet[2]);
        if (!(d < 48)) continue;
        seen.add(b.key);
        const w = was.get(b.key);
        if (!w) { was.set(b.key, { x: b.pos[0], y: b.pos[1], z: b.pos[2], left: 0.8, mark: null }); continue; }
        const went = Math.hypot(b.pos[0] - w.x, b.pos[2] - w.z), speed = went / dt;
        w.x = b.pos[0]; w.y = b.pos[1]; w.z = b.pos[2];
        if (speed < STILL || speed > 24) continue;   // standing, or set down elsewhere
        const size = b.big > 1 ? Math.min(1.5, b.big) : 1, far = reachOf(speed) * size * (me.ear ?? 1) * (b.fly ? 0.6 : 1);
        if (d >= far) continue;
        const strength = (1 - d / far) * (d > 3 && walled(b.pos) ? 0.55 : 1);
        if (strength < 0.06) continue;
        w.mark = { at: clock, strength, kind: b.kind, pos: w };
        w.left -= went;
        if (w.left <= 0) { w.left = Math.max(0.2, strideOf(speed) * size + w.left); if (!b.fly) steps.push({ pos: [b.pos[0], b.pos[1], b.pos[2]], speed, strength, big: size }); }
      }
      for (const k of was.keys()) if (!seen.has(k)) was.delete(k);
      return steps.sort((a, b) => b.strength - a.strength).slice(0, 3);
    },
    /** What is heard now, loudest first: [{ b, s, kind, d }], fading once it falls still. */
    marks(/** @type {any} */ me, dt = 0) {
      const out = [], now = clock + dt;
      for (const w of was.values()) { const m = w.mark; if (!m) continue; const age = now - m.at; if (age > HOLD_S) { w.mark = null; continue; } const at = [w.x, w.y, w.z]; out.push({ b: bearing(me.feet, me.yaw, at), s: m.strength * (age < 0.3 ? 1 : 1 - (age - 0.3) / (HOLD_S - 0.3)), kind: m.kind, d: Math.hypot(w.x - me.feet[0], w.z - me.feet[2]) }); }
      return out.sort((a, b) => b.s - a.s).slice(0, MARKS_MAX);
    },
    clear() { was.clear(); },
  };
}
