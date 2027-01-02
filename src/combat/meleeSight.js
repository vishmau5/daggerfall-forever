// @ts-check
// Bunnyfall 0.2.245-0.247 (Killbow/bunnyfall src/combat/meleeSight.js):
// Measures melee reach to the enemy capsule's surface rather than its centre, so tall, wide, or short
// enemies are hittable whenever the player visually reaches them. Also wires DFU's
// `MeleeAttacks/MeleeAttackDetection` setting (0 = Classic centre check, >0 = Quality 5-point check).
import { getInt } from '../systems/settings/settings.js';
import { isTouchCombatActive, TOUCH_MELEE_LUNGE_M } from './touchCombat.js';

export const FOE_RADIUS = 0.45;

/** True when DFU's MeleeAttackDetection setting enables Quality multi-point detection (>0). */
export const meleeQuality = () => getInt('MeleeAttacks', 'MeleeAttackDetection', 0, 2) > 0;

/**
 * Distance along the ray from `eye` toward `centre` to the surface of a vertical enemy capsule
 * centred at `centre` with total `height` and horizontal `radius`.
 * Works with plain arrays and Float32Array coordinates.
 * @param {ArrayLike<number>} eye
 * @param {ArrayLike<number>} centre
 * @param {number} [height]
 * @param {number} [radius]
 * @returns {number}
 */
export function capsuleRayDistance(eye, centre, height = 1.8, radius = FOE_RADIUS) {
  if (!eye || !centre || eye.length < 3 || centre.length < 3) return Infinity;
  const ex = eye[0], ey = eye[1], ez = eye[2];
  const cx = centre[0], cy = centre[1], cz = centre[2];
  if (!Number.isFinite(ex) || !Number.isFinite(ey) || !Number.isFinite(ez)) return Infinity;
  if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(cz)) return Infinity;
  const dx = cx - ex, dy = cy - ey, dz = cz - ez;
  const centerDist = Math.hypot(dx, dy, dz);
  if (!(centerDist > 1e-6)) return 0;

  const r = Number.isFinite(radius) && radius > 0 ? radius : FOE_RADIUS;
  const h = Number.isFinite(height) && height > 0 ? height : 1.8;
  const halfCyl = Math.max(0, h * 0.5 - r);

  // Closest point on the capsule's vertical axis segment to `eye` gives an accurate, fast
  // surface distance even when looking steeply up/down at short or tall creatures.
  const segY = Math.max(cy - halfCyl, Math.min(cy + halfCyl, ey));
  const toSeg = Math.hypot(cx - ex, segY - ey, cz - ez);
  const surf = Math.max(0, toSeg - r);

  // Also intersect the ray eye -> centre against the capsule cylinder/endcaps and take the nearer hit.
  const ux = dx / centerDist, uy = dy / centerDist, uz = dz / centerDist;
  const horiz = Math.hypot(ux, uz);
  let raySurf = Math.max(0, centerDist - r);
  if (horiz > 1e-6) {
    const enterXZ = Math.max(0, (Math.hypot(dx, dz) - r) / horiz);
    const hitY = ey + uy * enterXZ;
    if (hitY >= cy - halfCyl && hitY <= cy + halfCyl) {
      raySurf = Math.min(raySurf, enterXZ);
    }
  }
  return Math.min(surf, raySurf);
}

/**
 * Evaluate melee sight `{ dist, inView, losClear }` from `eye` to a foe capsule centred at `centre`.
 * @param {ArrayLike<number>} eye
 * @param {ArrayLike<number>} centre
 * @param {{
 *   height?: number,
 *   radius?: number,
 *   inView?: ((p: number[]) => boolean) | null,
 *   raycast?: ((origin: number[], dir: number[], maxDist: number) => number) | null,
 *   quality?: boolean,
 * }} [opts]
 * @returns {{ dist: number, inView: boolean, losClear: boolean }}
 */
export function meleeSight(eye, centre, { height = 1.8, radius = FOE_RADIUS, inView = null, raycast = null, quality = meleeQuality() } = {}) {
  const touchAssist = isTouchCombatActive();
  const h = Number.isFinite(height) && height > 0 ? height : 1.8;
  const r = (Number.isFinite(radius) && radius > 0 ? radius : FOE_RADIUS) + (touchAssist ? 0.14 : 0);
  const rawDist = capsuleRayDistance(eye, centre, h, r);
  const dist = touchAssist ? Math.max(0, rawDist - TOUCH_MELEE_LUNGE_M * 0.5) : rawDist;
  const eyeArr = [eye[0], eye[1], eye[2]];

  const pointClear = (p) => {
    const px = p[0] - eye[0], py = p[1] - eye[1], pz = p[2] - eye[2];
    const d = Math.hypot(px, py, pz);
    if (!(d > 1e-6)) return true;
    if (!raycast) return true;
    const hit = raycast(eyeArr, [px / d, py / d, pz / d], d);
    return !Number.isFinite(hit) || hit >= d - 1e-3;
  };

  const c = [centre[0], centre[1], centre[2]];
  let seen = inView ? !!inView(c) : false;
  let clear = pointClear(c);
  if (seen && clear) return { dist, inView: true, losClear: true };
  if (!quality && !touchAssist) return { dist, inView: seen, losClear: clear };

  // Quality mode (MeleeAttackDetection > 0): test 4 additional body points (head, lower body, left/right flanks)
  const dx = c[0] - eye[0], dz = c[2] - eye[2];
  const xz = Math.hypot(dx, dz) || 1;
  const rx = (-dz / xz) * r * 0.75;
  const rz = (dx / xz) * r * 0.75;
  const half = Math.max(0.2, h * 0.35);
  const probes = [
    [c[0], c[1] + half, c[2]],
    [c[0], c[1] - half, c[2]],
    [c[0] + rx, c[1], c[2] + rz],
    [c[0] - rx, c[1], c[2] - rz],
  ];
  for (const p of probes) {
    const v = inView ? !!inView(p) : false;
    const l = pointClear(p);
    if (v && l) return { dist, inView: true, losClear: true };
    if (v) seen = true;
    if (l) clear = true;
  }
  return { dist, inView: seen, losClear: clear };
}
