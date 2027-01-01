// @ts-check
// THE CREATION KIT, THE HAND (Daggerfall Ultimate): the render window's arithmetic - where a finger's ray meets a piece, how a piece
// snaps to the grid and to its neighbour's face, and how the view's camera stands. No page and no renderer, so it is tested alone.
import { trs, multiply } from '../../world/mat4.js';

/** A piece's matrix, as world/rdbLayout.js getModelMatrix turns it. */
export function matrixOf(/** @type {any} */ o) {
  const [x, y, z] = o.r ?? [0, 0, 0];
  return multiply(multiply(multiply(trs(o.at[0], o.at[1], o.at[2], 0, 0, 0), trs(0, 0, 0, 0, 0, z)), trs(0, 0, 0, x, 0, 0)), trs(0, 0, 0, 0, y, 0));
}
/** The ray against a box [min3, max3], or null. */
export function rayBox(/** @type {number[]} */ o, /** @type {number[]} */ d, /** @type {ArrayLike<number>} */ b) {
  let lo = 0, hi = Infinity;
  for (let i = 0; i < 3; i++) {
    const v = d[i] || 1e-9, a = (b[i] - o[i]) / v, c = (b[i + 3] - o[i]) / v;
    lo = Math.max(lo, Math.min(a, c)); hi = Math.min(hi, Math.max(a, c));
  }
  return hi >= lo ? lo : null;
}
/** The ray against a model's own triangles (its points `p`, its `idx`) under `m`: the nearest hit not above `cut`, or null. */
export function rayMesh(/** @type {number[]} */ o, /** @type {number[]} */ d, /** @type {any} */ p, /** @type {any} */ idx, /** @type {any} */ m, cut = Infinity) {
  let best = Infinity;
  const at = (/** @type {number} */ i) => { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]; };
  for (let k = 0; k + 2 < idx.length; k += 3) {
    const a = at(idx[k]), b = at(idx[k + 1]), c = at(idx[k + 2]);
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const h = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2];
    if (Math.abs(det) < 1e-9) continue;
    const s = [o[0] - a[0], o[1] - a[1], o[2] - a[2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det;
    if (u < 0 || u > 1) continue;
    const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det;
    if (v < 0 || u + v > 1) continue;
    const t = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det;
    if (t > 1e-4 && t < best && o[1] + d[1] * t <= cut) best = t;
  }
  return Number.isFinite(best) ? best : null;
}
export const snapTo = (/** @type {number} */ v, /** @type {number} */ g) => (g > 0 ? Math.round(v / g) * g : v);
/** How far to shift a box so a face of it meets a neighbour's: for each axis the smallest gap under `most`, else nought. Boxes that
 *  do not overlap on the other two axes are no neighbours. */
export function magnet(/** @type {ArrayLike<number>} */ b, /** @type {ArrayLike<number>[]} */ all, most = 0.7) {
  const out = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    let best = most;
    for (const q of all) {
      const j = (i + 1) % 3, k = (i + 2) % 3;
      if (b[j] > q[j + 3] + most || b[j + 3] < q[j] - most || b[k] > q[k + 3] + most || b[k + 3] < q[k] - most) continue;
      for (const [mine, theirs] of [[b[i], q[i + 3]], [b[i + 3], q[i]], [b[i], q[i]], [b[i + 3], q[i + 3]]]) { const gap = theirs - mine; if (Math.abs(gap) < best - 1e-6) { best = Math.abs(gap); out[i] = gap; } }
    }
  }
  return out;
}
/** Where the ray meets the level plane at height `y`, or null. */
export function rayFloor(/** @type {number[]} */ o, /** @type {number[]} */ d, /** @type {number} */ y) { if (Math.abs(d[1]) < 1e-4) return null; const t = (y - o[1]) / d[1]; return t > 0 && t < 2000 ? [o[0] + d[0] * t, y, o[2] + d[2] * t] : null; }
/** How far along the line `p + a*s` the ray passes it nearest: the gizmo's arrow under a finger. */
export function alongAxis(/** @type {number[]} */ o, /** @type {number[]} */ d, /** @type {number[]} */ p, /** @type {number[]} */ a) {
  const w = [o[0] - p[0], o[1] - p[1], o[2] - p[2]], b = d[0] * a[0] + d[1] * a[1] + d[2] * a[2], dw = d[0] * w[0] + d[1] * w[1] + d[2] * w[2], aw = a[0] * w[0] + a[1] * w[1] + a[2] * w[2], den = 1 - b * b;
  return den < 1e-4 ? null : (aw - b * dw) / den;
}
/** The view's eye: round `at`, `dist` away. */
export function eyeOf(/** @type {any} */ cam) {
  const c = Math.cos(cam.pitch), fwd = [Math.sin(cam.yaw) * c, Math.sin(cam.pitch), Math.cos(cam.yaw) * c];
  return { eye: [cam.at[0] - fwd[0] * cam.dist, cam.at[1] - fwd[1] * cam.dist, cam.at[2] - fwd[2] * cam.dist], fwd, right: [Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)] };
}
