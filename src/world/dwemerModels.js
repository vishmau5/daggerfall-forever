// @ts-check
// DWEMER (Daggerfall Ultimate): the shapes of the parts a player builds with (systems/dwemer/dwemerLaw.js PARTS, whose sizes these keep),
// made in code of the game's own bronze and stone pictures. Each about its middle: up +y, forward +z, a wheel's axle along x.
import { MeshBuilder } from './detStandIns.js';
import { CAPITAL_ART as A, art } from './capitalShapes.js';
import { vanillaTexels } from './capitalModels.js';
import { registerCustomModel } from './customModels.js';
import { box } from './homesteadModel.js';
import { PARTS } from '../systems/dwemer/dwemerLaw.js';

const BASE = 5970000, KINDS = Object.keys(PARTS), B = A.bronze, G = A.gold, D = A.dark, GLOW = A.water;
export const partModelId = (/** @type {string} */ k) => BASE + KINDS.indexOf(k);

/** @param {string} k */
export function buildPartModel(k) {
  const mb = new MeshBuilder(), [x, y, z] = /** @type {any} */ (PARTS)[k].h, bx = (/** @type {number} */ tex, /** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ z0, /** @type {number} */ z1) => box(mb, tex, x0, x1, y0, y1, z0, z1);
  if (k === 'plate') {
    bx(B, -x, x, -y + 0.02, y - 0.02, -z, z);
    for (const s of [-1, 1]) { bx(G, s > 0 ? x - 0.14 : -x, s > 0 ? x : -x + 0.14, -y, y, -z, z); bx(G, -x, x, -y, y, s > 0 ? z - 0.14 : -z, s > 0 ? z : -z + 0.14); }
    bx(D, -0.3, 0.3, y - 0.02, y - 0.005, -0.3, 0.3);
  } else if (k === 'beam') { bx(B, -x, x, -y, y, -z, z); for (const at of [-z, -0.1, z - 0.2]) bx(G, -x - 0.03, x + 0.03, -y - 0.03, y + 0.03, at, at + 0.2);
  } else if (k === 'wheel') {
    mb.cylinderX(art(D), [-x * 0.75, 0, 0], y, x * 1.5, 14); mb.cylinderX(art(B), [-x, 0, 0], y * 0.72, x * 2, 12); mb.cylinderX(art(G), [-x - 0.03, 0, 0], 0.13, x * 2 + 0.06, 8);
    for (const s of [-x - 0.01, x - 0.02]) for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, r = y * 0.82; bx(G, s, s + 0.03, Math.cos(a) * r - 0.05, Math.cos(a) * r + 0.05, Math.sin(a) * r - 0.05, Math.sin(a) * r + 0.05); }
    for (const s of [-1, 1]) mb.quad(art(B), [s * x, -0.3, -0.3], [s * x, -0.3, 0.3], [s * x, 0.3, 0.3], [s * x, 0.3, -0.3], [s, 0, 0]);
  } else if (k === 'helm') {
    bx(B, -0.3, 0.3, -y, -y + 0.12, -0.28, 0.28); mb.cylinderY(art(B), [0, -y + 0.12, 0], 0.09, y * 1.5, 8);
    mb.cylinderX(art(G), [-x, y - 0.2, 0], 0.06, x * 2, 8); for (const s of [-1, 1]) bx(G, s * x - 0.06, s * x + 0.06, y - 0.32, y, -0.06, 0.06); bx(GLOW, -0.1, 0.1, y - 0.28, y - 0.08, 0.05, 0.16);
  } else if (k === 'fan') {
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, r = x - 0.08; bx(i % 3 ? B : G, Math.cos(a) * r - 0.14, Math.cos(a) * r + 0.14, -y, y, Math.sin(a) * r - 0.14, Math.sin(a) * r + 0.14); }
    mb.cylinderY(art(G), [0, -y, 0], 0.14, y * 2, 8); bx(D, -x + 0.12, x - 0.12, -0.03, 0.02, -0.12, 0.12); bx(D, -0.12, 0.12, -0.03, 0.02, -z + 0.12, z - 0.12);
  } else if (k === 'rocket') {
    mb.cylinderY(art(B), [0, -y + 0.2, 0], x - 0.03, y * 1.4, 10); mb.cylinderY(art(G), [0, y - 0.28, 0], x * 0.6, 0.28, 8); mb.cylinderY(art(D), [0, -y, 0], x * 0.75, 0.22, 8); mb.cylinderY(art(G), [0, 0, 0], x, 0.1, 10);
    for (const s of [-1, 1]) { bx(G, s > 0 ? x - 0.06 : -x - 0.12, s > 0 ? x + 0.12 : -x + 0.06, -y, -y + 0.4, -0.03, 0.03); bx(G, -0.03, 0.03, -y, -y + 0.4, s > 0 ? z - 0.06 : -z - 0.12, s > 0 ? z + 0.12 : -z + 0.06); }
  } else if (k === 'hover') { mb.cylinderY(art(A.wallStone), [0, -y, 0], x, y * 2, 12); mb.cylinderY(art(GLOW), [0, -y - 0.02, 0], x * 0.55, y * 2 + 0.04, 10); mb.cylinderY(art(G), [0, -0.04, 0], x + 0.03, 0.08, 12);
  } else if (k === 'flame') { bx(B, -x, x, -y, y * 0.7, -z, 0.05); bx(G, -x - 0.02, x + 0.02, -0.06, 0.06, -z, 0.07); bx(D, -0.14, 0.14, -0.12, 0.14, 0.05, z); bx(A.terracotta, -0.1, 0.1, -0.08, 0.1, z - 0.02, z + 0.01); bx(B, -0.06, 0.06, y * 0.7, y, -0.3, -0.1);
  } else if (k === 'coil') { bx(B, -x, x, -y, -y + 0.16, -z, z); mb.cylinderY(art(D), [0, -y + 0.16, 0], 0.08, y * 1.5, 8); for (let i = 0; i < 4; i++) mb.cylinderY(art(G), [0, -y + 0.28 + i * 0.22, 0], 0.22 - i * 0.025, 0.08, 10); bx(GLOW, -0.13, 0.13, y - 0.26, y, -0.13, 0.13);
  } else if (k === 'core') { bx(GLOW, -x * 0.7, x * 0.7, -y * 0.7, y * 0.7, -z * 0.7, z * 0.7); for (const a of [-1, 1]) for (const b of [-1, 1]) { const u = (/** @type {number} */ s, /** @type {number} */ h) => (s > 0 ? [h - 0.09, h] : [-h, -h + 0.09]); const [p0, p1] = u(a, x), [q0, q1] = u(b, y); bx(B, p0, p1, q0, q1, -z, z); bx(B, p0, p1, -y, y, q0, q1); bx(B, -x, x, p0, p1, q0, q1); }
  } else if (k === 'log') { bx(A.bark, -x, x, -y * 0.72, y * 0.72, -z, z); bx(A.bark, -x * 0.72, x * 0.72, -y, y, -z, z); for (const s of [-z - 0.01, z]) bx(A.timber, -x * 0.65, x * 0.65, -y * 0.65, y * 0.65, s, s + 0.01);
  } else { bx(A.rock, -x, x, -y * 0.7, y * 0.5, -z * 0.8, z * 0.8); bx(A.rock, -x * 0.7, x * 0.75, -y, y * 0.8, -z, z * 0.7); bx(A.rock, -x * 0.45, x * 0.5, 0, y, -z * 0.5, z * 0.45); }
  return vanillaTexels(mb.build());
}
let registered = false;
export function registerPartModels() { if (registered) return; registered = true; for (const k of KINDS) registerCustomModel(partModelId(k), () => buildPartModel(k), () => true, { climateFree: true }); }
