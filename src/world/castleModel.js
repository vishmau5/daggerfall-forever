// Daggerfall Ultimate - THE LORD'S CASTLE'S SHAPE (systems/gear/homestead.js stands it, systems/gear/lordship.js is its law): a
// stone platform, a keep with a throne room below and the lord's chamber above, curtain walls and a gate, corner towers,
// barracks and a chapel, baked whole into one model a configuration as the homestead's house is (world/homesteadModel.js,
// whose walls, roofs and furniture-setting these are).
//
// THE FRAME: the homestead's - metres, the courtyard at y 0, the gate on +z. The platform goes CASTLE_FOOT_M down.
import { MeshBuilder } from './detStandIns.js';
import { CAPITAL_ART as A, art, crenels, squareTower } from './capitalShapes.js';
import { vanillaTexels } from './capitalModels.js';
import { T, box, wall, win, gable, lid, against, stand, placed, hearthRing, rack, mergeByPicture } from './homesteadModel.js';

export const CASTLE_FOOT_M = 6;
export const CASTLE_PARTS = Object.freeze(['keep', 'walls', 'towers', 'barracks', 'chapel']);
/** The parts that are rooms, and so are furnished: their floors [x0, x1, z0, z1] and the height of their walls. */
export const CASTLE_ROOMS = Object.freeze({
  keep: Object.freeze({ r: Object.freeze([-9, 9, -23, -9]), h: 8.8 }),
  barracks: Object.freeze({ r: Object.freeze([11, 18, -7, 5]), h: 3.2 }),
  chapel: Object.freeze({ r: Object.freeze([-16, -10, -7, 5]), h: 4.2 }),
});
export const CASTLE_STYLES = Object.freeze([
  Object.freeze({ out: A.nordStone, inn: A.wallStone, roof: A.blueSlate }),
  Object.freeze({ out: A.wallStone, inn: A.timber, roof: A.roof }),
  Object.freeze({ out: A.sandstone, inn: A.ochre, roof: A.terracotta }),
]);
/** The platform, and the land the castle may come to cover. */
const PLATFORM = Object.freeze([-20, 20, -26, 16]);
export const CASTLE_LAND = Object.freeze([-22, 22, -28, 18]);
export const CASTLE_CLEAR_Z = 27;
export const CHAMBER_Y = 4.6;
export const WALL_Y = 6;
export const CASTLE_BENCH_AT = Object.freeze([6.5, 11.5]);
export const THRONE_AT = Object.freeze([0, 0.4, -22.1]);
/** Where the garrison stands, once its barracks are furnished. */
export const GUARD_POSTS = Object.freeze([Object.freeze([-2.6, 0, 11.8]), Object.freeze([2.6, 0, 11.8]), Object.freeze([-1.9, 0, -7.6]), Object.freeze([1.9, 0, -7.6])]);
const GATE = 1.8, THICK = 1.4, STAIR_X = -7.1, STAIR_TOP = -17, STEP = 0.28;

const inRoom = (id, w, at, room, y = 0) => ({ ...against(id, w, at, room, y), r: CASTLE_ROOMS[room].r });
export const CASTLE_FURNITURE = Object.freeze({
  keep: [stand(41121, 4.6, -18.6, 90), stand(41106, 3.4, -18.6, 90), stand(41106, 5.8, -18.6, 90), inRoom(41019, 'n', 6, 'keep'), inRoom(41028, 'n', -5.6, 'keep'),
    inRoom(41002, 'n', 3, 'keep', CHAMBER_Y), inRoom(41004, 'n', -2, 'keep', CHAMBER_Y), inRoom(41019, 'e', -14, 'keep', CHAMBER_Y), inRoom(41033, 'n', 6.4, 'keep', CHAMBER_Y), stand(41108, 2, -12.5, 0, CHAMBER_Y), stand(41100, 2, -13.4, 0, CHAMBER_Y)],
  barracks: [inRoom(41001, 'n', 13, 'barracks'), inRoom(41001, 'n', 16, 'barracks'), inRoom(41001, 's', 13, 'barracks'), inRoom(41001, 's', 16, 'barracks'), stand(41109, 14.6, -1, 90)],
  chapel: [stand(41105, -13.6, -0.6), stand(41105, -13.6, 1), stand(41105, -13.6, 2.6), inRoom(41020, 'n', -15, 'chapel'), inRoom(41020, 'n', -11, 'chapel')],
});
export const CASTLE_BEDS = Object.freeze({ keep: [[3, CHAMBER_Y, -21.8]], barracks: [[13, 0, -6], [16, 0, -6]] });
export const CASTLE_FIRES = Object.freeze({ keep: [6.8, 0.2, -12.4] });
/** Placed gear a furnishing brings: [x, z, floor]. */
export const CASTLE_GEAR = Object.freeze({
  keep: { chest: [[8, -15.6], [8, -10.2, CHAMBER_Y]], lantern: [[-3.4, -21.8], [3.4, -21.8], [-1, -10, CHAMBER_Y]] },
  barracks: { chest: [[17.3, -3], [17.3, 1]], lantern: [[11.7, 1.4]] },
  chapel: { lantern: [[-15.4, 4.4], [-10.6, 4.4]] },
});

/** Merlons along a wall's outer edge, `along` 'x' or 'z' from a to b at `at`. */
function battlement(mb, tex, along, a, b, at, y) {
  for (let u = a + 0.7; u + 1.2 <= b; u += 2.3) {
    if (along === 'x') box(mb, tex, u, u + 1.2, y, y + 1.2, at - 0.25, at + 0.25); else box(mb, tex, at - 0.25, at + 0.25, y, y + 1.2, u, u + 1.2);
  }
}
function platform(mb) {
  const [x0, x1, z0, z1] = PLATFORM, F = CASTLE_FOOT_M;
  box(mb, A.wallStone, x0, x1, -F, 0, z0, z1);
  box(mb, A.wallStone, -GATE, GATE, -F, 0, z1, z1 + 1.2);
  for (let i = 1; i < F / 0.25; i++) box(mb, A.wallStone, -GATE, GATE, -F, -i * 0.25, z1 + 1.2 + (i - 1) * 0.32, z1 + 1.2 + i * 0.32);
  const [bx, bz] = CASTLE_BENCH_AT;   // the drafting table
  for (const dx of [-0.65, 0.65]) for (const dz of [-0.35, 0.35]) box(mb, A.timber, bx + dx - 0.05, bx + dx + 0.05, 0, 0.82, bz + dz - 0.05, bz + dz + 0.05);
  box(mb, A.timber, bx - 0.8, bx + 0.8, 0.82, 0.9, bz - 0.45, bz + 0.45);
  box(mb, A.hide, bx - 0.45, bx + 0.35, 0.9, 0.915, bz - 0.28, bz + 0.28);
}
function keep(mb, s, furnished) {
  const { r: [x0, x1, z0, z1], h } = CASTLE_ROOMS.keep, up = (c) => win(c, 1, CHAMBER_Y + 1.1, CHAMBER_Y + 2.5), Y = CHAMBER_Y;
  wall(mb, s, 'x', z1, x0 - T, x1 + T, h, 1, [win(-6, 0.9, 1.4, 2.8), up(-3), { c: 0, w: 2, y0: 0, y1: 2.8 }, up(3), win(6, 0.9, 1.4, 2.8)]);
  wall(mb, s, 'x', z0, x0 - T, x1 + T, h, -1, [up(-5), up(0.2), up(6.6)]);
  wall(mb, s, 'z', x0, z0 + T, z1 - T, h, -1, [win(-20.4, 0.9, 1.4, 2.8), up(-18.4)]);
  wall(mb, s, 'z', x1, z0 + T, z1 - T, h, 1, [win(-20.6, 0.9, 1.4, 2.8), up(-17), win(-14.6, 0.9, 1.4, 2.8), up(-11.4)]);
  for (const side of [-1, 1]) box(mb, A.timber, side * 1.03 - 0.03, side * 1.03 + 0.03, 0.02, 2.75, z1 - T - 1, z1 - T);   // the doors' two leaves, standing open
  // the chamber's floor, open over the stair along the west wall, and its rail
  box(mb, A.timber, STAIR_X, x1 - T, Y - 0.16, Y, z0 + T, z1 - T);
  box(mb, A.timber, x0 + T, STAIR_X, Y - 0.16, Y, z0 + T, STAIR_TOP);
  const n = 23;
  for (let i = 0; i < n; i++) box(mb, A.wallStone, x0 + T, STAIR_X, 0, ((i + 1) * Y) / n, STAIR_TOP + (n - 1 - i) * STEP, STAIR_TOP + (n - i) * STEP);
  box(mb, A.timber, STAIR_X, STAIR_X + 0.1, Y + 0.9, Y + 1, STAIR_TOP, z1 - T);
  for (let z = STAIR_TOP; z < z1 - T - 0.1; z += 0.6) box(mb, A.timber, STAIR_X + 0.015, STAIR_X + 0.085, Y, Y + 0.9, z, z + 0.07);
  for (const x of [-4, 4]) for (const z of [-20.6, -11.4]) box(mb, A.marble, x - 0.3, x + 0.3, 0, Y - 0.16, z - 0.3, z + 0.3);
  lid(mb, [x0 - T, x1 + T, z0 - T, z1 + T], h);
  crenels(mb, art(s.out), (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 + 0.6, z1 - z0 + 0.6, h + 0.12);
  if (!furnished) return;
  const [tx, , tz] = THRONE_AT;   // the dais, the throne, the carpet up to it, the banners without
  box(mb, A.marble, tx - 2.2, tx + 2.2, 0, 0.2, z0 + T, tz + 1.9);
  box(mb, A.marble, tx - 1.6, tx + 1.6, 0.2, 0.4, z0 + T, tz + 1.3);
  box(mb, A.gold, tx - 0.5, tx + 0.5, 0.4, 0.85, tz - 0.4, tz + 0.35);
  box(mb, A.cloth, tx - 0.4, tx + 0.4, 0.85, 0.92, tz - 0.3, tz + 0.33);
  box(mb, A.gold, tx - 0.55, tx + 0.55, 0.4, 2.3, tz - 0.6, tz - 0.4);
  for (const side of [-1, 1]) box(mb, A.gold, tx + side * 0.5 - 0.07, tx + side * 0.5 + 0.07, 0.85, 1.12, tz - 0.4, tz + 0.35);
  box(mb, A.cloth, tx - 0.9, tx + 0.9, 0, 0.02, tz + 1.9, z1 - T);
  for (const side of [-1, 1]) box(mb, A.cloth, side * 1.75 - 0.45, side * 1.75 + 0.45, 1.6, 4.4, z1 + T, z1 + T + 0.05);
  hearthRing(mb, CASTLE_FIRES.keep[0], CASTLE_FIRES.keep[2]);
}
function curtain(mb, s) {
  const [x0, x1, z0, z1] = PLATFORM, Y = WALL_Y, W = s.out;
  box(mb, W, x0, x0 + THICK, 0, Y, z0, z1);
  box(mb, W, x1 - THICK, x1, 0, Y, z0, z1);
  box(mb, W, x0 + THICK, x1 - THICK, 0, Y, z0, z0 + THICK);
  for (const side of [-1, 1]) {
    const [a, b] = side < 0 ? [x0 + THICK, -GATE] : [GATE, x1 - THICK];
    box(mb, W, a, b, 0, Y, z1 - THICK, z1);
    const [g, o] = side < 0 ? [-GATE - 2.8, -GATE] : [GATE, GATE + 2.8];   // the gate's flanking tower
    box(mb, W, g, o, 0, Y + 2, z1 - THICK - 0.6, z1 + 0.8);
    crenels(mb, art(W), (g + o) / 2, z1 - THICK / 2 + 0.1, 2.8, THICK + 1.4, Y + 2, { pitch: 1.3, mw: 0.7, mh: 0.9 });
  }
  box(mb, W, -GATE, GATE, 3.8, Y, z1 - THICK, z1);
  battlement(mb, W, 'z', z0, z1, x0 + 0.25, Y);
  battlement(mb, W, 'z', z0, z1, x1 - 0.25, Y);
  battlement(mb, W, 'x', x0, x1, z0 + 0.25, Y);
  battlement(mb, W, 'x', x0, x1, z1 - 0.25, Y);
  // the west wall's walk: planks out from its top, on posts, and the stair up to it
  box(mb, A.timber, x0 + THICK, x0 + THICK + 1.2, Y - 0.16, Y, z0 + THICK, -4);
  for (let z = -22; z < -4; z += 4.4) box(mb, A.timber, x0 + THICK + 1, x0 + THICK + 1.16, 0, Y - 0.16, z, z + 0.16);
  const n = 30;
  for (let i = 0; i < n; i++) box(mb, A.wallStone, x0 + THICK, x0 + THICK + 1.2, 0, ((i + 1) * Y) / n, -4 + (n - 1 - i) * STEP, -4 + (n - i) * STEP);
}
/** A building of the courtyard, its door on the side that looks at the middle. */
function lodge(mb, s, room) {
  const { r: [x0, x1, z0, z1], h } = CASTLE_ROOMS[room], east = x0 > 0, mid = (z0 + z1) / 2, tall = room === 'chapel';
  const pane = (c) => win(c, tall ? 0.8 : 1, 1.1, tall ? 3.2 : 2.2), way = { c: mid, w: 1.5, y0: 0, y1: 2.4 };
  wall(mb, s, 'x', z0, x0 - T, x1 + T, h, -1, [pane((x0 + x1) / 2)]);
  wall(mb, s, 'x', z1, x0 - T, x1 + T, h, 1, [pane((x0 + x1) / 2)]);
  wall(mb, s, 'z', x0, z0 + T, z1 - T, h, -1, east ? [pane(mid - 3.6), way, pane(mid + 3.6)] : [pane(mid - 3.6), pane(mid + 3.6)]);
  wall(mb, s, 'z', x1, z0 + T, z1 - T, h, 1, east ? [] : [pane(mid - 3.6), way, pane(mid + 3.6)]);
  lid(mb, [x0 - T, x1 + T, z0 - T, z1 + T], h);
  gable(mb, { ...s }, [x0 - T, x1 + T, z0 - T, z1 + T], h + 0.12, tall ? 4 : 2, false, [0.2, 0.2]);
}

export const castleFurnished = (c) => Object.keys(CASTLE_ROOMS).filter((r) => c.parts.includes(r) && (c.fur ?? []).includes(r));
export const castleNeeds = (c) => [...new Set(castleFurnished(c).flatMap((r) => CASTLE_FURNITURE[r].map((f) => f.id)))];
/** The castle of a configuration `{ parts, fur, style }` (no part built: the platform, its steps and the drafting table). */
export function buildCastleModel(c, ctx = null) {
  const s = CASTLE_STYLES[c.style] ?? CASTLE_STYLES[0], mb = new MeshBuilder(), rooms = castleFurnished(c), has = (p) => c.parts.includes(p);
  platform(mb);
  if (has('keep')) keep(mb, s, rooms.includes('keep'));
  if (has('walls')) curtain(mb, s);
  if (has('towers')) for (const x of [-19.3, 19.3]) for (const z of [-25.3, 15.3]) squareTower(mb, x, z, 5, 10, { roofH: 5, wall: art(s.out), roof: art(s.roof), foot: -CASTLE_FOOT_M });
  for (const r of ['barracks', 'chapel']) if (has(r)) lodge(mb, s, r);
  if (rooms.includes('barracks')) for (const z of [-3.4, 1.4]) rack(mb, 11.5, z, 'z');
  if (rooms.includes('chapel')) { box(mb, A.marble, -14.2, -11.8, 0, 1, -6, -5.2); box(mb, A.cloth, -13.4, -12.6, 1, 1.03, -6.02, -5.18); }
  const models = [vanillaTexels(mb.build())];
  for (const r of rooms) for (const f of CASTLE_FURNITURE[r]) {
    const m = ctx?.classicModel?.(f.id);
    if (m?.positions?.length) models.push(placed(m, f));
  }
  return mergeByPicture(models);
}
