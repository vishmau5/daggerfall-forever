// Daggerfall Ultimate - THE SHAPE OF A TOWN'S BARRACKS AND ITS TRAINING GROUND (systems/politics/townWorks.js their rules,
// scenes/townWorksHost.js stands them), made of the homestead's walls and roofs (world/homesteadModel.js).
// THE FRAME: metres, the floor at y 0, the front on +z; the foundation goes WORKS_FOOT_M down, so uneven ground is covered.
import { MeshBuilder } from './detStandIns.js';
import { CAPITAL_ART as A, art, dome, squareTower } from './capitalShapes.js';
import { vanillaTexels } from './capitalModels.js';
import { HOMESTEAD_STYLES, T, box, wall, win, door, gable, lid, rack } from './homesteadModel.js';

export const WORKS_FOOT_M = 4;
/** [x0, x1, z0, z1]: the ground each asks for. */
export const WORKS_LAND = Object.freeze({ barracks: Object.freeze([-12, 12, -9, 9]), training: Object.freeze([-11, 11, -9, 9]),
  stable: Object.freeze([-11, 11, -9, 9]), lumber: Object.freeze([-9, 9, -7, 7]), orchard: Object.freeze([-10, 10, -9, 9]), mine: Object.freeze([-8, 8, -8, 8]), hall: Object.freeze([-9.5, 9.5, -9, 9]) });
/** Where the town hall's table stands: its middle, and half its size. */
export const HALL_TABLE = Object.freeze({ at: Object.freeze([0, 0, -2.6]), half: Object.freeze([1.5, 0.75]), high: 1.15 });
/** Where its soldiers stand. */
export const WORKS_POSTS = Object.freeze({
  barracks: Object.freeze([[-2.4, 0, 6.2], [2.4, 0, 6.2], [7.5, 0, 6.6], [-7.5, 0, 6.6]]),
  training: Object.freeze([[-6.4, 0, 1.4], [-2.2, 0, 1.4], [2.2, 0, 1.4], [6.4, 0, 1.4], [-4.2, 0, 5.4], [4.2, 0, 5.4]]),
  stable: Object.freeze([[-6, 0, 3.6], [-1.5, 0, 4.6], [3.4, 0, 3.2], [7.4, 0, 4.8]]),   // its horses
  lumber: Object.freeze([[-1.2, 0, 3.4], [3.6, 0, 3]]),
  orchard: Object.freeze([[0, 0, 5.4], [-4.6, 0, 1.2]]),
  mine: Object.freeze([[-2.6, 0, 3.8], [3, 0, 4.6]]),
  hall: Object.freeze([[0, 0, -4.4]]),   // the clerk, behind the table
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
// ---- the training ground as each people builds it; all leave WORKS_POSTS.training free
/** A low wall round the yard with a way in at the front: [tex, height, merlons every so far]. */
function yardWall(mb, tex, h, teeth, [x0, x1, z0, z1], gap = 2.2) {
  const side = (ax0, ax1, az0, az1) => box(mb, tex, ax0, ax1, 0, h, az0, az1);
  side(x0, x1, z0, z0 + 0.5); side(x0, x0 + 0.5, z0 + 0.5, z1); side(x1 - 0.5, x1, z0 + 0.5, z1); side(x0 + 0.5, -gap, z1 - 0.5, z1); side(gap, x1 - 0.5, z1 - 0.5, z1);
  if (!teeth) return;
  for (let x = x0 + 0.1; x < x1 - 0.7; x += teeth) { box(mb, tex, x, x + 0.7, h, h + 0.55, z0, z0 + 0.5); if (x + 0.7 < -gap || x > gap) box(mb, tex, x, x + 0.7, h, h + 0.55, z1 - 0.5, z1); }
  for (let z = z0 + 1.2; z < z1 - 0.8; z += teeth) for (const x of [x0, x1 - 0.5]) box(mb, tex, x, x + 0.5, h, h + 0.55, z, z + 0.7);
}
/** A post with an arm that turns: a shield on one end, a sack on the other. */
function quintain(mb, x, z) { box(mb, LOG, x - 0.1, x + 0.1, 0, 2.1, z - 0.1, z + 0.1); box(mb, A.timber, x - 1.3, x + 1.3, 2.1, 2.22, z - 0.07, z + 0.07); box(mb, A.cloth, x - 1.4, x - 0.7, 1.3, 2.1, z - 0.1, z - 0.02); box(mb, STRAW, x + 1, x + 1.4, 1.35, 2.1, z - 0.2, z + 0.2); }
/** The Bretons': a castle bailey. The tilt runs down the middle, the wards are cast among the stones on the left. */
function tiltYard(mb, s, level) {
  const yard = [-10.4, 10.4, -7.9, 7.9];
  ground(mb, yard, A.mossStone);
  steps(mb, 7.9, 3);
  yardWall(mb, A.wallStone, level >= 2 ? 2.4 : 1.5, 1.5, yard);
  box(mb, A.timber, -8, 8, 0.25, 1.15, 3.32, 3.48); box(mb, A.cloth, -8, 8, 0.55, 1, 3.28, 3.52); for (let x = -8; x <= 8; x += 2) box(mb, LOG, x - 0.08, x + 0.08, 0, 1.3, 3.3, 3.5);   // the tilt
  quintain(mb, 8, -0.8); if (level >= 2) quintain(mb, 8, -3.6);
  for (const x of [-1.8, 1.4, 4.4].slice(0, level >= 2 ? 3 : 2)) dummy(mb, x, -1.2);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, x = -6.6 + Math.cos(a) * 1.9, z = -3.4 + Math.sin(a) * 1.9; box(mb, A.nordStone, x - 0.2, x + 0.2, 0, 1 + (i % 2) * 0.5, z - 0.2, z + 0.2); }   // the warding stones
  box(mb, A.water, -7.1, -6.1, 0, 0.12, -3.9, -2.9);
  rack(mb, 9.4, 3, 'z'); banner(mb, -2.9, 7.1, 5.4); banner(mb, 2.7, 7.1, 5.4);
  if (level >= 2) { for (let r = 0; r < 3; r++) box(mb, A.timber, -2.6, 6.2, r * 0.45, r * 0.45 + 0.12, -4.6 - r * 0.7, -3.9 - r * 0.7); for (const x of [-2.6, 6.1]) box(mb, LOG, x, x + 0.12, 0, 3, -7.2, -7.08); if (level === 2) { for (const x of [-2.6, 6.1]) box(mb, LOG, x, x + 0.12, 0, 2.6, -4.2, -4.08); gable(mb, s, [-2.8, 6.4, -7.3, -4], 2.8, 0.9, true, [0.2, 0.2]); } }   // seats for the ladies and the judges
  if (level >= 3) {   // the chapterhouse: the order's hall, over the seats, between two towers
    box(mb, A.wallStone, -3, 6.6, 2.9, 3.05, -7.9, -3.8); for (const x of [-3, 0, 3.2, 6.3]) box(mb, A.wallStone, x, x + 0.3, 0, 2.9, -4.1, -3.8);
    box(mb, A.wallStone, -3, 6.6, 3.05, 5.6, -7.9, -4.1); for (const x of [-1.8, 0.4, 2.6, 4.8]) box(mb, A.dark, x, x + 0.6, 3.7, 5, -4.12, -4.06);
    gable(mb, s, [-3.1, 6.7, -8, -4], 5.6, 2.2, true, [0.3, 0.3]);
    for (const x of [-9.2, 9.2]) squareTower(mb, x, -6.7, 2.4, 6.6, { roofH: 2.6, wall: art(A.wallStone), roof: art(A.blueSlate), foot: 0 });
    for (const x of [-0.6, 3.8]) box(mb, A.cloth, x, x + 0.8, 3.2, 5.2, -4.04, -4);
  }
}
/** The Crowns': the Hall of the Virtues of War. Sandstone, a pit of sand, and the Book in its niche. */
function virtuesHall(mb, s, level) {
  const yard = [-10.4, 10.4, -7.9, 7.9];
  ground(mb, yard, A.sandstone);
  steps(mb, 7.9, 3);
  yardWall(mb, A.sandstone, level >= 2 ? 2.8 : 1.8, 0, yard);
  for (const [x0, x1, z0, z1] of [[-3.6, 3.6, -1.6, -1.2], [-3.6, 3.6, 3, 3.4], [-3.6, -3.2, -1.2, 3], [3.2, 3.6, -1.2, 3]]) box(mb, A.terracotta, x0, x1, 0, 0.3, z0, z1);
  box(mb, A.ochre, -3.2, 3.2, 0, 0.06, -1.2, 3);   // the pit
  for (const x of [-7.6, 7.6].slice(0, level >= 2 ? 2 : 1)) { dummy(mb, x, -1.6); dummy(mb, x, 4.6); }
  for (const x of [-2.8, 2.4]) { box(mb, A.sandstone, x, x + 0.4, 0, 4.2, 7.1, 7.5); box(mb, A.bronze, x - 0.08, x + 0.48, 4.2, 4.5, 7.02, 7.58); }
  box(mb, A.sandstone, -2.8, 2.8, 4.5, 5, 7, 7.6);   // the gate
  // the niche of the Book of Circles
  box(mb, A.sandstone, -1.6, 1.6, 0, 0.5, -7.4, -5.4); box(mb, A.sandstone, -1.6, -1.1, 0.5, 2.8, -7.4, -6.6); box(mb, A.sandstone, 1.1, 1.6, 0.5, 2.8, -7.4, -6.6); box(mb, A.sandstone, -1.7, 1.7, 2.8, 3.2, -7.5, -6.5);
  box(mb, A.timber, -0.5, 0.5, 0.5, 1.3, -7.1, -6.7); box(mb, A.cloth, -0.4, 0.4, 1.3, 1.4, -7.1, -6.7);
  rack(mb, -9.4, 0.4, 'z'); if (level >= 2) rack(mb, 9.4, 0.4, 'z');
  if (level >= 2) {   // shade along both sides of the niche
    for (const x of [-9, -6.4, -3.8, 3.4, 6, 8.6]) box(mb, A.sandstone, x, x + 0.4, 0, 2.9, -4.4, -4);
    for (const [x0, x1] of [[-9.9, -3], [3, 9.9]]) { box(mb, A.sandstone, x0, x1, 2.9, 3.3, -7.9, -3.8); if (level === 2) box(mb, A.terracotta, x0 - 0.1, x1 + 0.1, 3.3, 3.42, -7.9, -3.7); }
  }
  if (level >= 3) {   // the academy's upper floor, and its dome
    box(mb, A.sandstone, -3, 3, 3.2, 3.5, -7.9, -3.8); for (const x of [-3, 2.6]) box(mb, A.sandstone, x, x + 0.4, 0, 3.2, -4.4, -4);
    box(mb, A.sandstone, -9.9, 9.9, 3.5, 5.6, -7.9, -4.6); for (let x = -8.6; x < 8.4; x += 2.4) box(mb, A.dark, x, x + 0.7, 4, 5, -4.62, -4.56);
    box(mb, A.terracotta, -10, 10, 5.6, 5.75, -7.95, -4.5);
    dome(mb, art(A.bronze), 0, 5.75, -6.25, 1.6, 1.7, { n: 12, rings: 5 });
    for (const x of [-8.6, 8.2]) box(mb, A.sandstone, x, x + 0.4, 5.75, 6.6, -5, -4.6);
  }
}
/** The Forebears': a naval garrison. A deck, a mast to climb, a boat on its stocks. */
function navalGarrison(mb, s, level) {
  const yard = [-10.4, 10.4, -7.9, 7.9];
  ground(mb, yard, A.timber);
  steps(mb, 7.9, 3);
  for (const [x, z] of [[-10.2, -7.7], [-5, -7.7], [0, -7.7], [5, -7.7], [10.2, -7.7], [-10.2, 7.7], [-3, 7.7], [3, 7.7], [10.2, 7.7], [-10.2, 0], [10.2, 0]]) box(mb, LOG, x - 0.18, x + 0.18, -1, 1.2, z - 0.18, z + 0.18);
  for (const y of [0.55, 1]) { box(mb, A.bark, -10.2, 10.2, y, y + 0.08, -7.74, -7.66); for (const x of [-10.24, 10.16]) box(mb, A.bark, x, x + 0.08, y, y + 0.08, -7.7, 7.7); }
  const tall = 7 + level; box(mb, LOG, -0.18, 0.18, 0, tall, -1.4, -1.04);   // the mast
  for (const [y, w] of [[tall * 0.5, 2.6], [tall * 0.8, 1.8]]) { box(mb, A.timber, -w, w, y, y + 0.16, -1.3, -1.14); box(mb, A.cloth, -w + 0.2, w - 0.2, y - 0.4, y, -1.28, -1.16); }
  for (const x of [-1.5, 1.4]) for (let y = 0.3; y < tall * 0.5; y += 0.5) box(mb, A.cane, Math.min(x, x * 0.55), Math.max(x, x * 0.55), y, y + 0.05, -1.24, -1.2);
  // a longboat on its stocks
  for (const [x0, x1, z0, z1] of [[-9, -4.2, -5.8, -5.6], [-9, -4.2, -3.8, -3.6]]) box(mb, A.timber, x0, x1, 0.6, 1.4, z0, z1);
  box(mb, A.timber, -9, -4.2, 0.5, 0.62, -5.6, -3.8); box(mb, A.timber, -9.2, -9, 0.6, 1.6, -5.8, -3.6); box(mb, A.timber, -4.2, -3.6, 0.7, 1.7, -5.3, -4.1);
  for (const x of [-8, -6.4, -5]) box(mb, A.bark, x, x + 0.3, 1.1, 1.2, -5.6, -3.8); for (const x of [-8.2, -5]) box(mb, LOG, x, x + 0.25, 0, 0.5, -5.9, -3.5);
  for (const x of level >= 2 ? [3, 5.4, 7.8] : [3.4, 6.8]) target(mb, x, -6.6);
  for (const [x, z] of [[8.4, 4.8], [9.1, 5.4], [8.3, 5.9], [-9, 5.2]]) { box(mb, A.bark, x - 0.32, x + 0.32, 0, 0.9, z - 0.32, z + 0.32); box(mb, A.bronze, x - 0.34, x + 0.34, 0.6, 0.68, z - 0.34, z + 0.34); }
  rack(mb, -9.6, 2, 'z'); if (level >= 2) rack(mb, 9.4, 1.6, 'z');
  if (level >= 2) { for (const x of [2.2, 9]) for (const z of [-4.8, -2.6]) box(mb, LOG, x, x + 0.16, 0, 2.6, z, z + 0.16); gable(mb, s, [2, 9.4, -5, -2.2], 2.6, 1, true, [0.2, 0.2]); }
  if (level >= 3) { squareTower(mb, -8.6, -6.2 + 8.2 - 0.2, 2.2, 7.4, { roofH: 0.6, wall: art(A.sandstone), roof: art(A.terracotta), foot: 0 }); box(mb, A.bronze, -8.9, -8.3, 8, 8.5, 1.5, 2.1); for (const x of [-9.7, -7.7]) box(mb, A.timber, x, x + 0.12, 7.4, 8.2, 0.7, 0.82); }   // the harbour light
}
const SCHOOLS = [null, tiltYard, virtuesHall, navalGarrison];
/** Every settlement's hall: one tall room with the ledger on its table, and a bell over it. */
function hall(mb, s) {
  ground(mb, [-9, 9, -8, 5.4], A.timber);
  steps(mb, 5.4, 3);
  house(mb, s, [-7.6, 7.6, -7, 1.8], 4, 3, [0]);
  for (const x of [-7.2, -3.4, 3.1, 6.9]) box(mb, LOG, x, x + 0.3, 0, 3.4, 4.6, 4.9);   // the porch
  box(mb, A.timber, -7.8, 7.8, 3.4, 3.55, 1.9, 5.2);
  const [tx, , tz] = HALL_TABLE.at, [hw, hd] = HALL_TABLE.half;
  box(mb, A.timber, tx - hw, tx + hw, 0.8, 0.92, tz - hd, tz + hd); for (const x of [tx - hw + 0.08, tx + hw - 0.2]) for (const z of [tz - hd + 0.08, tz + hd - 0.2]) box(mb, LOG, x, x + 0.12, 0, 0.8, z, z + 0.12);
  box(mb, A.bark, -0.5, 0.5, 0.92, 0.98, tz - 0.3, tz + 0.35); box(mb, A.cloth, -0.46, -0.02, 0.98, 1.03, tz - 0.26, tz + 0.31); box(mb, A.cloth, 0.02, 0.46, 0.98, 1.03, tz - 0.26, tz + 0.31);   // the ledger, open
  box(mb, A.bronze, 0.95, 1.07, 0.92, 1.2, tz - 0.1, tz + 0.02);
  for (const z of [-0.6, 0.5]) for (const x of [-5.6, 2.6]) { box(mb, A.timber, x, x + 3, 0.4, 0.5, z, z + 0.4); box(mb, LOG, x + 0.2, x + 0.35, 0, 0.4, z + 0.1, z + 0.3); box(mb, LOG, x + 2.65, x + 2.8, 0, 0.4, z + 0.1, z + 0.3); }
  for (const x of [-7.2, 6.7]) { box(mb, A.timber, x, x + 0.5, 0, 2.4, -6.4, -3.2); for (let y = 0.3; y < 2.2; y += 0.6) box(mb, A.bark, x + 0.05, x + 0.45, y, y + 0.34, -6.2, -3.4); }   // shelves of rolls
  box(mb, A.cloth, -1.6, 1.6, 1.7, 3.3, -6.86, -6.8);
  banner(mb, -4.6, 6.2, 5.6); banner(mb, 3.6, 6.2, 5.6);
  for (const x of [-0.9, 0.75]) for (const z of [-3.4, -1.9]) box(mb, LOG, x, x + 0.15, 6.4, 9, z, z + 0.15);   // the bell
  gable(mb, s, [-1.2, 1.2, -3.7, -1.5], 9, 1, true, [0.2, 0.2]); box(mb, A.bronze, -0.35, 0.35, 7.6, 8.4, -2.95, -2.25);
}
/** The engines and traps about a town (siegeLaw.js), facing +z; `up` a trap that is sprung. */
export function buildEngineModel({ id, up = false }) {
  const mb = new MeshBuilder(), wheel = (x, z) => { box(mb, LOG, x, x + 0.12, 0, 0.8, z - 0.28, z + 0.28); box(mb, LOG, x + 0.01, x + 0.11, 0.12, 0.68, z - 0.4, z + 0.4); };
  if (id === 'ballista') {
    for (const x of [-0.62, 0.5]) { wheel(x, -0.7); wheel(x, 0.6); } box(mb, A.timber, -0.5, 0.5, 0.45, 0.6, -1.1, 1); box(mb, LOG, -0.14, 0.14, 0.6, 1.15, -0.14, 0.14);
    box(mb, A.timber, -0.13, 0.13, 1.15, 1.3, -1.3, 1.3); box(mb, A.bronze, -0.04, 0.04, 1.3, 1.38, -0.9, 1.6);
    for (const m of [-1, 1]) for (let i = 0; i < 4; i++) { const x = m * (0.12 + i * 0.32); box(mb, LOG, Math.min(x, x + m * 0.34), Math.max(x, x + m * 0.34), 1.16, 1.3, 0.95 - i * 0.14, 1.12 - i * 0.14); }
  } else if (id === 'launcher') {
    for (const x of [-0.72, 0.58]) box(mb, LOG, x, x + 0.14, 0, 1.2, -0.1, 0.1); box(mb, A.timber, -0.9, 0.9, 0, 0.14, -0.7, 0.7);
    box(mb, A.timber, -0.7, 0.7, 0.8, 1.5, -0.6, 0.6); for (let i = 0; i < 5; i++) for (const y of [0.95, 1.25]) { box(mb, A.dark, -0.58 + i * 0.25, -0.46 + i * 0.25, y, y + 0.12, 0.6, 0.62); box(mb, A.bronze, -0.54 + i * 0.25, -0.5 + i * 0.25, y + 0.04, y + 0.08, 0.6, 0.8); }
  } else if (id === 'catapult') {
    for (const x of [-0.95, 0.82]) { wheel(x, -1); wheel(x, 1); box(mb, LOG, x, x + 0.14, 0.4, 0.62, -1.6, 1.6); box(mb, LOG, x, x + 0.14, 0.62, 2, 0.3, 0.5); }
    for (const z of [-1.5, 1.4]) box(mb, A.timber, -0.9, 0.9, 0.42, 0.58, z, z + 0.16); box(mb, LOG, -0.9, 0.9, 1.9, 2.08, 0.28, 0.5);
    for (let i = 0; i < 7; i++) box(mb, A.timber, -0.09, 0.09, 0.6 + i * 0.17, 0.78 + i * 0.17, -1.5 + i * 0.27, -1.2 + i * 0.27); box(mb, A.bark, -0.34, 0.34, 0.5, 0.68, -1.9, -1.4); box(mb, A.rock, -0.22, 0.22, 0.68, 1, -1.85, -1.45);
  } else if (id === 'spikes') {
    box(mb, A.bark, -0.9, 0.9, -0.1, 0.05, -0.9, 0.9); for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if ((i + j) % 2 === 0) box(mb, A.bronze, i * 0.25 - 0.03, i * 0.25 + 0.03, 0.05, up ? 0.85 : 0.1, j * 0.25 - 0.03, j * 0.25 + 0.03);
  } else if (id === 'fire') {
    box(mb, A.rock, -0.8, 0.8, -0.1, 0.06, -0.8, 0.8); box(mb, A.dark, -0.6, 0.6, 0.06, 0.09, -0.6, 0.6); for (const x of [-0.66, 0.5]) box(mb, A.terracotta, x, x + 0.16, 0.06, 0.24, -0.08, 0.08);
  } else if (id === 'bolt') { box(mb, LOG, -0.045, 0.045, -0.045, 0.045, -0.9, 0.7); box(mb, A.bronze, -0.08, 0.08, -0.08, 0.08, 0.7, 0.95); box(mb, A.cloth, -0.14, 0.14, -0.01, 0.01, -0.9, -0.6);
  } else if (id === 'shaft') { box(mb, A.cane, -0.018, 0.018, -0.018, 0.018, -0.45, 0.4); box(mb, A.bronze, -0.035, 0.035, -0.035, 0.035, 0.4, 0.5);
  } else box(mb, A.rock, -0.28, 0.28, -0.28, 0.28, -0.28, 0.28);
  return vanillaTexels(mb.build());
}
/** THE FORT (siegeLaw.js FORTS), of `m` 0 timber, 1 clay, 2 stone, 3 iron-bound stone, and what an army brings against it. The front on +z, 4 m wide, its foot in the ground. */
const FORT_FOOT = -4.5;
export function buildFortModel({ id, m = 0, open = false, broken = false }) {
  const mb = new MeshBuilder(), body = [A.timber, A.terracotta, A.wallStone, A.wallStone][m] ?? A.timber;
  const face = (x0, x1, y1, z0 = -0.3, z1 = 0.3) => {
    if (m === 0) { for (let x = x0; x < x1 - 0.01; x += 0.4) { const h = y1 + (Math.round(x / 0.4) & 1 ? 0.12 : 0); box(mb, LOG, x + 0.01, x + 0.39, FORT_FOOT, h, z0 + 0.12, z1 - 0.12); box(mb, LOG, x + 0.1, x + 0.3, h, h + 0.28, -0.08, 0.08); } for (const y of [0.7, 2.2]) if (y < y1) box(mb, A.timber, x0, x1, y, y + 0.16, z0, z0 + 0.12); } else {
      box(mb, body, x0, x1, FORT_FOOT, y1 - 0.5, z0, z1); for (let x = x0; x < x1 - 0.3; x += 1) box(mb, body, x, x + 0.55, y1 - 0.5, y1, z0, z1);
      if (m === 1) for (const y of [0.9, 1.9]) box(mb, A.timber, x0, x1, y, y + 0.12, z0 - 0.04, z1 + 0.04); if (m === 3) { for (const y of [0.4, 1.4, 2.4]) if (y < y1 - 0.3) box(mb, A.dark, x0, x1, y, y + 0.2, z0 - 0.05, z1 + 0.05); for (let x = x0 + 0.5; x < x1; x += 1) for (const y of [0.45, 1.45, 2.45]) if (y < y1 - 0.3) box(mb, A.bronze, x, x + 0.08, y + 0.05, y + 0.13, z0 - 0.08, z1 + 0.08); }
    }
  };
  if (id === 'ram') {
    for (const x of [-0.95, 0.83]) for (const z of [-1.3, 1]) { box(mb, LOG, x, x + 0.12, 0, 0.8, z - 0.28, z + 0.28); box(mb, LOG, x + 0.01, x + 0.11, 0.12, 0.68, z - 0.4, z + 0.4); }
    for (const x of [-0.8, 0.68]) { box(mb, A.timber, x, x + 0.12, 0.4, 2.1, -1.7, -1.55); box(mb, A.timber, x, x + 0.12, 0.4, 2.1, 1.4, 1.55); box(mb, A.timber, x, x + 0.12, 0.42, 0.58, -1.9, 1.7); }
    box(mb, LOG, -0.2, 0.2, 0.95, 1.35, -2.2, 2.1); box(mb, A.dark, -0.26, 0.26, 0.9, 1.4, 2.1, 2.55); for (const z of [-1.2, 1]) box(mb, A.cane, -0.03, 0.03, 1.35, 2.1, z, z + 0.06);
    for (let i = 0; i < 5; i++) for (const k of [-1, 1]) box(mb, A.bark, Math.min(k * (i * 0.22), k * (i * 0.22 + 0.26)), Math.max(k * (i * 0.22), k * (i * 0.22 + 0.26)), 2.55 - i * 0.1, 2.65 - i * 0.1, -2, 1.9);
  } else if (id === 'ladder') { for (let i = 0; i < 12; i++) { const y = i * 0.34, z = 0.1 + i * 0.1; for (const x of [-0.36, 0.28]) box(mb, LOG, x, x + 0.08, y, y + 0.36, z, z + 0.12); box(mb, A.timber, -0.3, 0.3, y + 0.14, y + 0.2, z + 0.02, z + 0.1); }
  } else if (id === 'mound') { for (const [r, y] of [[1.3, 0.18], [1, 0.34], [0.65, 0.5]]) { box(mb, A.bark, -r, r, -0.3, y, -r * 0.7, r * 0.7); box(mb, A.bark, -r * 0.7, r * 0.7, -0.3, y, -r, r); } box(mb, A.dark, -0.55, 0.55, 0.5, 0.52, -0.1, 0.5); box(mb, LOG, 0.9, 0.96, 0, 1.2, -0.5, -0.44);
  } else if (broken) { const rnd = (i) => ((i * 7919) % 100) / 100, wide = id === 'tower' ? 1.6 : 2; for (let i = 0; i < 14; i++) { const x = (rnd(i + 1) * 2 - 1) * wide, z = (rnd(i + 31) - 0.5) * 2.2, h = 0.15 + rnd(i + 61) * 0.45, w = 0.2 + rnd(i + 91) * 0.3; box(mb, m ? body : LOG, x - w, x + w, -0.4, h, z - w * 0.6, z + w * 0.6); } } else if (id === 'wall') face(-2, 2, 3.2);
  else if (id === 'gate') {
    face(-2, -1.3, 3.6, -0.4, 0.4); face(1.3, 2, 3.6, -0.4, 0.4); box(mb, m ? body : LOG, -2, 2, 2.9, 3.4, -0.4, 0.4);
    const leaf = (x0, x1, z0, z1) => { box(mb, A.timber, x0, x1, 0.05, 2.9, z0, z1); for (const y of [0.5, 1.5, 2.5]) box(mb, m === 3 ? A.dark : A.bronze, x0 - 0.02, x1 + 0.02, y, y + 0.12, z0 - 0.03, z1 + 0.03); };
    if (open) { leaf(-1.3, -1.18, -1.4, -0.1); leaf(1.18, 1.3, -1.4, -0.1); } else { leaf(-1.3, -0.02, -0.08, 0.08); leaf(0.02, 1.3, -0.08, 0.08); }
  } else if (id === 'tower') {
    if (m === 0) { for (const x of [-1.4, 1.16]) for (const z of [-1.4, 1.16]) box(mb, LOG, x, x + 0.24, FORT_FOOT, 5.6, z, z + 0.24); for (const y of [1.4, 3]) for (const z of [-1.36, 1.24]) box(mb, A.timber, -1.4, 1.4, y, y + 0.14, z, z + 0.12); box(mb, A.timber, -1.4, 1.4, FORT_FOOT, 1.2, -1.2, 1.2); } else box(mb, body, -1.45, 1.45, FORT_FOOT, 4.4, -1.45, 1.45);
    box(mb, A.timber, -1.6, 1.6, 4.4, 4.55, -1.6, 1.6); for (const [x0, x1, z0, z1] of [[-1.6, 1.6, -1.6, -1.45], [-1.6, 1.6, 1.45, 1.6], [-1.6, -1.45, -1.6, 1.6], [1.45, 1.6, -1.6, 1.6]]) box(mb, m ? body : A.timber, x0, x1, 4.55, 5.35, z0, z1);
    if (m === 3) for (const y of [0.6, 2, 3.4]) box(mb, A.dark, -1.5, 1.5, y, y + 0.2, -1.5, 1.5); for (let i = 0; i < 4; i++) box(mb, A.bark, -1.7 + i * 0.42, 1.7 - i * 0.42, 6.5 + i * 0.28, 6.8 + i * 0.28, -1.7 + i * 0.42, 1.7 - i * 0.42); for (const x of [-1.5, 1.38]) for (const z of [-1.5, 1.38]) box(mb, LOG, x, x + 0.12, 5.3, 6.55, z, z + 0.12);
  }
  return vanillaTexels(mb.build());
}
const SHAPES = { hall, barracks, training, stable, lumber, orchard, mine };
/** Not raised yet: the ground laid, the timber stacked, the frame going up. */
function works(mb, id) {
  const [x0, x1, z0, z1] = WORKS_LAND[id].map((v) => v * 0.72);
  ground(mb, [x0, x1, z0, z1], A.wallStone);
  for (const x of [x0 + 0.3, 0, x1 - 0.3]) for (const z of [z0 + 0.3, z1 - 0.3]) box(mb, LOG, x - 0.1, x + 0.1, 0, 3, z - 0.1, z + 0.1);
  for (const z of [z0 + 0.3, z1 - 0.3]) box(mb, A.timber, x0, x1, 2.9, 3.05, z - 0.08, z + 0.08);
  for (let i = 0; i < 4; i++) box(mb, A.timber, -2, 2, i * 0.2, i * 0.2 + 0.18, z1 - 2.6 + (i % 2) * 0.1, z1 - 1.6 - (i % 2) * 0.1);
  box(mb, A.wallStone, 3, 4.2, 0, 0.8, z1 - 2.4, z1 - 1.4);
}
/** `look`: the training ground as a people builds it, 1 Breton, 2 the Crowns', 3 the Forebears'; 0 the plain one. */
export function buildWorksModel({ id, level, style = 1, look = 0 }) {
  if (look >= 2) style = 2;
  const mb = new MeshBuilder(), s = HOMESTEAD_STYLES[style] ?? HOMESTEAD_STYLES[1];
  if (!level) works(mb, id); else ((id === 'training' && SCHOOLS[look]) || SHAPES[id])(mb, s, level);
  return vanillaTexels(mb.build());
}
