// @ts-check
// ASTC (Daggerfall Ultimate): A PICTURE SQUEEZED TO A QUARTER for a phone's graphics chip - ASTC 4x4, LDR, 16 bytes a block of 16 texels.
// One form of block a kind, so it is quick: an opaque block is two RGB ends at eight bits and sixteen three-bit weights, one with any
// alpha two RGBA ends and two-bit weights. The ends are the block's own principal axis, once refined. Pure: no GL, no worker.

export const ASTC_BLOCK = 4;
export const astcBytes = (w, h) => ((w + 3) >> 2) * ((h + 3) >> 2) * 16;

const px = new Float64Array(64);
const wt = new Int32Array(16);
const e0 = new Float64Array(4),
  e1 = new Float64Array(4);
const q0 = new Int32Array(4),
  q1 = new Int32Array(4);
const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));
/** A weight's place between the ends, as the chip reads it (of 64). */
const W3 = Int32Array.from({ length: 8 }, (_, v) => ((v << 3) | v) + (((v << 3) | v) > 32 ? 1 : 0));
const W2 = Int32Array.from({ length: 4 }, (_, v) => v * 21 + (v * 21 > 32 ? 1 : 0));

/** The 16 texels in `px` as one block at out[o..o+15]; answers the squared error of its texels. */
function block(out, o) {
  let alpha = false;
  const m = [0, 0, 0, 0];
  for (let i = 0; i < 64; i += 4) {
    m[0] += px[i]; m[1] += px[i + 1]; m[2] += px[i + 2]; m[3] += px[i + 3];
    if (px[i + 3] !== 255) alpha = true;
  }
  const n = alpha ? 4 : 3;
  for (let c = 0; c < 4; c++) m[c] /= 16;
  // the axis the texels lie along: the covariance's, by a few turns of the power iteration
  let xx = 0, xy = 0, xz = 0, xa = 0, yy = 0, yz = 0, ya = 0, zz = 0, za = 0, aa = 0;
  for (let i = 0; i < 64; i += 4) {
    const r = px[i] - m[0], g = px[i + 1] - m[1], b = px[i + 2] - m[2], a = alpha ? px[i + 3] - m[3] : 0;
    xx += r * r; xy += r * g; xz += r * b; xa += r * a; yy += g * g; yz += g * b; ya += g * a; zz += b * b; za += b * a; aa += a * a;
  }
  let vx = xx + xy + xz + xa, vy = xy + yy + yz + ya, vz = xz + yz + zz + za, va = xa + ya + za + aa;
  if (Math.abs(vx) + Math.abs(vy) + Math.abs(vz) + Math.abs(va) < 1e-6) { vx = xx; vy = yy - xy; vz = zz; va = aa; }
  for (let k = 0; k < 5; k++) {
    const x = xx * vx + xy * vy + xz * vz + xa * va, y = xy * vx + yy * vy + yz * vz + ya * va, z = xz * vx + yz * vy + zz * vz + za * va, w = xa * vx + ya * vy + za * vz + aa * va;
    const l = Math.max(Math.abs(x), Math.abs(y), Math.abs(z), Math.abs(w)) || 1;
    vx = x / l; vy = y / l; vz = z / l; va = w / l;
  }
  const len = Math.hypot(vx, vy, vz, va);
  if (len > 0) { vx /= len; vy /= len; vz /= len; va /= len; }
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < 64; i += 4) {
    const t = (px[i] - m[0]) * vx + (px[i + 1] - m[1]) * vy + (px[i + 2] - m[2]) * vz + (alpha ? (px[i + 3] - m[3]) * va : 0);
    if (t < lo) lo = t;
    if (t > hi) hi = t;
  }
  const v = [vx, vy, vz, alpha ? va : 0];
  for (let c = 0; c < 4; c++) { e0[c] = m[c] + v[c] * lo; e1[c] = m[c] + v[c] * hi; }
  const steps = alpha ? 3 : 7, W = alpha ? W2 : W3;
  let err = 0;
  for (let pass = 0; ; pass++) {
    for (let c = 0; c < 4; c++) { q0[c] = clamp255(e0[c]); q1[c] = clamp255(e1[c]); }
    // the first end the darker by its sum: the other way round the chip reads the ends as a blue-contracted pair
    if (q1[0] + q1[1] + q1[2] < q0[0] + q0[1] + q0[2]) for (let c = 0; c < 4; c++) { const t = q0[c]; q0[c] = q1[c]; q1[c] = t; }
    const d = [q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2], alpha ? q1[3] - q0[3] : 0];
    const dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] + d[3] * d[3];
    err = 0;
    let s00 = 0, s01 = 0, s11 = 0;
    const b0 = [0, 0, 0, 0], b1 = [0, 0, 0, 0];
    for (let i = 0, j = 0; i < 64; i += 4, j++) {
      const t = dd ? ((px[i] - q0[0]) * d[0] + (px[i + 1] - q0[1]) * d[1] + (px[i + 2] - q0[2]) * d[2] + (alpha ? (px[i + 3] - q0[3]) * d[3] : 0)) / dd : 0;
      const w = t <= 0 ? 0 : t >= 1 ? steps : Math.round(t * steps);
      wt[j] = w;
      const f = W[w] / 64, g = 1 - f;
      s00 += g * g; s01 += f * g; s11 += f * f;
      for (let c = 0; c < n; c++) {
        const p = px[i + c], e = p - (q0[c] * g + q1[c] * f);
        err += e * e;
        b0[c] += p * g; b1[c] += p * f;
      }
    }
    const det = s00 * s11 - s01 * s01;
    if (pass || det < 1e-4 || err < 16) break;
    for (let c = 0; c < n; c++) { e0[c] = (b0[c] * s11 - b1[c] * s01) / det; e1[c] = (b1[c] * s00 - b0[c] * s01) / det; }
    if (!alpha) e0[3] = e1[3] = 255;
  }
  for (let i = 0; i < 16; i++) out[o + i] = 0;
  const put = (at, bits, val) => { for (let k = 0; k < bits; k++, at++) if ((val >> k) & 1) out[o + (at >> 3)] |= 1 << (at & 7); };
  put(0, 11, alpha ? 0x42 : 0x53); // a 4x4 grid of weights, two bits or three
  put(13, 4, alpha ? 12 : 8); // the ends as they are, RGBA or RGB
  for (let c = 0, at = 17; c < n; c++, at += 16) { put(at, 8, q0[c]); put(at + 8, 8, q1[c]); }
  const bits = alpha ? 2 : 3;
  for (let j = 0, at = 127; j < 16; j++) for (let k = 0; k < bits; k++, at--) if ((wt[j] >> k) & 1) out[o + (at >> 3)] |= 1 << (at & 7); // the weights from the far end, turned round
  return err;
}

/** One level, `rgba` its bytes - `{ data, err }`, the blocks and the squared error of the whole. */
export function encodeAstc(rgba, w, h, out = new Uint8Array(astcBytes(w, h)), at = 0) {
  let err = 0;
  for (let y = 0; y < h; y += 4)
    for (let x = 0; x < w; x += 4, at += 16) {
      for (let j = 0, i = 0; j < 4; j++) {
        const row = Math.min(y + j, h - 1) * w;
        for (let k = 0; k < 4; k++, i += 4) {
          const s = (row + Math.min(x + k, w - 1)) * 4;
          px[i] = rgba[s]; px[i + 1] = rgba[s + 1]; px[i + 2] = rgba[s + 2]; px[i + 3] = rgba[s + 3];
        }
      }
      err += block(out, at);
    }
  return { data: out, err };
}

/** The next level down: four texels to one, as the chip makes its own. */
export function halved(rgba, w, h) {
  const W = Math.max(1, w >> 1), H = Math.max(1, h >> 1), out = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const x0 = Math.min(x * 2, w - 1), x1 = Math.min(x * 2 + 1, w - 1), y0 = Math.min(y * 2, h - 1) * w, y1 = Math.min(y * 2 + 1, h - 1) * w;
      for (let c = 0; c < 4; c++) out[(y * W + x) * 4 + c] = (rgba[(y0 + x0) * 4 + c] + rgba[(y0 + x1) * 4 + c] + rgba[(y1 + x0) * 4 + c] + rgba[(y1 + x1) * 4 + c] + 2) >> 2;
    }
  return { rgba: out, w: W, h: H };
}

/** How many levels a w x h picture has. */
export const levelsOf = (w, h) => 1 + Math.floor(Math.log2(Math.max(w, h)));

/**
 * A picture, or an array's layers all of one size, squeezed with its levels: `{ levels: [{ w, h, data }], worst }` - an array's level holds
 * its layers end to end; `worst` the poorest layer's likeness (PSNR of its first level, dB).
 */
export function squeeze(layers, w, h, mips) {
  const n = mips ? levelsOf(w, h) : 1, levels = [];
  for (let l = 0; l < n; l++) {
    const lw = Math.max(1, w >> l), lh = Math.max(1, h >> l);
    levels.push({ w: lw, h: lh, data: new Uint8Array(astcBytes(lw, lh) * layers.length) });
  }
  let worst = Infinity;
  layers.forEach((rgba, i) => {
    let cur = { rgba, w, h };
    for (let l = 0; l < n; l++) {
      const { data, w: lw, h: lh } = levels[l];
      const { err } = encodeAstc(cur.rgba, lw, lh, data, astcBytes(lw, lh) * i);
      if (!l) worst = Math.min(worst, err ? 10 * Math.log10((255 * 255) / (err / (w * h * 3))) : 99);
      if (l + 1 < n) cur = halved(cur.rgba, lw, lh);
    }
  });
  return { levels, worst };
}
