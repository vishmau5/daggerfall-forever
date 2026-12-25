// Daggerfall Ultimate - THE HOMESTEAD'S SHAPE: the house the player builds on their own land (systems/gear/homestead.js), baked
// whole into one model a configuration (world/customModels.js), so a manor is one mesh and a few pictures to the renderer.
// The walls, floors and roofs are the port's own boxes in the capitals' pictures (world/capitalShapes.js); the furniture is
// Daggerfall's own, read out of the player's ARCH3D as the model is built.
//
// THE FRAME: metres, y up, the ground floor at y 0, the small house's middle the origin and its front door on +z. Behind it
// (-z) the main hall, and against the hall a west, a north and an east wing. A stone foundation goes FOOT_M down, so the
// house stands on a slope; the front steps go as far.
import { MeshBuilder } from './detStandIns.js';
import { CAPITAL_ART, art } from './capitalShapes.js';
import { vanillaTexels } from './capitalModels.js';
import { FURNITURE } from './interior/fabricInteriorKit.js';

export const FOOT_M = 4.5;
export const T = 0.15;   // half a wall's thickness: its outer skin's, and its inner's
const A = CAPITAL_ART;
/** The looks a house may wear: walls outside, walls inside, roof. */
export const HOMESTEAD_STYLES = Object.freeze([
  Object.freeze({ out: A.timber, inn: A.wallStone, roof: A.blueSlate }),
  Object.freeze({ out: A.nordStone, inn: A.timber, roof: A.roof }),
  Object.freeze({ out: A.sandstone, inn: A.ochre, roof: A.terracotta }),
]);
/** The rooms' floors: [x0, x1, z0, z1] and the height of their walls. */
export const HOMESTEAD_ROOMS = Object.freeze({
  small: Object.freeze({ r: Object.freeze([-4, 4, -3.2, 3.2]), h: 3 }),
  hall: Object.freeze({ r: Object.freeze([-6.4, 6.4, -15.2, -3.2]), h: 6.4 }),
  west: Object.freeze({ r: Object.freeze([-14.4, -6.4, -16.1, -8.1]), h: 3.2 }),
  north: Object.freeze({ r: Object.freeze([-4, 4, -23.2, -15.2]), h: 3.2 }),
  east: Object.freeze({ r: Object.freeze([6.4, 14.4, -16.1, -8.1]), h: 3.2 }),
});
/** The three wings and what each may be - one of its three, as chosen. */
export const HOMESTEAD_WINGS = Object.freeze({
  west: Object.freeze(['bedrooms', 'tower', 'greenhouse']),
  north: Object.freeze(['trophyRoom', 'alchemyLab', 'storeroom']),
  east: Object.freeze(['library', 'armory', 'kitchen']),
});
/** The land the whole house may come to cover, its front steps among it. */
export const HOMESTEAD_LAND = Object.freeze([-15, 15, -23.8, 5]);
export const GALLERY_Y = 3.4;
const GALLERY_Z = -9;
const DOOR = Object.freeze({ w: 1.4, y0: 0, y1: 2.3 });
/** The drafting table's middle, in the small house (on the bare foundation before it). */
export const BENCH_AT = Object.freeze([-2.7, 2.2]);

export const box = (mb, tex, x0, x1, y0, y1, z0, z1) => mb.box(art(tex), [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [x1 - x0, y1 - y0, z1 - z0]);

/** One wall from `a` to `b` along `axis` at `at`, `out` the way its outer face looks (+1 / -1), its openings left out. */
export function wall(mb, s, axis, at, a, b, h, out, openings = []) {
  const slab = (tex, u0, u1, y0, y1, w0, w1) => {
    if (u1 - u0 < 1e-4 || y1 - y0 < 1e-4) return;
    if (axis === 'x') box(mb, tex, u0, u1, y0, y1, w0, w1); else box(mb, tex, w0, w1, y0, y1, u0, u1);
  };
  const both = (u0, u1, y0, y1) => {
    slab(s.out, u0, u1, y0, y1, Math.min(at, at + T * out), Math.max(at, at + T * out));
    slab(s.inn, u0, u1, y0, y1, Math.min(at, at - T * out), Math.max(at, at - T * out));
  };
  let u = a;
  for (const o of [...openings].sort((p, q) => p.c - q.c)) {
    const l = o.c - o.w / 2, r = o.c + o.w / 2;
    both(u, l, 0, h);
    both(l, r, 0, o.y0);
    both(l, r, o.y1, h);
    if (o.y0 > 0) {   // a window: its bars
      slab(A.timber, o.c - 0.03, o.c + 0.03, o.y0, o.y1, at - 0.04, at + 0.04);
      slab(A.timber, l, r, (o.y0 + o.y1) / 2 - 0.03, (o.y0 + o.y1) / 2 + 0.03, at - 0.035, at + 0.035);
    }
    u = r;
  }
  both(u, b, 0, h);
}
export const win = (c, w = 1, y0 = 1.1, y1 = 2.2) => ({ c, w, y0, y1 });
export const door = (c) => ({ c, ...DOOR });

/** A pitched roof over [x0, x1, z0, z1] from y0, seen from under its eaves too; `past` how far it runs past each ridge end. */
export function gable(mb, s, [x0, x1, z0, z1], y0, rise, alongX, past) {
  const [u0, u1, v0, v1] = alongX ? [x0, x1, z0, z1] : [z0, z1, x0, x1];
  const P = (u, y, v) => (alongX ? [u, y, v] : [v, y, u]);
  const mid = (v0 + v1) / 2, half = (v1 - v0) / 2, over = 0.5, drop = (rise * over) / half;
  const a = u0 - past[0], b = u1 + past[1], l = Math.hypot(rise, half);
  for (const side of [-1, 1]) {
    const e = mid + side * (half + over);
    const n = alongX ? [0, half / l, (side * rise) / l] : [(side * rise) / l, half / l, 0];
    mb.sheet(art(s.roof), P(a, y0 - drop, e), P(b, y0 - drop, e), P(b, y0 + rise, mid), P(a, y0 + rise, mid), n);
  }
  for (const [u, k] of [[u0, -1], [u1, 1]]) {
    const n = alongX ? [k, 0, 0] : [0, 0, k];
    mb.tri(art(s.out), P(u, y0, v0), P(u, y0, v1), P(u, y0 + rise, mid), n);
  }
}
/** The ceiling's slab over a room, out over its walls. */
export const lid = (mb, [x0, x1, z0, z1], y) => box(mb, A.timber, x0, x1, y, y + 0.12, z0, z1);
function foundation(mb, [x0, x1, z0, z1]) {
  box(mb, A.wallStone, x0, x1, -FOOT_M, -0.12, z0, z1);
  box(mb, A.timber, x0, x1, -0.12, 0, z0, z1);
}

/** The house's front steps, down as far as the foundation: the ground covers the ones it does not need. */
function steps(mb, z) {
  box(mb, A.wallStone, -1.3, 1.3, -FOOT_M, 0, z, z + 1.2);
  const n = Math.round(FOOT_M / 0.25);
  for (let i = 1; i < n; i++) box(mb, A.wallStone, -1.3, 1.3, -FOOT_M, -i * 0.25, z + 1.2 + (i - 1) * 0.32, z + 1.2 + i * 0.32);
}
/** A door leaf standing open against the wall inside the jamb. */
const leaf = (mb, x, z, dz) => box(mb, A.timber, x - 0.03, x + 0.03, 0.02, 2.25, Math.min(z, z + dz), Math.max(z, z + dz));

function shell(mb, c, s) {
  const small = HOMESTEAD_ROOMS.small, [x0, x1, z0, z1] = small.r;
  foundation(mb, [x0 - T, x1 + T, c.hall ? z0 + T : z0 - T, z1 + T]);
  steps(mb, z1 + T);
  // the drafting table: a board on four legs, its plans on it
  const [bx, bz] = BENCH_AT;
  for (const dx of [-0.65, 0.65]) for (const dz of [-0.35, 0.35]) box(mb, A.timber, bx + dx - 0.05, bx + dx + 0.05, 0, 0.82, bz + dz - 0.05, bz + dz + 0.05);
  box(mb, A.timber, bx - 0.8, bx + 0.8, 0.82, 0.9, bz - 0.45, bz + 0.45);
  box(mb, A.hide, bx - 0.45, bx + 0.35, 0.9, 0.915, bz - 0.28, bz + 0.28);
  if (c.small) {
    wall(mb, s, 'x', z1, x0 - T, x1 + T, small.h, 1, [win(-2.4), door(0), win(2.4)]);
    leaf(mb, 0.74, z1 - T, -1.3);
    const back = z0 + T;
    wall(mb, s, 'z', x0, back, z1 - T, small.h, -1, [win(0)]);
    wall(mb, s, 'z', x1, back, z1 - T, small.h, 1, [win(0)]);
    if (!c.hall) wall(mb, s, 'x', z0, x0 - T, x1 + T, small.h, -1, [win(-2), win(2)]);
    lid(mb, [x0 - 0.4, x1 + 0.4, c.hall ? z0 + T : z0 - 0.4, z1 + 0.4], small.h);
    gable(mb, s, [x0 - T, x1 + T, c.hall ? z0 + T : z0 - T, z1 + T], small.h + 0.12, 2.4, false, [c.hall ? 0 : 0.5, 0.5]);
  }
  if (c.hall) {
    const { r: [hx0, hx1, hz0, hz1], h } = HOMESTEAD_ROOMS.hall, mz = -12.1, up = (at) => win(at, 1, 4.3, 5.5);
    foundation(mb, [hx0 - T, hx1 + T, hz0 - T, hz1 + T]);
    wall(mb, s, 'x', hz1, hx0 - T, hx1 + T, h, 1, [door(0), win(-5.2, 0.9), win(5.2, 0.9)]);
    wall(mb, s, 'x', hz0, hx0 - T, hx1 + T, h, -1, c.north ? [door(0), up(-4.6), up(5.2)] : [up(-4.6), up(5.2)]);
    wall(mb, s, 'z', hx0, hz0 + T, hz1 - T, h, -1, c.west ? [door(mz), up(-6)] : [win(mz), up(-6)]);
    wall(mb, s, 'z', hx1, hz0 + T, hz1 - T, h, 1, c.east ? [door(mz), win(-6)] : [win(mz), win(-6)]);
    // the gallery over the hall's far half, its posts and its rail, and the stair up to it along the west wall
    box(mb, A.timber, hx0 + T, hx1 - T, GALLERY_Y - 0.16, GALLERY_Y, hz0 + T, GALLERY_Z);
    for (const x of [-2.2, 2.2, 5.6]) box(mb, A.timber, x - 0.12, x + 0.12, 0, GALLERY_Y - 0.16, GALLERY_Z - 0.3, GALLERY_Z - 0.06);
    box(mb, A.timber, -4.6, hx1 - T, GALLERY_Y + 0.9, GALLERY_Y + 1, GALLERY_Z - 0.1, GALLERY_Z);
    for (let x = -4.55; x < hx1 - T; x += 0.54) box(mb, A.timber, x, x + 0.07, GALLERY_Y, GALLERY_Y + 0.9, GALLERY_Z - 0.085, GALLERY_Z - 0.015);
    for (let i = 0; i < 17; i++) box(mb, A.timber, hx0 + T, -4.7, 0, ((i + 1) * GALLERY_Y) / 17, GALLERY_Z + (16 - i) * 0.28, GALLERY_Z + (17 - i) * 0.28);
    lid(mb, [hx0 - 0.4, hx1 + 0.4, hz0 - 0.4, hz1 + 0.4], h);
    gable(mb, s, [hx0 - T, hx1 + T, hz0 - T, hz1 + T], h + 0.12, 3.8, true, [0.5, 0.5]);
    for (const w of ['west', 'north', 'east']) if (c[w]) wing(mb, s, w, c[w]);
  }
}

function wing(mb, s, side, kind) {
  const [x0, x1, z0, z1] = HOMESTEAD_ROOMS[side].r, tower = kind === 'tower', glass = kind === 'greenhouse';
  const h = tower ? 6.2 : HOMESTEAD_ROOMS[side].h;
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  const lights = (m) => (glass ? [win(m - 2.5, 1.8, 0.7, 2.7), win(m, 1.8, 0.7, 2.7), win(m + 2.5, 1.8, 0.7, 2.7)] : [win(m - 2), win(m + 2)]);
  // the wall it shares is the hall's: a wing brings its other three
  const [a, b, c, d] = [side === 'east' ? x0 + T : x0 - T, side === 'west' ? x1 - T : x1 + T, z0 - T, side === 'north' ? z1 - T : z1 + T];
  foundation(mb, [a, b, c, d]);
  wall(mb, s, 'x', z0, a, b, h, -1, lights(mx));
  if (side !== 'north') wall(mb, s, 'x', z1, a, b, h, 1, lights(mx));
  if (side !== 'east') wall(mb, s, 'z', x0, z0 + T, side === 'north' ? d : z1 - T, h, -1, lights(mz));
  if (side !== 'west') wall(mb, s, 'z', x1, z0 + T, side === 'north' ? d : z1 - T, h, 1, lights(mz));
  const o = 0.4;
  lid(mb, [side === 'east' ? a : a - o + T, side === 'west' ? b : b + o - T, c - o + T, side === 'north' ? d : d + o - T], tower ? 3.4 : h);
  if (tower) lid(mb, [a, b, c, d], h);
  const alongX = side !== 'north';
  gable(mb, s, [a, b, c, d], h + 0.12, tower ? 4.6 : 2.2, alongX, side === 'west' ? [0.5, 0] : side === 'east' ? [0, 0.5] : [0.5, 0]);
}

// ── THE FURNITURE ───────────────────────────────────────────────────────────────────────────────────────────────────
/** A piece's turn (degrees) that puts its back to a wall: 'n' the room's -z wall, 's' +z, 'w' -x, 'e' +x. */
const FACE = Object.freeze({ n: 0, w: 90, s: 180, e: -90 });
const BACK = Object.freeze({ '-z': 0, '+z': 180, '-x': -90 });
export const against = (id, w, at, room, y = 0) => ({ id, wall: w, at, room, y, turn: FACE[w] + (BACK[FURNITURE[id]?.[5] ?? '-z'] ?? 0) });
export const stand = (id, x, z, turn = 0, y = 0) => ({ id, x, z, turn, y });
/** What each room is furnished with, of Daggerfall's own models. */
export const HOMESTEAD_FURNITURE = Object.freeze({
  small: [against(41000, 'e', -1.7, 'small'), against(41003, 'w', -1.9, 'small'), stand(41108, 2.3, 1.7), stand(41100, 2.3, 0.75), against(41032, 'w', 1.1, 'small')],
  hall: [stand(41121, 2.4, -12), stand(41106, 2.4, -11), stand(41106, 2.4, -13), against(41019, 'n', 4.4, 'hall'), against(41019, 'n', -4.4, 'hall'), against(41003, 'e', -4.5, 'hall'),
    against(41002, 'n', 3.4, 'hall', GALLERY_Y), against(41004, 'n', -1.2, 'hall', GALLERY_Y), against(41033, 'n', 5.4, 'hall', GALLERY_Y)],
  bedrooms: [against(41000, 'n', -12.4, 'west'), against(41000, 'n', -8.6, 'west'), against(41001, 's', -12.4, 'west'), against(41003, 's', -9, 'west'), against(41033, 'n', -10.5, 'west'), against(41007, 'w', -12.1, 'west')],
  tower: [against(41019, 'n', -10.4, 'west'), against(41019, 's', -10.4, 'west'), against(41031, 'w', -12.1, 'west'), stand(41109, -10.6, -12.1, 90), stand(41020, -8.6, -14.4)],
  greenhouse: [against(41822, 'n', -13.4, 'west'), against(41811, 's', -13.6, 'west')],
  trophyRoom: [stand(41020, -2, -18), stand(41020, 2, -18), stand(41020, -2, -21), stand(41020, 2, -21), against(41028, 'n', 0, 'north')],
  alchemyLab: [against(41042, 'w', -19.2, 'north'), against(41040, 'n', 0, 'north'), stand(41109, 1, -19.2, 90), against(41126, 'e', -17, 'north')],
  storeroom: [against(41832, 'n', -2.8, 'north'), against(41832, 'n', 2.8, 'north'), against(41822, 'e', -18.2, 'north'), against(41822, 'w', -18.2, 'north'), against(41827, 'e', -19.4, 'north')],
  library: [against(41019, 'n', 8.6, 'east'), against(41019, 'n', 12, 'east'), against(41019, 's', 8.6, 'east'), against(41019, 's', 12, 'east'), against(41018, 'e', -12.1, 'east'), stand(41108, 10.4, -12.1, 90), stand(41100, 9.3, -12.1, 90), stand(41020, 12.4, -12.1)],
  armory: [against(41048, 'n', 10.4, 'east'), against(41028, 's', 9, 'east'), against(41832, 's', 12.8, 'east'), stand(41126, 9.6, -12.1, 90)],
  kitchen: [against(41032, 'n', 8.2, 'east'), against(41036, 'n', 9.6, 'east'), against(41032, 's', 8.2, 'east'), stand(41112, 10, -12.1, 90), against(41822, 'n', 13, 'east')],
});
/** Where a night may be slept, once its room is furnished: [x, floor, z]. */
export const HOMESTEAD_BEDS = Object.freeze({
  small: [[2.8, 0, -1.7]], hall: [[3.4, GALLERY_Y, -14]], bedrooms: [[-12.4, 0, -14.8], [-8.6, 0, -14.8], [-12.4, 0, -9.4]],
});
/** The fires a furnished room keeps: [x, floor, z]. */
export const HOMESTEAD_FIRES = Object.freeze({ hall: [2.6, 0.2, -6.4], kitchen: [13.4, 0.2, -10] });
/** The pieces of placed gear a furnishing brings, by its name (systems/gear/homestead.js gives each its template): [x, z]. */
export const HOMESTEAD_GEAR = Object.freeze({
  small: { chest: [[3.4, 2.7]], lantern: [[-2.5, -2.7]] },
  hall: { lantern: [[5.8, -9.6], [-3, -3.8]] },
  storeroom: { chest: [[-1.2, -22.6], [0, -22.6], [1.2, -22.6]] },
  greenhouse: { plot: [[-13, -10], [-10.5, -9.6], [-13, -12.6], [-10.5, -14.6]] },
  garden: { plot: [[5.5, 4.2], [7.7, 4.2], [5.5, 6.4], [7.7, 6.4]] },
});

/** A hearth at (x, z): a ring of stone and its logs. */
export function hearthRing(mb, x, z) {
  for (const [dx, dz, w, d] of [[0, 0.6, 1.5, 0.3], [0, -0.6, 1.5, 0.3], [0.6, 0, 0.3, 0.9], [-0.6, 0, 0.3, 0.9]]) box(mb, A.wallStone, x + dx - w / 2, x + dx + w / 2, 0, 0.35, z + dz - d / 2, z + dz + d / 2);
  box(mb, A.bark, x - 0.4, x + 0.4, 0, 0.12, z - 0.22, z - 0.06);
  box(mb, A.bark, x - 0.4, x + 0.4, 0, 0.12, z + 0.06, z + 0.22);
}
/** A weapon rack at (x, z), along `ax`. */
export function rack(mb, x, z, ax) {
  const R = (u0, u1, y0, y1, w0, w1, tex) => (ax === 'z' ? box(mb, tex, x + w0, x + w1, y0, y1, z + u0, z + u1) : box(mb, tex, x + u0, x + u1, y0, y1, z + w0, z + w1));
  for (const y of [0.5, 1.3]) R(-0.9, 0.9, y, y + 0.08, -0.05, 0.05, A.timber);
  for (const u of [-0.9, 0.84]) R(u, u + 0.06, 0, 1.5, -0.06, 0.06, A.timber);
  for (let i = 0; i < 5; i++) { const u = -0.65 + i * 0.32; R(u, u + 0.05, 0.1, 1.75, 0.05, 0.08, A.bronze); }
}
function props(mb, room) {
  if (HOMESTEAD_FIRES[room]) hearthRing(mb, HOMESTEAD_FIRES[room][0], HOMESTEAD_FIRES[room][2]);
  if (room === 'armory') for (const z of [-14, -12.1, -10.2]) rack(mb, 13.9, z, 'z');   // the weapon racks, on the outer wall
  if (room === 'trophyRoom') for (const x of [-3.5, 3.5]) rack(mb, x, -19.2, 'z');
}

const EMPTY = Object.freeze([]);
/** The rooms of a configuration whose furniture stands: 'small', 'hall', and each wing by its kind. */
export const furnishedRooms = (c) => ['small', 'hall', c.west, c.north, c.east].filter((r) => r && (c.fur ?? EMPTY).includes(r));
/** The classic models a configuration reads (customModels.js `needs`). */
export const homesteadNeeds = (c) => [...new Set(furnishedRooms(c).flatMap((r) => (HOMESTEAD_FURNITURE[r] ?? []).map((f) => f.id)))];

/** A classic model turned about y, its foot on `y`, standing at its place or with its back against its wall. */
export function placed(m, f) {
  const a = (f.turn * Math.PI) / 180, cs = Math.cos(a), sn = Math.sin(a), n = m.positions.length;
  const positions = new Float32Array(n), normals = new Float32Array(n);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < n; i += 3) {
    const [x, y, z] = [m.positions[i], m.positions[i + 1], m.positions[i + 2]];
    positions[i] = cs * x + sn * z; positions[i + 1] = y; positions[i + 2] = -sn * x + cs * z;
    normals[i] = cs * m.normals[i] + sn * m.normals[i + 2]; normals[i + 1] = m.normals[i + 1]; normals[i + 2] = -sn * m.normals[i] + cs * m.normals[i + 2];
    for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], positions[i + k]); hi[k] = Math.max(hi[k], positions[i + k]); }
  }
  let x = f.x, z = f.z;
  if (f.wall) {
    const [x0, x1, z0, z1] = f.r ?? HOMESTEAD_ROOMS[f.room].r, g = T + 0.02;
    const w = (hi[0] - lo[0]) / 2, d = (hi[2] - lo[2]) / 2;
    [x, z] = f.wall === 'n' ? [f.at, z0 + g + d] : f.wall === 's' ? [f.at, z1 - g - d] : f.wall === 'w' ? [x0 + g + w, f.at] : [x1 - g - w, f.at];
  }
  const by = [x - (lo[0] + hi[0]) / 2, f.y - lo[1], z - (lo[2] + hi[2]) / 2];
  for (let i = 0; i < n; i++) positions[i] += by[i % 3];
  return { ...m, positions, normals };
}
/** Many models as one, a sub-mesh a picture. */
export function mergeByPicture(models) {
  let nv = 0, ni = 0;
  const by = new Map();
  for (const m of models) {
    for (const sm of m.subMeshes) {
      const k = `${sm.textureArchive}_${sm.textureRecord}`;
      if (!by.has(k)) by.set(k, []);
      by.get(k).push([m, sm, nv]);
      ni += sm.primitiveCount * 3;
    }
    nv += m.positions.length / 3;
  }
  const out = { positions: new Float32Array(nv * 3), normals: new Float32Array(nv * 3), uvs: new Float32Array(nv * 2), indices: new Uint32Array(ni), subMeshes: [], doors: [] };
  let v = 0, i = 0;
  for (const m of models) { out.positions.set(m.positions, v * 3); out.normals.set(m.normals, v * 3); out.uvs.set(m.uvs, v * 2); v += m.positions.length / 3; }
  for (const list of by.values()) {
    const start = i;
    for (const [m, sm, base] of list) for (let k = 0; k < sm.primitiveCount * 3; k++) out.indices[i++] = m.indices[sm.startIndex + k] + base;
    out.subMeshes.push({ textureArchive: list[0][1].textureArchive, textureRecord: list[0][1].textureRecord, startIndex: start, primitiveCount: (i - start) / 3 });
  }
  return out;
}

/** The house of a configuration `{ small, hall, west, north, east, fur, style }` (none built: the bare foundation, its steps
 *  and its drafting table). `ctx.classicModel(id)` reads Daggerfall's own; one the player's files lack is left out. */
export function buildHomesteadModel(c, ctx = null) {
  const s = HOMESTEAD_STYLES[c.style] ?? HOMESTEAD_STYLES[0], mb = new MeshBuilder();
  shell(mb, c, s);
  const rooms = furnishedRooms(c);
  for (const r of rooms) props(mb, r);
  const models = [vanillaTexels(mb.build())];
  for (const r of rooms) for (const f of HOMESTEAD_FURNITURE[r] ?? []) {
    const m = ctx?.classicModel?.(f.id);
    if (m?.positions?.length) models.push(placed(m, f));
  }
  return mergeByPicture(models);
}
