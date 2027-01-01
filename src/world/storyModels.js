// @ts-check
// Daggerfall Ultimate - WHAT A STORY LEAVES STANDING (scenes/storyScenesHost.js stands it): boards across the doors of an empty town, the burnt
// timber of a sacked one, an outlaw chief's rags and stakes, black cloth where people starve - one mesh for a whole town, laid at its own doors -
// and the camp a prisoner wakes in. THE FRAME: metres, y 0 the ground; a prop faces +z, out of the wall it hangs on.
import { MeshBuilder } from './detStandIns.js';
import { CAPITAL_ART as A, art } from './capitalShapes.js';
import { vanillaTexels } from './capitalModels.js';
import { box } from './homesteadModel.js';

const LOG = A.bark;
/** Everything `fn` adds to `mb`, tilted by `roll` in its own plane, turned by `yaw` and set at (x, y, z). */
export function set(/** @type {any} */ mb, /** @type {number[]} */ [x, y, z], /** @type {number} */ yaw, /** @type {() => void} */ fn, roll = 0) {
  const before = new Map([...mb.groups].map(([k, g]) => [k, g.positions.length])), c = Math.cos(yaw), s = Math.sin(yaw), cr = Math.cos(roll), sr = Math.sin(roll);
  fn();
  for (const [k, g] of mb.groups) for (const [l, at] of /** @type {[number[], number[]][]} */ ([[g.positions, [x, y, z]], [g.normals, [0, 0, 0]]])) for (let i = before.get(k) ?? 0; i < l.length; i += 3) {
    const px = l[i] * cr - l[i + 1] * sr, py = l[i] * sr + l[i + 1] * cr, pz = l[i + 2];
    l[i] = px * c + pz * s + at[0]; l[i + 1] = py + at[1]; l[i + 2] = -px * s + pz * c + at[2];
  }
}
const rnd = (/** @type {number} */ seed) => { let s = (seed >>> 0) || 1; return () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return ((s >>> 8) & 0xffff) / 0x10000; }; };

const flat = (/** @type {any} */ mb, /** @type {number} */ tex, /** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ y0, /** @type {number} */ y1) => mb.quad(art(tex), [x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], [0, 0, 1], [[0, 0], [x1 - x0, 0], [x1 - x0, y0 - y1], [0, y0 - y1]]);
// ---- at a door: `w`, `h` its size, its middle at the origin
function boards(/** @type {any} */ mb, /** @type {number} */ w, /** @type {number} */ h, /** @type {() => number} */ r) {
  const long = w * 1.5, n = 2 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) { const y = (i - (n - 1) / 2) * (h * 0.34), tilt = (r() - 0.5) * 0.5; set(mb, [0, y, 0.05 + i * 0.012], 0, () => box(mb, i % 2 ? LOG : A.timber, -long / 2, long / 2, -0.11, 0.11, 0, 0.05), tilt); }
  if (r() < 0.45) set(mb, [0, 0, 0.1], 0, () => box(mb, A.timber, -h * 0.55, h * 0.55, -0.1, 0.1, 0, 0.05), 0.95);
}
function burnt(/** @type {any} */ mb, /** @type {number} */ w, /** @type {number} */ h, /** @type {() => number} */ r) {
  for (let i = 0; i < 13; i++) { const u = (i / 12 - 0.5) * w * 1.7, top = h * 0.5 + (0.35 + r() * 1.25) * (1.15 - Math.abs(i / 6 - 1) * 0.7), low = Math.abs(u) < w * 0.55 ? h * 0.42 : -h * 0.1 + r() * h * 0.4, a = 0.07 + r() * 0.07; set(mb, [u, 0, 0.02 + (i % 3) * 0.004], 0, () => { flat(mb, A.dark, -a, a, low, top); flat(mb, A.dark, -a * 0.45, a * 0.45, top, top + 0.25 + r() * 0.3); }, (r() - 0.5) * 0.08); }   // soot licked up the wall over the door
  const side = r() < 0.5 ? -1 : 1, foot = -h / 2;
  for (let i = 0; i < 5; i++) set(mb, [side * (w * 0.9 + r() * 0.9), foot + 0.1 + i * 0.12, 0.7 + r() * 0.7], r() * 6.28, () => box(mb, i % 2 ? A.dark : LOG, -0.8 - r() * 0.5, 0.8 + r() * 0.4, -0.08, 0.08, -0.08, 0.08), (r() - 0.5) * 0.5);   // fallen beams
  set(mb, [side * w * 1.1, foot + 0.02, 0.9], 0, () => box(mb, A.dark, -0.9, 0.9, 0, 0.05, -0.7, 0.8));
  if (r() < 0.5) set(mb, [-side * w * 0.95, foot + 1.1, 0.25], 0, () => box(mb, A.dark, -0.09, 0.09, -1.2, 1.3, -0.09, 0.09), side * 0.35);
}
function rags(/** @type {any} */ mb, /** @type {number} */ w, /** @type {number} */ h, /** @type {() => number} */ r) {   // the chief's colour on a pole
  const x = (r() < 0.5 ? -1 : 1) * (w * 0.75 + 0.2), foot = -h / 2;
  box(mb, LOG, x - 0.05, x + 0.05, foot - 0.4, foot + 3.1, 0.35, 0.45); box(mb, LOG, x - 0.42, x + 0.42, foot + 2.7, foot + 2.77, 0.37, 0.43);
  for (let i = 0; i < 4; i++) { const u = x - 0.36 + i * 0.19, l = 0.7 + r() * 0.7; box(mb, i % 2 ? A.terracotta : A.cloth, u, u + 0.17, foot + 2.7 - l, foot + 2.7, 0.39, 0.41); }
}
function black(/** @type {any} */ mb, /** @type {number} */ w, /** @type {number} */ h) { set(mb, [0, h * 0.18, 0.05], 0, () => box(mb, A.dark, -w * 0.32, w * 0.32, -h * 0.2, h * 0.2, 0, 0.015)); set(mb, [0, h * 0.4, 0.05], 0, () => box(mb, A.dark, -w * 0.6, w * 0.6, -0.05, 0.05, 0, 0.03)); }
/** A string of coloured cloths over the door of a town that does well. */
function garland(/** @type {any} */ mb, /** @type {number} */ w, /** @type {number} */ h, /** @type {() => number} */ r) {
  const n = Math.max(4, Math.round(w / 0.26)), top = h / 2 + 0.3, span = w * 1.35, inks = [A.terracotta, A.cloth, A.bronze];
  for (let i = 0; i < n; i++) { const u = (i / (n - 1) - 0.5) * span, y = top - 0.16 * (1 - (2 * u / span) ** 2), l = 0.18 + r() * 0.08; box(mb, LOG, u - span / n / 2, u + span / n / 2, y, y + 0.025, 0.08, 0.1); box(mb, inks[i % 3], u - 0.08, u + 0.08, y - l, y, 0.085, 0.095); }
}
/** Sharpened stakes across a way, as wide as `w`. */
function stakes(/** @type {any} */ mb, /** @type {number} */ w) {
  box(mb, LOG, -w / 2, w / 2, 0.42, 0.56, -0.07, 0.07);
  let m = 1;   // crossed over the bar, one leaning each way
  for (let x = -w / 2 + 0.12; x < w / 2; x += 0.24) { m = -m; set(mb, [x, 0.49, 0], Math.PI / 2, () => { box(mb, LOG, -0.05, 0.05, -0.95, 0.7, -0.05, 0.05); box(mb, A.timber, -0.032, 0.032, 0.7, 0.88, -0.032, 0.032); box(mb, A.timber, -0.014, 0.014, 0.88, 1, -0.014, 0.014); }, m * 0.72); }
}

/** Which looks there are, the share of its doors each marks: houses, and the rest (a shop, a temple, a tavern). */
export const LOOKS = Object.freeze(/** @type {Record<string, { house: number, other: number, most: number }>} */ ({ empty: { house: 0.9, other: 0.45, most: 90 }, burnt: { house: 0.4, other: 0.25, most: 46 }, chief: { house: 0.14, other: 0.3, most: 26 }, hunger: { house: 0.22, other: 0, most: 40 }, besieged: { house: 0.3, other: 0.4, most: 40 }, thriving: { house: 0.3, other: 0.7, most: 44 } }));
/**
 * A town's marks as one mesh. `doors`: { at: [x, y, z] its middle, yaw the way out, w, h, house, gap the clear metres before it } in the town's own frame.
 * Answers { model, solid } - `solid` the stakes alone, for the collider - or null where nothing is marked.
 * @param {{ look: string, seed: number, doors: any[] }} o
 */
export function buildTownMarks({ look, seed, doors }) {
  const l = LOOKS[look]; if (!l || !doors.length) return null;
  const mb = new MeshBuilder(), hard = new MeshBuilder(), r = rnd(seed); let n = 0, walls = 0;
  for (const d of doors) {
    const dice = r(), own = rnd((Math.round(d.at[0] * 7) * 73856093) ^ (Math.round(d.at[2] * 7) * 19349663) ^ seed);
    if (n >= l.most || dice >= (d.house ? l.house : l.other)) continue;
    n++;
    set(mb, d.at, d.yaw, () => { if (look === 'empty') boards(mb, d.w, d.h, own); else if (look === 'burnt') { burnt(mb, d.w, d.h, own); if (own() < 0.4) boards(mb, d.w, d.h, own); } else if (look === 'chief') rags(mb, d.w, d.h, own); else if (look === 'besieged') boards(mb, d.w, d.h, own); else if (look === 'thriving') garland(mb, d.w, d.h, own); else black(mb, d.w, d.h); });
    if ((look === 'chief' || look === 'besieged') && walls < 6 && d.gap > 7 && own() < 0.6) {
      walls++;
      const s = own() < 0.5 ? -1 : 1, x = s * (d.w + 2.2), at = [d.at[0] + Math.sin(d.yaw) * 3.4 + Math.cos(d.yaw) * x, d.at[1] - d.h / 2, d.at[2] + Math.cos(d.yaw) * 3.4 - Math.sin(d.yaw) * x];
      for (const b of [mb, hard]) set(b, at, d.yaw + s * 0.5, () => stakes(b, 2.6));
    }
  }
  return n ? { model: vanillaTexels(mb.build()), solid: walls ? hard.build() : null, marks: n } : null;
}

// ---- the prisoner's camp: the cage at the middle, its gate on +z, the fire before it, their things about it
export const CAMP = Object.freeze({ land: Object.freeze([-4.6, 4.6, -2.4, 7.4]), cell: Object.freeze([0, 0.12, 0]), fire: Object.freeze([0, 0.1, 5.2]), tents: Object.freeze([[-5, 0, 6.6, 1.9], [5, 0, 6.6, -1.9]]), foot: 4 });
export function buildPrisonCamp({ orc = false } = {}) {
  const mb = new MeshBuilder(), H = 2.35, W = 1.55;
  box(mb, A.rock, -W - 0.15, W + 0.15, -CAMP.foot, 0, -W - 0.15, W + 0.15); box(mb, A.cane, -W, W, 0, 0.1, -W, W);
  for (const x of [-W, W]) for (const z of [-W, W]) box(mb, LOG, x - 0.1, x + 0.1, -0.2, H + 0.15, z - 0.1, z + 0.1);
  const bar = (/** @type {number} */ x, /** @type {number} */ z) => box(mb, LOG, x - 0.045, x + 0.045, 0, H, z - 0.045, z + 0.045);
  for (let u = -W + 0.38; u < W - 0.1; u += 0.38) { bar(u, -W); bar(-W, u); bar(W, u); if (Math.abs(u) > 0.62) bar(u, W); }
  for (const y of [1.15, H]) { box(mb, A.timber, -W, W, y, y + 0.1, -W - 0.06, -W + 0.06); for (const x of [-W, W]) box(mb, A.timber, x - 0.06, x + 0.06, y, y + 0.1, -W, W); }
  box(mb, A.timber, -W, W, H, H + 0.1, W - 0.06, W + 0.06);
  for (let u = -W; u <= W + 0.01; u += 0.44) box(mb, LOG, u - 0.05, u + 0.05, H + 0.1, H + 0.18, -W, W);
  set(mb, [0.62, 0, W], 1.9, () => { for (let u = -1.1; u <= 0.01; u += 0.27) box(mb, LOG, u - 0.04, u + 0.04, 0.05, H - 0.1, -0.04, 0.04); for (const y of [0.5, 1.7]) box(mb, A.timber, -1.12, 0.04, y, y + 0.09, 0.03, 0.08); });   // the gate, hanging open
  const [fx, , fz] = CAMP.fire;
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; set(mb, [fx + Math.cos(a) * 0.75, 0, fz + Math.sin(a) * 0.75], a, () => box(mb, A.rock, -0.17, 0.17, -0.3, 0.22, -0.14, 0.14)); }
  for (const a of [0.3, 1.5, 2.6]) set(mb, [fx, 0.1, fz], a, () => box(mb, A.dark, -0.55, 0.55, -0.06, 0.08, -0.08, 0.08), 0.1);
  for (const [x, z, a] of [[-2.1, fz + 0.5, 1.35], [2.1, fz + 0.4, -1.4]]) set(mb, [x, 0, z], a, () => box(mb, LOG, -0.95, 0.95, -0.4, 0.42, -0.2, 0.2));   // logs to sit on
  for (const [x, z, k] of [[3.3, 1.2, 0.8], [3.9, 2.2, 0.62], [3.2, 0.2, 0.55]]) { box(mb, A.timber, x - k / 2, x + k / 2, -0.4, k, z - k / 2, z + k / 2); box(mb, LOG, x - k / 2 - 0.02, x + k / 2 + 0.02, k * 0.45, k * 0.55, z - k / 2 - 0.02, z + k / 2 + 0.02); }   // your pack is in one of them
  box(mb, LOG, -3.9, -3.8, -0.4, 1.5, 0.4, 0.5); box(mb, LOG, -3.9, -3.8, -0.4, 1.5, 2, 2.1); box(mb, LOG, -3.9, -3.8, 1.3, 1.4, 0.4, 2.1); for (let z = 0.7; z < 2; z += 0.35) box(mb, z > 1.2 ? A.bronze : A.timber, -3.74, -3.68, 0, 1.65, z - 0.03, z + 0.03);
  if (orc) {   // a totem, and hides on frames
    box(mb, LOG, -0.14, 0.14, -0.6, 4.2, 8.2, 8.5); box(mb, A.hide, -0.7, 0.7, 2.3, 3.6, 8.12, 8.18); for (const x of [-0.55, 0.45]) box(mb, A.marble, x, x + 0.1, 3.4, 4.4, 8.25, 8.35); box(mb, A.marble, -0.2, 0.2, 3.7, 4.1, 8, 8.2);
    for (const x of [-6, 6]) { for (const z of [2.6, 4.6]) box(mb, LOG, x - 0.06, x + 0.06, -0.5, 2, z - 0.06, z + 0.06); box(mb, A.hide, x - 0.03, x + 0.03, 0.4, 1.85, 2.7, 4.5); }
  } else { box(mb, LOG, -0.06, 0.06, -0.6, 3.6, 8.3, 8.42); for (let i = 0; i < 4; i++) box(mb, i % 2 ? A.terracotta : A.cloth, -0.42 + i * 0.21, -0.23 + i * 0.21, 1.9 + (i % 3) * 0.2, 3.4, 8.34, 8.36); box(mb, LOG, -0.5, 0.5, 3.38, 3.46, 8.32, 8.4); }
  return vanillaTexels(mb.build());
}
