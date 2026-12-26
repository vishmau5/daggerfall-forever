// Daggerfall Ultimate - THE SHAPE OF A TOWN'S BARRACKS AND ITS TRAINING GROUND (systems/politics/townWorks.js their rules,
// scenes/townWorksHost.js stands them), made of the homestead's walls and roofs (world/homesteadModel.js).
// THE FRAME: metres, the floor at y 0, the front on +z; the foundation goes WORKS_FOOT_M down, so uneven ground is covered.
import { MeshBuilder } from './detStandIns.js';
import { CAPITAL_ART as A, art, squareTower } from './capitalShapes.js';
import { vanillaTexels } from './capitalModels.js';
import { HOMESTEAD_STYLES, T, box, wall, win, door, gable, lid, rack } from './homesteadModel.js';

export const WORKS_FOOT_M = 4;
/** [x0, x1, z0, z1]: the ground each asks for. */
export const WORKS_LAND = Object.freeze({ barracks: Object.freeze([-12, 12, -9, 9]), training: Object.freeze([-11, 11, -9, 9]),
  stable: Object.freeze([-11, 11, -9, 9]), lumber: Object.freeze([-9, 9, -7, 7]), orchard: Object.freeze([-10, 10, -9, 9]), mine: Object.freeze([-8, 8, -8, 8]) });
/** Where its soldiers stand. */
export const WORKS_POSTS = Object.freeze({
  barracks: Object.freeze([[-2.4, 0, 6.2], [2.4, 0, 6.2], [7.5, 0, 6.6], [-7.5, 0, 6.6]]),
  training: Object.freeze([[-6.4, 0, 1.4], [-2.2, 0, 1.4], [2.2, 0, 1.4], [6.4, 0, 1.4], [-4.2, 0, 5.4], [4.2, 0, 5.4]]),
  stable: Object.freeze([[-6, 0, 3.6], [-1.5, 0, 4.6], [3.4, 0, 3.2], [7.4, 0, 4.8]]),   // its horses
  lumber: Object.freeze([[-1.2, 0, 3.4], [3.6, 0, 3]]),
  orchard: Object.freeze([[0, 0, 5.4], [-4.6, 0, 1.2]]),
  mine: Object.freeze([[-2.6, 0, 3.8], [3, 0, 4.6]]),
});
const LOG = A.bark, STRAW = A.cane;

function ground(mb, [x0, x1, z0, z1], tex) { box(mb, A.wallStone, x0, x1, -WORKS_FOOT_M, -0.1, z0, z1); box(mb, tex, x0, x1, -0.1, 0, z0, z1); }
function steps(mb, z, w = 2) { for (let i = 0; i < 14; i++) box(mb, A.wallStone, -w / 2, w / 2, -WORKS_FOOT_M, -i * 0.25, z + i * 0.32, z + (i + 1) * 0.32); }
function house(mb, s, [x0, x1, z0, z1], h, rise, doors) {
  const panes = (a, b) => { const out = []; for (let u = a + 1.8; u < b - 1; u += 2.6) out.push(win(u)); return out; };
  const front = panes(x0, x1).filter((o) => !doors.some((d) => Math.abs(d - o.c) < 1.6));
  wall(mb, s, 'x', z1, x0 - T, x1 + T, h, 1, [...front, ...doors.map((d) => door(d))]);
  wall(mb, s, 'x', z0, x0 - T, x1 + T, h, -1, panes(x0, x1));
  wall(mb, s, 'z', x0, z0 + T, z1 - T, h, -1, [win((z0 + z1) / 2)]);
  wall(mb, s, 'z', x1, z0 + T, z1 - T, h, 1, [win((z0 + z1) / 2)]);
  lid(mb, [x0 - T, x1 + T, z0 - T, z1 + T], h);
  gable(mb, s, [x0 - T, x1 + T, z0 - T, z1 + T], h + 0.12, rise, true, [0.3, 0.3]);
}
function banner(mb, x, z, h = 5) { box(mb, A.timber, x - 0.06, x + 0.06, 0, h, z - 0.06, z + 0.06); box(mb, A.cloth, x + 0.06, x + 1.2, h - 1.9, h - 0.2, z - 0.02, z + 0.02); }
function bunk(mb, x, z) { for (const y of [0.35, 1.35]) { box(mb, A.timber, x, x + 0.9, y, y + 0.1, z, z + 2); box(mb, A.cloth, x + 0.05, x + 0.85, y + 0.1, y + 0.2, z + 0.05, z + 1.95); } for (const [dx, dz] of [[0, 0], [0.84, 0], [0, 1.94], [0.84, 1.94]]) box(mb, A.timber, x + dx, x + dx + 0.06, 0, 1.9, z + dz, z + dz + 0.06); }

function barracks(mb, s, level) {
  ground(mb, [-11, 11, -7.4, 4.6], A.timber);
  steps(mb, 4.6);
  const wide = level >= 2 ? 10 : 6.4;
  house(mb, s, [-wide, wide, -6.6, 0.8], 3.2, 2.6, level >= 2 ? [-5, 0, 5] : [0]);
  for (let x = -wide + 0.5; x < wide - 1.2; x += 1.9) bunk(mb, x, -6.3);
  box(mb, A.timber, -1.6, 1.6, 0.75, 0.85, -2.6, -1.6); for (const x of [-1.5, 1.4]) box(mb, A.timber, x, x + 0.1, 0, 0.75, -2.2, -2);
  rack(mb, -3.2, 1.3, 'x'); rack(mb, 3.2, 1.3, 'x');
  banner(mb, -1.9, 3.9); banner(mb, 1.9, 3.9);
  for (const x of [-9.6, 8.6]) { box(mb, A.timber, x, x + 1, 0, 0.9, 2.6, 3.6); box(mb, LOG, x + 0.2, x + 0.8, 0.9, 1.5, 2.8, 3.4); }
  if (level >= 3) squareTower(mb, -9, -5, 3.6, 9, { roofH: 3.4, wall: art(s.out), roof: art(s.roof), foot: -WORKS_FOOT_M });
}
function dummy(mb, x, z) { box(mb, LOG, x - 0.06, x + 0.06, 0, 1.75, z - 0.06, z + 0.06); box(mb, LOG, x - 0.65, x + 0.65, 1.25, 1.35, z - 0.05, z + 0.05); box(mb, STRAW, x - 0.26, x + 0.26, 0.7, 1.45, z - 0.18, z + 0.18); box(mb, STRAW, x - 0.15, x + 0.15, 1.5, 1.85, z - 0.14, z + 0.14); }
function target(mb, x, z) { for (const dx of [-0.5, 0.45]) box(mb, A.timber, x + dx, x + dx + 0.06, 0, 1.7, z - 0.1, z - 0.04); box(mb, STRAW, x - 0.6, x + 0.6, 0.5, 1.7, z - 0.04, z + 0.16); box(mb, A.cloth, x - 0.38, x + 0.38, 0.72, 1.48, z + 0.16, z + 0.18); box(mb, A.dark, x - 0.13, x + 0.13, 0.97, 1.23, z + 0.18, z + 0.2); }
function fence(mb, [x0, x1, z0, z1]) {
  const post = (x, z) => box(mb, LOG, x - 0.09, x + 0.09, 0, 1.25, z - 0.09, z + 0.09);
  for (let x = x0; x <= x1 + 0.01; x += 2.5) { post(x, z0); if (Math.abs(x) > 1.6) post(x, z1); }
  for (let z = z0; z <= z1 + 0.01; z += 2.5) { post(x0, z); post(x1, z); }
  for (const y of [0.5, 1]) { box(mb, A.timber, x0, x1, y, y + 0.09, z0 - 0.04, z0 + 0.04); for (const x of [x0, x1]) box(mb, A.timber, x - 0.04, x + 0.04, y, y + 0.09, z0, z1); box(mb, A.timber, x0, -2.5, y, y + 0.09, z1 - 0.04, z1 + 0.04); box(mb, A.timber, 2.5, x1, y, y + 0.09, z1 - 0.04, z1 + 0.04); }
}
function training(mb, s, level) {
  const yard = [-10, 10, -7.5, 7.5];
  ground(mb, [-10.4, 10.4, -7.9, 7.9], A.sandstone);
  steps(mb, 7.9, 3);
  fence(mb, yard);
  for (const x of [-6.4, -2.2, 2.2, 6.4].slice(0, level >= 2 ? 4 : 3)) dummy(mb, x, 0);
  for (const x of level >= 2 ? [-7, -3.5, 3.5, 7] : [-3, 3]) target(mb, x, -6.6);
  rack(mb, -9.3, 4, 'z'); if (level >= 2) rack(mb, 9.2, 4, 'z');
  banner(mb, -3, 7.3); banner(mb, 2.6, 7.3);
  if (level >= 3) {   // the master's roof, and a ring to fight in
    for (const x of [-2.4, 2.3]) for (const z of [-6.2, -3]) box(mb, A.timber, x, x + 0.14, 0, 2.7, z, z + 0.14);
    gable(mb, s, [-2.6, 2.6, -6.4, -2.7], 2.7, 1.2, true, [0.2, 0.2]);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, x = Math.cos(a) * 2.6, z = 4.2 + Math.sin(a) * 2.2; box(mb, A.wallStone, x - 0.2, x + 0.2, 0, 0.35, z - 0.2, z + 0.2); }
  }
}
function stable(mb, s, level) {
  ground(mb, [-10.4, 10.4, -7.9, 7.9], A.sandstone);
  steps(mb, 7.9, 3);
  const wide = [0, 5, 7.6, 9.8][level], back = -7.4, front = -1.8;
  wall(mb, s, 'x', back, -wide - T, wide + T, 3, -1, []);
  for (const x of [-wide, wide]) wall(mb, s, 'z', x, back + T, front, 3, Math.sign(x), []);
  const stalls = level * 2 + 1;
  for (let i = 0; i <= stalls; i++) { const x = -wide + (2 * wide * i) / stalls; box(mb, A.timber, x - 0.1, x + 0.1, 0, 3, front - 0.1, front + 0.1); if (i && i < stalls) box(mb, A.timber, x - 0.05, x + 0.05, 0, 1.5, back + 0.2, front); }
  for (let i = 0; i < stalls; i++) { const x = -wide + (2 * wide * (i + 0.5)) / stalls; box(mb, A.timber, x - 0.7, x + 0.7, 0.7, 1, back + 0.2, back + 0.8); box(mb, STRAW, x - 0.6, x + 0.6, 1, 1.12, back + 0.25, back + 0.75); box(mb, STRAW, x - 0.8, x + 0.8, 0, 0.08, back + 0.9, front - 0.2); }
  lid(mb, [-wide - T, wide + T, back - T, front + T], 3);
  gable(mb, s, [-wide - T, wide + T, back - T, front + T], 3.12, 2, true, [0.4, 0.4]);
  fence(mb, [-10, 10, -1, 7.5]);
  box(mb, A.timber, -9, -6.6, 0, 0.7, 0.2, 1); box(mb, A.water, -8.9, -6.7, 0.6, 0.66, 0.3, 0.9);
  for (const [x, y] of [[8, 0], [8.9, 0], [8.4, 0.8]]) box(mb, STRAW, x, x + 0.8, y, y + 0.8, 0, 1.2);
}
function logs(mb, x, z, n, rows) { for (let r = 0; r < rows; r++) for (let i = 0; i < n - r; i++) box(mb, LOG, x - 1.7, x + 1.7, r * 0.42, r * 0.42 + 0.4, z + (i + r * 0.5) * 0.44, z + (i + r * 0.5) * 0.44 + 0.4); }
function lumber(mb, s, level) {
  ground(mb, [-8.4, 8.4, -6.4, 6.2], A.sandstone);
  steps(mb, 6.2, 3);
  for (const x of [-7.4, -2.2]) for (const z of [-5.8, -1.8]) box(mb, LOG, x - 0.12, x + 0.12, 0, 2.6, z - 0.12, z + 0.12);
  gable(mb, s, [-7.7, -1.9, -6.1, -1.5], 2.6, 1.3, true, [0.3, 0.3]);
  for (let i = 0; i < 4 + level * 2; i++) box(mb, A.timber, -6.8, -3, 0.1 + i * 0.12, 0.2 + i * 0.12, -5.2, -3.6);   // planks, dry under the roof
  logs(mb, 3.6, -5.6, 3 + level, 2 + Math.min(1, level - 1)); if (level >= 2) logs(mb, 6.4 - 0.2, 0.4, 3, 2); if (level >= 3) logs(mb, -5.6, 2.4, 4, 3);
  box(mb, LOG, 0.6, 1.3, 0, 0.7, 2.2, 2.9); box(mb, A.timber, 0.9, 0.97, 0.7, 1.5, 2.5, 2.57); box(mb, A.bronze, 0.75, 1.05, 1.3, 1.5, 2.48, 2.6);   // the block, an axe in it
  for (const x of [-0.6, 1.8]) { box(mb, A.timber, x, x + 0.1, 0, 1, -2.4, -2.3); box(mb, A.timber, x, x + 0.1, 0, 1, -1.5, -1.4); } box(mb, LOG, -1, 2.3, 1, 1.35, -2.1, -1.75);   // the saw horse
}
function fruitTree(mb, x, z, k) {
  box(mb, LOG, x - 0.14, x + 0.14, 0, 1.5, z - 0.14, z + 0.14);
  box(mb, A.leaves, x - 1.1, x + 1.1, 1.3, 2.7, z - 1.1, z + 1.1); box(mb, A.leaves, x - 0.7, x + 0.7, 2.7, 3.4, z - 0.7, z + 0.7);
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + k, r = 1.12, y = 1.5 + ((i * 37 + k * 13) % 10) / 9, dx = Math.cos(a), dz = Math.sin(a), m = Math.max(Math.abs(dx), Math.abs(dz)); const px = x + (dx / m) * r, pz = z + (dz / m) * r; box(mb, A.terracotta, px - 0.1, px + 0.1, y, y + 0.2, pz - 0.1, pz + 0.1); }
}
function orchard(mb, s, level) {
  ground(mb, [-9.4, 9.4, -7.9, 7.9], A.sandstone);
  steps(mb, 7.9, 3);
  fence(mb, [-9, 9, -7.5, 7.5]);
  const rows = level >= 2 ? [-5.8, -2.2] : [-4.6], cols = level >= 3 ? [-7, -3.5, 0, 3.5, 7] : [-6, -2, 2, 6];
  rows.forEach((z, j) => cols.forEach((x, i) => fruitTree(mb, x, z, i + j * 5)));
  for (const x of [5.6, 6.8]) { box(mb, A.timber, x, x + 0.9, 0, 0.6, 3.2, 4.1); box(mb, A.terracotta, x + 0.08, x + 0.82, 0.55, 0.72, 3.28, 4.02); }
  box(mb, A.timber, -6.6, -6.5, 0, 2.4, 0.6, 0.7); box(mb, A.timber, -6, -5.9, 0, 2.4, 0.6, 0.7); for (let y = 0.3; y < 2.3; y += 0.4) box(mb, A.timber, -6.6, -5.9, y, y + 0.06, 0.6, 0.7);   // the ladder
}
function mine(mb, s, level) {
  ground(mb, [-7.4, 7.4, -7.4, 7.2], A.wallStone);
  steps(mb, 7.2, 3);
  // the hill it goes into, stepped rock, and the timbered way in
  for (const [w, h, d] of [[6.8, 2.4, 0], [5.4, 3.8, 0.8], [3.6, 5, 1.7]]) { box(mb, A.rock, -w, -1.3, 0, h, -7.2 + d * 0.4, -1.4 - d); box(mb, A.rock, 1.3, w, 0, h, -7.2 + d * 0.4, -1.4 - d); box(mb, A.rock, -1.3, 1.3, 2.5, Math.max(2.6, h), -7.2 + d * 0.4, -1.4 - d); }
  box(mb, A.dark, -1.3, 1.3, 0, 2.5, -6.4, -6.2); box(mb, A.dark, -1.32, -1.28, 0, 2.5, -6.2, -2.2); box(mb, A.dark, 1.28, 1.32, 0, 2.5, -6.2, -2.2);
  for (const z of [-1.4, -3.2]) { for (const x of [-1.25, 1.05]) box(mb, LOG, x, x + 0.2, 0, 2.3, z, z + 0.2); box(mb, LOG, -1.5, 1.5, 2.2, 2.5, z, z + 0.25); }
  for (const x of [-0.5, 0.42]) box(mb, A.bronze, x, x + 0.08, 0, 0.08, -6, 5); for (let z = -5.6; z < 5; z += 0.9) box(mb, A.timber, -0.8, 0.8, 0, 0.04, z, z + 0.18);
  const cart = (z) => { box(mb, A.timber, -0.6, 0.6, 0.3, 1, z, z + 1.4); box(mb, A.rock, -0.5, 0.5, 0.95, 1.2, z + 0.1, z + 1.3); for (const x of [-0.66, 0.6]) for (const q of [0.2, 1]) box(mb, A.bronze, x, x + 0.06, 0.08, 0.4, z + q, z + q + 0.3); };
  cart(1.4); if (level >= 2) cart(3.6);
  for (let i = 0; i < 3 + level * 2; i++) { const x = 3.4 + (i % 3) * 0.9, z = 1.2 + Math.floor(i / 3) * 0.9; box(mb, i % 2 ? A.bronze : A.rock, x, x + 0.7, 0, 0.4 + (i % 2) * 0.2, z, z + 0.7); }
  if (level >= 3) { for (const x of [-6.6, -3.4]) for (const z of [0.6, 3.6]) box(mb, A.timber, x, x + 0.14, 0, 2.4, z, z + 0.14); gable(mb, s, [-6.8, -3.1, 0.4, 3.9], 2.4, 1.1, true, [0.2, 0.2]); box(mb, A.dark, -5.6, -4.4, 0, 0.9, 1.6, 2.6); }
}
const SHAPES = { barracks, training, stable, lumber, orchard, mine };
/** Not raised yet: the ground laid, the timber stacked, the frame going up. */
function works(mb, id) {
  const [x0, x1, z0, z1] = WORKS_LAND[id].map((v) => v * 0.72);
  ground(mb, [x0, x1, z0, z1], A.wallStone);
  for (const x of [x0 + 0.3, 0, x1 - 0.3]) for (const z of [z0 + 0.3, z1 - 0.3]) box(mb, LOG, x - 0.1, x + 0.1, 0, 3, z - 0.1, z + 0.1);
  for (const z of [z0 + 0.3, z1 - 0.3]) box(mb, A.timber, x0, x1, 2.9, 3.05, z - 0.08, z + 0.08);
  for (let i = 0; i < 4; i++) box(mb, A.timber, -2, 2, i * 0.2, i * 0.2 + 0.18, z1 - 2.6 + (i % 2) * 0.1, z1 - 1.6 - (i % 2) * 0.1);
  box(mb, A.wallStone, 3, 4.2, 0, 0.8, z1 - 2.4, z1 - 1.4);
}
export function buildWorksModel({ id, level, style = 1 }) {
  const mb = new MeshBuilder(), s = HOMESTEAD_STYLES[style] ?? HOMESTEAD_STYLES[1];
  if (!level) works(mb, id); else SHAPES[id](mb, s, level);
  return vanillaTexels(mb.build());
}
