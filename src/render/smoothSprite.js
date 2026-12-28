// @ts-check
// SMOOTH-CHARACTERS (Daggerfall Ultimate; the player: "Make npc character look like original and less pixilated"): a person's or
// a creature's classic picture is about a hundred texels tall, and near by each one is a block on a phone's screen. Its picture is made
// once, as it is uploaded, at twice the texels: a texel's corner that stands across a slanted edge takes the colour over that edge
// (the edge read off the texels round it), so a staircase becomes the line it was drawn from - and the GPU reads between the texels. The
// Off by default since "Make npc look like the original dfo": the classic pictures as they are; Smooth characters turns it on. The
// art is the game's own: no colour is changed but along an edge, its size and place are the archive's, and it costs no draw.
import { NPC_FLAT_ARCHIVES } from '../world/npcFlatArchives.js';
import { PERSON_TEXTURES, GUARD_TEXTURE } from '../characters/mobile/mobilePerson.js';
import { ENEMY_BASICS } from '../characters/enemy/enemyBasics.js';
import { getPref } from '../systems/uiPrefs.js';

export const SMOOTH_CHARACTERS_PREF = 'smoothCharacters';
/** A picture past this on a side has detail of its own (a pack's), or is no classic person. */
export const SMOOTH_MOST = 256;
/** @type {Set<number>|null} */
let _people = null, _rows = 0;
/** Whether an archive's pictures are a person's or a creature's. @param {any} archive */
export function isCharacterArchive(archive) {
  const rows = Object.keys(ENEMY_BASICS).length;   // a mod's own enemies join the table later (registerEnemyRows)
  if (!_people || rows !== _rows) {
    _rows = rows;
    _people = new Set([...NPC_FLAT_ARCHIVES, GUARD_TEXTURE]);
    for (const r of Object.values(PERSON_TEXTURES)) for (const l of Object.values(r)) for (const a of l) _people.add(a);
    for (const e of Object.values(ENEMY_BASICS)) for (const a of [e?.maleTexture, e?.femaleTexture]) if (a > 0) _people.add(a);
  }
  return _people.has(Number(archive));
}
export const smoothCharactersOn = () => getPref(SMOOTH_CHARACTERS_PREF) === true;

/**
 * A character's picture as it is uploaded: twice the texels, or itself where it is none of ours.
 * @template {{ width: number, height: number, colors: any }} P @param {any} archive @param {P} pic @returns {{ pic: P, smooth: boolean }}
 */
export function characterPicture(archive, pic) {
  if (!pic?.colors || !(pic.width > 1) || !(pic.height > 1) || pic.width > SMOOTH_MOST || pic.height > SMOOTH_MOST) return { pic, smooth: false };
  if (!isCharacterArchive(archive) || !smoothCharactersOn()) return { pic, smooth: false };
  for (let i = 3; i < pic.colors.length; i += 4) if (pic.colors[i] > 7 && pic.colors[i] < 248) return { pic, smooth: false };   // seen through: a ghost's, or a pack's own soft edge
  return { pic: /** @type {any} */ ({ width: pic.width * 2, height: pic.height * 2, colors: smoothTwice(pic.colors, pic.width, pic.height) }), smooth: true };
}

/**
 * RGBA `src` (w x h) at twice the texels. The clear texels beside the figure take its colour (alpha 0 still), so a read between the
 * two is the figure's edge and no dark line. Pure. @param {ArrayLike<number>} src @param {number} w @param {number} h
 */
export function smoothTwice(src, w, h) {
  const P = w + 4, n = P * (h + 4), R = new Int16Array(n), G = new Int16Array(n), B = new Int16Array(n), A = new Uint8Array(n);
  for (let y = 0; y < h; y++)
    for (let x = 0, i = y * w * 4, o = (y + 2) * P + 2; x < w; x++, i += 4, o++) if (src[i + 3] > 127) { R[o] = src[i]; G[o] = src[i + 1]; B[o] = src[i + 2]; A[o] = 1; }
  // how unlike two texels are: clear against drawn is the strongest edge there is
  const far = (/** @type {number} */ a, /** @type {number} */ b) => {
    if (A[a] !== A[b]) return 400;
    if (!A[a]) return 0;
    const r = R[a] - R[b], g = G[a] - G[b], u = B[a] - B[b];
    return Math.abs(r * 0.3 + g * 0.59 + u * 0.11) * 1.5 + (Math.abs(r - g) + Math.abs(u - g)) * 0.25;
  };
  // each pair of neighbours once: along a row, down a column, and the two diagonals
  const H = new Float32Array(n), V = new Float32Array(n), D = new Float32Array(n), U = new Float32Array(n);
  for (let i = 0; i < n - P - 1; i++) { H[i] = far(i, i + 1); V[i] = far(i, i + P); D[i] = far(i, i + P + 1); U[i + 1] = far(i + 1, i + P); }
  const W = w * 2, out = new Uint8ClampedArray(W * h * 2 * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const e = (y + 2) * P + x + 2;
      for (let c = 0; c < 4; c++) {
        const right = c & 1, down = c >> 1, sx = right ? 1 : -1, sy = down ? P : -P;   // the corner's own two sides, and the texel past it
        const f = e + sx, d = e + sy, k = d + sx;
        const ef = H[right ? e : f], ed = V[down ? e : d];
        let mix = 0, to = e;
        if (ef > 0 && ed > 0) {
          // the edge across this corner against the edge along it, each summed over the texels round it: `Q` the diagonals
          // that run as the corner's own (e to k), `X` those that cross it
          const same = right === down, Q = same ? D : U, X = same ? U : D, x0 = same ? P - 1 : P + 1;
          const across = X[e] + X[e - x0] + H[right ? k : k - 1] + V[down ? k : k - P] + 4 * X[Math.min(d, f)];
          const along = H[right ? d - 1 : d] + V[down ? d : d - P] + V[down ? f - P : f] + H[right ? f : f - 1] + 4 * Q[Math.min(e, k)];
          if (across < along) { to = ef <= ed ? f : d; mix = across * 2 < along ? 0.7 : 0.45; }
        }
        const o = ((y * 2 + (c >> 1)) * W + x * 2 + (c & 1)) * 4;
        const a = A[e] * (1 - mix) + A[to] * mix;
        out[o + 3] = a * 255;
        if (A[e] && A[to]) { out[o] = R[e] + (R[to] - R[e]) * mix; out[o + 1] = G[e] + (G[to] - G[e]) * mix; out[o + 2] = B[e] + (B[to] - B[e]) * mix; }
        else if (A[e] || A[to]) { const t = A[e] ? e : to; out[o] = R[t]; out[o + 1] = G[t]; out[o + 2] = B[t]; }
        else {   // clear: the colour of the figure beside it
          let r = 0, g = 0, b = 0, m = 0;
          for (let j = -P; j <= P; j += P) for (let i = -1; i <= 1; i++) { const q = e + i + j; if (A[q]) { r += R[q]; g += G[q]; b += B[q]; m++; } }
          if (m) { out[o] = r / m; out[o + 1] = g / m; out[o + 2] = b / m; }
        }
      }
    }
  return out;
}
