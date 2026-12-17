// @ts-check
// KIT111 SOLID PROPS (the user: "Make object like tree rock etc behave like obstacle, can climb, impermeable, block
// magic and arrow and better collision"). A tree's trunk, a rock, a stump, a barrel, a statue already stand a BODY - an
// upright cylinder at its foot (world/propBodies.js) - that kept the player's feet out of it and nothing more. Under the
// Enhanced setting "Solid trees and rocks" (bfSolidProps, on by default) the body is a real obstacle:
//   - STOOD ON: a body's top is ground - land on a rock, walk across a crate, stand on a stump (a fall onto one is
//     billed as a fall onto the ground is, by the motor's own landing);
//   - CLIMBED: a body at least CLIMB_MIN_H tall is a wall to the classic climb (bfClimbProps): push into a tree or a
//     boulder and climb it, with the Climbing skill's own checks and speed, then stand on its top;
//   - KEPT OUT while climbing too (the old clamp let go of the feet on every climb);
//   - IMPERMEABLE to foes: every body, not only nature's, keeps a foe out (characters/foeSpacing.js);
//   - ARROWS AND SPELLS stop on a body - a low rock under the cover's height too - and on the trees' cover (trunk and
//     crown) whether or not the Enhanced AI switch is on.
// Off, everything is as it was (player/bodyClamp.js's law, verbatim below).
import { getPref } from '../../systems/uiPrefs.js';

/** The least height a body must stand to be climbed (m) - a lower one is jumped onto. */
export const CLIMB_MIN_H = 1.0;
/** How far below a body's top the feet may have stood the step before and still be put on it (m) - the sink of one
 *  step of a walk's snap or a climb's last rise. */
export const STAND_BAND = 0.08;
/** How far round a body the hands reach for it on a climb (m, past the capsule's radius). */
export const CLIMB_REACH = 0.2;
/** The longest ray the bodies are asked along (m) - a missile's step is a few metres; past this, cover alone. */
const BODY_RAY_MAX = 64;

const pref = (k) => {
  try {
    return getPref(k) !== false;
  } catch {
    return true;
  }
};
export const solidOn = () => pref('bfSolidProps');
export const climbOn = () => solidOn() && pref('bfClimbProps');

/**
 * After the motor's step: the feet out of every body they stand in, and - KIT111 - on top of every body they came
 * down on. `radius` the capsule's (motor.js CAPSULE_RADIUS).
 * @param {any} m the PlayerMotor @param {number} radius
 */
export function keepOffBodies(m, radius) {
  const cover = m.collider?.cover;
  if (!cover?.near || m.freezeMotor > 0 || m._wall || m._pkMove || m.travelling?.()) return;
  const solid = solidOn();
  if (m.climb?.isClimbing && !solid) return; // the old law: a climb is never held
  const prev = m._prevPos;
  const canStand = solid && !m.swimming && !m.levitating && !m.riding && !(m.velY > 0.01);
  let stood = -Infinity;
  cover.near(m.pos, radius, (it, cx, cy, cz) => {
    const feet = m.pos[1],
      head = feet + m.height,
      bTop = cy + it.h;
    const R = it.r + radius,
      dx = m.pos[0] - cx,
      dz = m.pos[2] - cz,
      d = Math.hypot(dx, dz);
    if (d >= R) return;
    // KIT111: came down on its top (or stood on it last step) - ground
    if (canStand && prev[1] >= bTop - STAND_BAND && feet <= bTop + 0.05 && d < R - 0.02) {
      if (bTop > stood) stood = bTop;
      return;
    }
    if (cy >= head || bTop <= feet) return; // under the feet or over the head: a jump clears a rock
    const pd = Math.hypot(prev[0] - cx, prev[2] - cz);
    const to = pd >= R ? R : Math.max(d, pd); // from outside to its edge; from inside no deeper than it stood
    if (d >= to) return;
    const nx = d > 1e-6 ? dx / d : pd > 1e-6 ? (prev[0] - cx) / pd : 1,
      nz = d > 1e-6 ? dz / d : pd > 1e-6 ? (prev[2] - cz) / pd : 0;
    const push = to - d;
    m.collider.move(m.pos, nx * push, 0, nz * push, m.height, m.grounded && !m.jumping && !m.swimming && !m.levitating);
    const into = m._airVelX * nx + m._airVelZ * nz;
    if (into < 0) {
      m._airVelX -= into * nx;
      m._airVelZ -= into * nz;
    }
  });
  if (stood > -Infinity) {
    // the motor's next step finds it grounded: a live fall lands (and is billed) there, a jump may leave it
    m.pos[1] = stood;
    m.velY = 0;
    m.grounded = true;
    m.groundKey = null;
  }
}

/**
 * KIT111: THE CLIMB'S HANDS ON A BODY - the unit direction (x, 0, z) to the body the player faces and touches, or null.
 * Asked by the motor's wall probe when no mesh wall is in reach. A body must reach above the feet and start below the
 * chest; once climbing, the facing is no longer asked (the climb turns to its body).
 * @param {any} m the PlayerMotor @param {number[]} dir the facing (unit, flat) @param {number} radius
 */
export function bodyClimbProbe(m, dir, radius) {
  if (!climbOn()) return null;
  const cover = m.collider?.cover;
  if (!cover?.near) return null;
  const feet = m.pos[1],
    climbing = !!m.climb?.isClimbing;
  let best = null,
    bestGap = Infinity;
  cover.near(m.pos, radius + CLIMB_REACH, (it, cx, cy, cz) => {
    const bTop = cy + it.h;
    if (it.h < CLIMB_MIN_H || bTop <= feet + 0.02 || cy > feet + m.height * 0.8) return;
    const dx = cx - m.pos[0],
      dz = cz - m.pos[2],
      l = Math.hypot(dx, dz);
    if (l < 1e-4) return;
    const ux = dx / l,
      uz = dz / l;
    if (!climbing && ux * dir[0] + uz * dir[2] < 0.5) return; // not one beside or behind
    const gap = l - it.r;
    if (gap < bestGap) {
      bestGap = gap;
      best = [ux, 0, uz];
    }
  });
  return best;
}

/** The first distance along the unit ray from `o` at which it meets the upright cylinder (foot cx, cy, cz; r, h), within
 *  `max`; Infinity for none, and for a ray that starts inside it. */
export function rayBody(o, d, cx, cy, cz, r, h, max) {
  const ox = o[0] - cx,
    oz = o[2] - cz,
    oy = o[1],
    top = cy + h,
    rr = r * r;
  if (ox * ox + oz * oz <= rr && oy >= cy && oy <= top) return Infinity;
  let best = Infinity;
  const a = d[0] * d[0] + d[2] * d[2];
  if (a > 1e-12) {
    const b = ox * d[0] + oz * d[2],
      c = ox * ox + oz * oz - rr,
      disc = b * b - a * c;
    if (disc >= 0) {
      const t = (-b - Math.sqrt(disc)) / a;
      if (t >= 0 && t <= max) {
        const y = oy + d[1] * t;
        if (y >= cy && y <= top) best = t;
      }
    }
  }
  if (Math.abs(d[1]) > 1e-12) {
    const capY = oy > top ? top : oy < cy ? cy : NaN;
    if (capY === capY) {
      const t = (capY - oy) / d[1];
      if (t >= 0 && t <= max && t < best) {
        const x = ox + d[0] * t,
          z = oz + d[2] * t;
        if (x * x + z * z <= rr) best = t;
      }
    }
  }
  return best;
}

/** The nearest body along the unit ray `d` from `o` within `maxDist` (the cover index's bodies); Infinity for none. */
export function bodyRayDistance(cover, o, d, maxDist) {
  if (!cover?.near || !(maxDist > 0) || maxDist > BODY_RAY_MAX) return Infinity;
  const half = maxDist / 2;
  const mid = [o[0] + d[0] * half, 0, o[2] + d[2] * half];
  const reach = half * Math.hypot(d[0], d[2]) + 0.01;
  let best = Infinity;
  cover.near(mid, reach, (it, cx, cy, cz) => {
    const s = rayBody(o, d, cx, cy, cz, it.r, it.h, Math.min(maxDist, best));
    if (s < best) best = s;
  });
  return best;
}

/**
 * A MISSILE'S COVER (ai/cover.js coverDistance's place in the flights): the trees' cover whether or not the Enhanced AI
 * switch is on, and the bodies - each under "Solid trees and rocks"; off, coverDistance's own answer.
 */
export function solidCoverDistance(collider, origin, dir, maxDist, sight = false, holds = null) {
  const cover = collider?.cover;
  if (!cover) return Infinity;
  const on = solidOn();
  let best = cover.on() || on ? cover.hit(origin, dir, maxDist, sight, holds) : Infinity;
  if (on) {
    const b = bodyRayDistance(cover, origin, dir, Math.min(maxDist, best));
    if (b < best) best = b;
  }
  return best;
}
