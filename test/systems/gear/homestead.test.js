// HOMESTEADS (src/systems/gear/homestead.js, src/world/homesteadModel.js): the house walks - every configuration a sound mesh,
// its steps, doors and stair climbed by the player's own motor through the player's own collider - and its law: what is
// offered, what it costs and from where, the steward's days, the save, and the land.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Collider } from '../../../src/player/collider.js';
import { PlayerMotor } from '../../../src/player/motor.js';
import {
  buildHomesteadModel, homesteadNeeds, HOMESTEAD_WINGS, HOMESTEAD_FURNITURE, HOMESTEAD_STYLES, HOMESTEAD_ROOMS, GALLERY_Y,
} from '../../../src/world/homesteadModel.js';
import { FURNITURE } from '../../../src/world/interior/fabricInteriorKit.js';
import {
  createHomesteadHost, homesteads, homesteadWork, stewardGathers, goldFor, materialHeld, turned, unturned, underRoof,
  LAND_PRICE, HOMESTEAD_COST, MATERIAL_GOLD, STEWARD_DAY, PILE_MAX, HOMESTEAD_VENDOR,
} from '../../../src/systems/gear/homestead.js';
import { gearEntries } from '../../../src/systems/gear/placeGear.js';
import { modSaveRecords, restoreModSaveRecords, newGameModSaveRecords } from '../../../src/systems/modSaveData.js';
import { mintMaterialItem } from '../../../src/systems/professions/profItems.js';
import { FEATURES, checkFeature } from '../../../src/systems/features.js';
import { whereIs } from '../../../src/ui/settings/settingsMap.js';
import { clearLandIn } from '../../../src/scenes/treeHost.js';
import { FELLED } from '../../../src/ai/cover.js';

/** Stand-ins for ARCH3D's furniture: a box of each piece's own measure (fabricInteriorKit.js), about its middle. */
const classicModel = (id) => {
  const f = FURNITURE[id];
  if (!f) return null;
  const [x0, x1, z0, z1, h] = f.slice(0, 5).map((v) => v * 0.025), P = [];
  for (const y of [-h / 2, h / 2]) for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) P.push(x, y, z);
  const indices = [0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7, 4, 5, 6, 4, 6, 7, 0, 2, 1, 0, 3, 2];
  return { positions: Float32Array.from(P), normals: new Float32Array(P.length).fill(0.577), uvs: new Float32Array(16), indices: Uint32Array.from(indices), subMeshes: [{ textureArchive: 90, textureRecord: id % 7, startIndex: 0, primitiveCount: 12 }] };
};
const wingsets = [];
for (const west of [null, ...HOMESTEAD_WINGS.west]) for (const north of [null, ...HOMESTEAD_WINGS.north]) for (const east of [null, ...HOMESTEAD_WINGS.east]) wingsets.push({ west, north, east });
const full = (c) => ({ style: 0, small: true, hall: true, fur: ['small', 'hall', c.west, c.north, c.east].filter(Boolean), ...c });

test('HOMESTEAD: every configuration is a sound mesh of few pictures, and every piece it is furnished with is one the kit measures', () => {
  for (const [room, list] of Object.entries(HOMESTEAD_FURNITURE)) for (const f of list) assert.ok(FURNITURE[f.id], `${room}: ${f.id}`);
  const all = [{ small: false, fur: [] }, { small: true, fur: [] }, { small: true, fur: ['small'] }, ...wingsets.map(full)];
  for (const c of all) for (const style of c === all[0] ? HOMESTEAD_STYLES.keys() : [0]) {
    const m = buildHomesteadModel({ ...c, style }, { classicModel });
    const at = JSON.stringify(c);
    for (const k of ['positions', 'normals', 'uvs']) assert.ok(m[k].every(Number.isFinite), `${at} ${k}`);
    assert.ok(m.indices.every((i) => i < m.positions.length / 3), at);
    assert.equal(m.subMeshes.reduce((n, s) => n + s.primitiveCount * 3, 0), m.indices.length, at);
    assert.ok(m.subMeshes.length <= 20, `${at}: ${m.subMeshes.length} pictures`);
    assert.ok(m.indices.length / 3 < 9000, `${at}: ${m.indices.length / 3} triangles`);
  }
  assert.ok(buildHomesteadModel(full(wingsets[63])).positions.length > 0, 'and it stands with none of the classic models at hand');
  assert.deepEqual(homesteadNeeds({ fur: [] }), []);
});

/** The house in a real collider, its floor `up` over flat ground, and a player who walks to each point in turn. */
function walkIn(c, up = 1.4) {
  const m = buildHomesteadModel(c, { classicModel });
  const col = new Collider(() => -up);
  col.addMesh('homestead:1', m.positions, m.indices, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]));
  const player = new PlayerMotor(col);
  player.spawn(0, -up, 12);
  return {
    player,
    to(x, z, say) {
      for (let i = 0; i < 1200; i++) {
        const dx = x - player.pos[0], dz = z - player.pos[2];
        if (Math.hypot(dx, dz) < 0.25) return player.pos;
        player.update(1 / 60, { forward: 1, strafe: 0, fwd: 1, right: 0 }, Math.atan2(dx, dz));
      }
      assert.fail(`${say}: stopped at ${[...player.pos].map((v) => v.toFixed(2))} on the way to ${x}, ${z}`);
    },
  };
}
const level = (p, y, say) => assert.ok(Math.abs(p[1] - y) < 0.15, `${say}: stands at ${p[1].toFixed(2)}, not ${y}`);

test('HOMESTEAD: the player walks up the steps, in at the door, through the hall, up the stair to the gallery and into every wing', () => {
  for (const c of wingsets.filter((w) => w.west && w.north && w.east)) {
    const w = walkIn(full(c)), at = Object.values(c).join('/');
    level(w.to(0, 0, `${at} the door`), 0, 'the small house');
    level(w.to(0, -4.6, `${at} the hall door`), 0, 'the hall');
    level(w.to(-3.4, -5, `${at} the hall`), 0, 'the hall');
    w.to(-3.6, -12.1, `${at} under the gallery`);
    level(w.to(-8, -12.1, `${at} the west door`), 0, c.west);
    w.to(-3.6, -12.1, `${at} back west`);
    w.to(-1.4, -14.2, `${at} by the north wall`);
    w.to(0, -14.3, `${at} before the north door`);
    level(w.to(0, -16.6, `${at} the north door`), 0, c.north);
    w.to(0, -14.3, `${at} back north`);
    w.to(-1.4, -13.9, `${at} round the table`);
    w.to(-1, -10, `${at} round the table`);
    w.to(5.5, -10.2, `${at} the hall's east`);
    w.to(5.5, -12.1, `${at} before the east door`);
    level(w.to(7.8, -12.1, `${at} the east door`), 0, c.east);
  }
  const s = walkIn(full(wingsets.at(-1)));
  s.to(0, 0, 'in'); s.to(0, -4, 'hall'); s.to(-3.2, -3.9, 'to the stair'); s.to(-5.5, -3.85, 'the stair foot');
  level(s.to(-5.5, -9.8, 'the stair'), GALLERY_Y, 'the gallery');
  level(s.to(0, -11, 'the gallery'), GALLERY_Y, 'the gallery');
});

test('HOMESTEAD: a wall is a wall - no way out of the hall where no wing was built', () => {
  const w = walkIn({ style: 0, small: true, hall: true, fur: [] });
  w.to(0, 0, 'in'); w.to(0, -5, 'hall'); w.to(0, -12.1, 'hall');
  for (const yaw of [Math.PI / 2, -Math.PI / 2, Math.PI]) {
    w.player.spawn(0, 0, -12.1);
    for (let i = 0; i < 500; i++) w.player.update(1 / 60, { forward: 1, strafe: 0, fwd: 1, right: 0 }, yaw);
    const { r } = HOMESTEAD_ROOMS.hall, p = w.player.pos;
    assert.ok(p[0] > r[0] && p[0] < r[1] && p[2] > r[2] && p[2] < r[3], `left the hall at ${[...p]}`);
  }
});

/** A host on flat ground `y` high, the scene's frame the natives'. */
function rig({ gold = 100000, y = () => 10, where = {}, items = [] } = {}) {
  newGameModSaveRecords();
  const said = [], entity = { goldPieces: gold, items, level: 5 }, cam = { feet: [0, 10, 0], yaw: 0 }, state = { minutes: 0, lifted: null };
  const cpuModels = new Map();
  const host = createHomesteadHost({
    host: {
      toNatives: (p) => [p[0] * 40, p[1], p[2] * 40], fromNatives: (n) => [n[0] / 40, n[1], n[2] / 40],
      collider: () => state.col, landOk: () => state.ok !== false, liftPlayer: (f) => { state.lifted = f; },
      meshes: { cpuModels, getGpuMesh: async (id) => { const m = buildHomesteadModel({ style: 0, fur: [], small: true }); cpuModels.set(id, m); return { id }; } },
    },
    camera: () => cam, place: () => where, say: (l) => said.push(l), entity, advanceMinutes: (n) => { state.minutes += n; },
  });
  state.col = new Collider(y);
  return { host, said, entity, cam, state };
}

test('HOMESTEAD: the land - bought once for its price, facing the player, and never on a slope, in a town, by a road or by another', () => {
  const r = rig();
  const h = r.host.claim();
  assert.ok(h);
  assert.equal(r.entity.goldPieces, 100000 - LAND_PRICE);
  assert.deepEqual(turned(h.yaw, 0, 1).map((v) => v + 0), [0, -1], 'its door looks back at the player');
  assert.equal(r.host.claim(), null, 'not on its own ground');
  assert.equal(r.entity.goldPieces, 100000 - LAND_PRICE);
  for (const o of [{ y: (x) => 10 + x * 0.3 }, { where: { inTown: true } }, { where: { inWater: true } }, { gold: 10 }]) {
    const b = rig(o);
    assert.equal(b.host.claim(), null);
    assert.equal(homesteads().length, 0);
    assert.equal(b.entity.goldPieces, o.gold ?? 100000);
  }
  const road = rig(); road.state.ok = false;
  assert.equal(road.host.claim(), null);
  for (const yaw of [0, 90, 180, 270]) assert.deepEqual(unturned(yaw, ...turned(yaw, 3, 7)).map(Math.round), [3, 7]);
});

test('HOMESTEAD: a part is paid from the pile, then the pack, then gold - and gold is only spent on the second press', () => {
  const items = [mintMaterialItem('plank:oak'), mintMaterialItem('stone:rough')];
  items[0].stackCount = 15; items[1].stackCount = 50;
  const r = rig({ items }), h = r.host.claim(), gold = r.entity.goldPieces;
  h.pile.timber = 2;
  const w = homesteadWork(h);
  assert.deepEqual(w.map((x) => x.part), ['small']);
  assert.equal(materialHeld(h, r.entity, 'timber'), 17);
  const due = 3 * MATERIAL_GOLD.timber + 4 * MATERIAL_GOLD.iron;
  assert.equal(goldFor(h, r.entity, w[0].cost), due);
  assert.equal(r.host.work(h, w[0]), false);
  assert.equal(r.entity.goldPieces, gold, 'the first press names the price');
  assert.equal(h.small, false);
  assert.equal(r.host.work(h, w[0]), true);
  assert.equal(r.entity.goldPieces, gold - due);
  assert.equal(h.pile.timber, 0);
  assert.deepEqual(r.entity.items.map((i) => [i.templateIndex, i.stackCount]), [[673, 30]]);
  const poor = rig({ gold: LAND_PRICE }), p = poor.host.claim();
  assert.equal(poor.host.work(p, homesteadWork(p)[0]), false);
  assert.equal(poor.host.work(p, homesteadWork(p)[0]), false);
  assert.equal(p.small, false, 'no gold, no house');
});

test('HOMESTEAD: the work offered in its order, one wing of three a side, its chests and plots laid as placed gear', () => {
  const r = rig(), h = r.host.claim();
  const buy = (part, act = 'build') => { const w = homesteadWork(h).find((x) => x.part === part && x.do === act); assert.ok(w, `${act} ${part} is offered`); if (!r.host.work(h, w)) assert.ok(r.host.work(h, w)); };
  buy('small'); buy('small', 'furnish');
  assert.equal(gearEntries().length, 2);
  assert.ok(!homesteadWork(h).some((w) => w.wing));
  buy('hall'); buy('greenhouse'); buy('storeroom'); buy('kitchen');
  assert.ok(!homesteadWork(h).some((w) => w.wing));
  buy('hall', 'furnish'); buy('greenhouse', 'furnish'); buy('storeroom', 'furnish'); buy('kitchen', 'furnish'); buy('garden');
  assert.deepEqual(homesteadWork(h), []);
  assert.equal(gearEntries().filter((e) => e.farm).length, 8);
  assert.equal(gearEntries().filter((e) => e.t === 5880).length, 4);
  assert.equal(r.host.leave(h), false, 'never while the player\'s things stand on it');
  assert.equal(homesteads().length, 1);
  const saved = JSON.parse(JSON.stringify(modSaveRecords()));
  newGameModSaveRecords();
  assert.equal(homesteads().length, 0);
  restoreModSaveRecords(saved);
  assert.deepEqual(saved[HOMESTEAD_VENDOR].homes, JSON.parse(JSON.stringify(homesteads())));
  assert.equal(homesteads()[0].west, 'greenhouse');
  assert.ok(underRoof(homesteads()[0], 0, 1, -10) && !underRoof(homesteads()[0], 0, 1, 6));
  restoreModSaveRecords({ [HOMESTEAD_VENDOR]: { homes: [{ n: [1, 2, 'x'] }, null, { n: [1, 2, 3], west: 'nonsense', fur: ['nonsense'], pile: { timber: 1e9 } }] } });
  assert.deepEqual(homesteads().map((x) => [x.west, x.fur, x.pile.timber]), [[null, [], PILE_MAX]]);
});

test('HOMESTEAD: an hour\'s work and a steward\'s days fill the pile, never past its bound; bare land is given up for half its price', () => {
  const r = rig(), h = r.host.claim();
  assert.ok(r.host.labour(h, 'timber'));
  assert.equal(r.state.minutes, 60);
  h.steward = 1000;
  assert.equal(stewardGathers(h, 1000 + 1439), false);
  assert.equal(stewardGathers(h, 1000 + 2 * 1440 + 5), true);
  assert.equal(h.pile.iron, 2 * STEWARD_DAY.iron);
  assert.equal(h.steward, 1000 + 2 * 1440);
  stewardGathers(h, 1e7);
  assert.equal(h.pile.stone, PILE_MAX);
  const gold = r.entity.goldPieces;
  assert.equal(r.host.leave(h), false);
  assert.equal(r.host.leave(h), true);
  assert.equal(r.entity.goldPieces, gold + LAND_PRICE / 2);
  assert.equal(homesteads().length, 0);
  const foes = rig(); const f = foes.host.claim();
  foes.host.takeDown();
  assert.ok(f && HOMESTEAD_COST.small.timber > 0);
});

test('HOMESTEAD: stood, it is lent to the collider and whoever is under its floor is set on it', async () => {
  const r = rig(), h = r.host.claim();
  h.small = true;
  r.host.tick(0.016, 1000);
  await new Promise((ok) => setTimeout(ok, 5));
  r.cam.feet = [h.n[0] / 40, 10, h.n[2] / 40];
  r.host.tick(0.016, 1010);
  assert.ok(r.state.col._buckets.has(`homestead:${h.id}`));
  assert.ok(r.state.lifted && r.state.lifted[1] > h.n[1]);
  assert.ok(r.host.sheltered([h.n[0] / 40, h.n[1] + 0.1, h.n[2] / 40]));
  assert.ok(r.host.targets().some((x) => x.key.startsWith('homestead:bench:')));
  let drawn = 0;
  r.host.draw({ drawMesh: () => { drawn++; } });
  assert.equal(drawn, 1, 'one mesh, one draw');
  newGameModSaveRecords();
  assert.ok(!r.state.col._buckets.has('homestead:1'), 'and a load takes it down');
});

test('HOMESTEAD: the trees on its land go down and stay down, the ones beside it stand', () => {
  const inside = [100, 5, 100], beside = [180, 5, 100];
  const g = { batch: {}, centers: [inside, beside], size: { w: 2, h: 6 } };
  const built = new Map([['1,1', { px: 1, py: 1, forest: { groups: new Map([['a', g]]) } }]]);
  let moved = null, stood = 0;
  const renderer = { moveBillboardBatch: (_b, c) => { moved = c; return true; } };
  const go = () => clearLandIn(built, { pixelTranslation: () => [0, 0, 0] }, renderer, 'k', [100, 5, 100], (x) => Math.abs(x - 100) < 20, () => { stood++; });
  go(); go();
  assert.equal(stood, 1);
  assert.ok(moved[0][1] < 0 && moved[1][1] === 5);
  assert.ok(FELLED.has(inside) && !FELLED.has(beside));
});

test('HOMESTEAD: its switch is a world setting', () => {
  const f = FEATURES.find((x) => x.id === 'dff-homesteads');
  assert.deepEqual(checkFeature(f), []);
  assert.deepEqual([whereIs('feat:dff-homesteads')?.tab?.id, whereIs('feat:dff-homesteads')?.section?.id], ['world', 'towns']);
});

test('HOMESTEAD: a model that cannot be made is asked for again after a wait, never every frame', async () => {
  for (const getGpuMesh of [async () => null, async () => { throw new Error('no model'); }]) {
    newGameModSaveRecords();
    let asked = 0;
    const col = { heightAt: () => 0, addMesh() {}, removeBucket() {} };
    const host = createHomesteadHost({
      host: { toNatives: (p) => p, fromNatives: (n) => n, collider: () => col, landOk: () => true, meshes: { cpuModels: new Map(), getGpuMesh: () => { asked++; return getGpuMesh(); } } },
      camera: () => ({ feet: [0, 0, 0], yaw: 0 }), place: () => ({}), say: () => {}, entity: { goldPieces: 1e6, items: [] },
    });
    const warn = console.warn;
    console.warn = () => {};
    try {
      assert.ok(host.claim());
      for (let ms = 1000; ms < 5900; ms += 100) { host.tick(0.1, ms); await new Promise((r) => setImmediate(r)); }
      assert.equal(asked, 1, 'one ask while it waits');
      host.tick(0.1, 6000); await new Promise((r) => setImmediate(r));
      assert.equal(asked, 2, 'and again after');
    } finally { console.warn = warn; host.dispose(); newGameModSaveRecords(); }
  }
});

test('HOMESTEAD: Build mode has its ground again after a teleport or a load', async () => {
  const { createCamps } = await import('../../../src/scenes/camps.js');
  const { openBuildTab, clearGearBuildContext } = await import('../../../src/systems/gear/placeGear.js');
  const el = () => ({ style: {}, kids: [], append(...k) { this.kids.push(...k); }, addEventListener() {}, setAttribute() {}, remove() {}, get lastChild() { return this.kids.at(-1); } });
  const words = (e) => [e?.textContent, ...(e?.kids ?? []).flatMap(words)].filter(Boolean).join('|');
  const had = globalThis.document, body = el();
  let bar = null;
  body.append = (b) => { bar = b; };
  globalThis.document = { createElement: el, body, getElementById: () => null };
  try {
    const col = { heightAt: () => 0, addMesh() {}, removeBucket() {} };
    const camps = createCamps({
      entity: { goldPieces: 1e6, items: [] }, camera: () => ({ feet: [0, 0, 0], yaw: 0 }), collider: () => col, place: () => ({}),
      gearHost: { pool: () => ({ _piles: [] }), toNatives: (p) => p, fromNatives: (n) => n, collider: () => col, landOk: () => true, region: () => 1, regionName: () => '', meshes: { cpuModels: new Map(), getGpuMesh: async () => null } },
    });
    const offers = () => { bar = null; openBuildTab('homestead'); return words(bar).includes(String(LAND_PRICE)); };
    assert.ok(offers(), 'the land is offered');
    for (let i = 0; i < 2; i++) {
      camps.destroyAll();   // scenes/world.js _teleportToPixel
      camps.tick(0.016);
      assert.ok(offers(), `and offered after journey ${i + 1}`);
    }
  } finally { clearGearBuildContext(null); globalThis.document = had; }
});

test('HOMESTEAD: the Landforms row turned, a house and what stands on its land go with the ground', () => {
  const low = (x, z) => 5 + 0.02 * x + 0.01 * z, high = (x, z) => 90 + 0.05 * x - 0.03 * z;
  const world = (ground, row) => {
    const w = { ground, row, piles: [] };
    w.col = { heightAt: (x, z) => w.ground(x, z), addMesh() {}, removeBucket() {} };
    w.pool = { _piles: w.piles, removePile: (p) => { p.dead = true; w.piles.splice(w.piles.indexOf(p), 1); } };
    w.host = createHomesteadHost({
      // natives are not the scene's: a scale across, and a compensated height
      host: { pool: () => w.pool, toNatives: ([x, y, z]) => [x * 40, y - 7, z * 40], fromNatives: ([x, y, z]) => [x / 40, y + 7, z / 40], collider: () => w.col, landOk: () => true, landform: () => w.row, meshes: { cpuModels: new Map(), getGpuMesh: async () => null } },
      camera: () => ({ feet: [0, 0, 0], yaw: 0 }), place: () => ({}), say: () => {}, entity: { goldPieces: 1e6, items: [] },
    });
    return w;
  };
  const load = (w, data, step = 1) => { restoreModSaveRecords(JSON.parse(JSON.stringify(data))); w.host.tick(0.016, step * 1000); return homesteads()[0]; };
  const heights = () => [homesteads()[0].n[1], ...gearEntries().map((e) => e.n[1])];
  const near = (a, b, why) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-6, `${why}: ${i} is ${v}, not ${b[i]}`));
  newGameModSaveRecords();
  const off = world(low, false), h = off.host.claim();
  h.small = true;
  for (const part of ['small', 'garden']) { const w = homesteadWork(h).find((x) => x.part === part); if (!off.host.work(h, w)) assert.ok(off.host.work(h, w)); }
  const saved = JSON.parse(JSON.stringify(modSaveRecords())), first = heights();
  assert.equal(saved[HOMESTEAD_VENDOR].homes[0].lf, false);

  const same = world(low, false);
  load(same, saved);
  near(heights(), first, 'the row as it was: nothing moves');

  const on = world(high, true);
  on.ground = () => -Infinity;
  load(on, saved);
  near(heights(), first, 'its land not built yet: it waits');
  on.ground = high; on.row = null;
  on.host.tick(0.016, 2000);
  near(heights(), first, 'the roads not landed yet: it waits');
  on.row = true;
  const chest = gearEntries().find((e) => !e.farm), pile = { gearId: chest.id, items: [...chest.items, { templateIndex: 1 }] };
  on.piles.push(pile);
  on.host.tick(0.016, 3000);
  const fresh = homesteads()[0], floor = fresh.n[1] + 7;
  assert.ok(floor > 85, 'the house rose with the land');
  for (const [i, e] of gearEntries().entries()) {
    if (e.farm) assert.ok(Math.abs(e.n[1] + 7 - high(e.n[0] / 40, e.n[2] / 40)) < 1e-6, 'a plot is on its soil');
    else assert.ok(Math.abs((e.n[1] - fresh.n[1]) - (first[i + 1] - first[0])) < 1e-6, 'a chest is where it was in the house');
  }
  assert.ok(pile.dead && chest.items.length === 2, 'its pile is stood again with what was put in it');
  const turnedOn = JSON.parse(JSON.stringify(modSaveRecords())), risen = heights();
  on.host.tick(0.016, 4000);
  near(heights(), risen, 'once');

  load(world(low, false), turnedOn);
  near(heights(), first, 'and back again');

  const old = JSON.parse(JSON.stringify(saved));
  delete old[HOMESTEAD_VENDOR].homes[0].lf;
  load(world((x, z) => low(x, z) + 0.2, false), old);
  near(heights(), first, 'an old save on its own ground is left as it stands');
  assert.equal(homesteads()[0].lf, false);
  load(world(high, true), old);
  near(heights(), risen, 'an old save whose row was turned is mended');
  newGameModSaveRecords();
});
