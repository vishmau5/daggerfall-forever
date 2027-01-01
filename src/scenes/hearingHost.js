// @ts-check
// HEARD STEPS, IN THE WORLD (Daggerfall Ultimate): hands the bodies near the player to systems/heard.js a few times a second, plays each
// footfall where it fell (so it is heard from its own side), and tells the bar beside fatigue (ui/hud/hudHeard.js).
import { createHeard, TICK_S } from '../systems/heard.js';
import { setHeard } from '../ui/hud/hudHeard.js';
import { pickFootstepSet } from '../systems/footsteps.js';

/** `o`: { on(), feet(), eye(), yaw(), ear(), bodies(), collider(), place(), audio }. @param {any} o */
export function createHearingHost(o) {
  const heard = createHeard();
  let left = 0, foot = 0, place = '';
  return {
    frame(/** @type {number} */ dt) {
      const feet = o.on() ? o.feet() : null;
      if (!feet) { setHeard(null); heard.clear(); return; }
      const me = { feet, yaw: o.yaw(), ear: o.ear() }, ctx = o.place();
      if (ctx.key !== place) { place = ctx.key; heard.clear(); }
      if (dt > 0 && (left -= dt) <= 0) {
        const span = TICK_S - left; left = TICK_S;
        const eye = o.eye(), col = o.collider();
        const walled = (/** @type {number[]} */ p) => { const d = [p[0] - eye[0], p[1] + 1 - eye[1], p[2] - eye[2]], n = Math.hypot(d[0], d[1], d[2]); if (n < 1) return false; try { const h = col?.raycastHit?.(eye, [d[0] / n, d[1] / n, d[2] / n], n - 0.6); return Number.isFinite(h?.dist); } catch { return false; } };
        for (const s of heard.tick(o.bodies(), me, Math.min(span, 0.6), walled)) {
          const clip = pickFootstepSet(ctx)?.[foot ^= 1];
          if (clip > 0) o.audio?.play3d?.(clip, [s.pos[0], s.pos[1] + 0.1, s.pos[2]], Math.min(0.75, 0.25 + 0.5 * s.strength) * (s.speed > 3.6 ? 1.15 : 0.85), { refDistance: 2.5, maxDistance: 34, pitch: (s.big > 1.1 ? 0.78 : 1) * (0.94 + Math.random() * 0.12) });
        }
      }
      setHeard(heard.marks(me, Math.max(0, TICK_S - left)));
    },
  };
}
