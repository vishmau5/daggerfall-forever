// THE CREATOR (src/systems/creator/, src/scenes/creatorHost.js): the record and its rules, designs, undo, the catalogue read from
// blocks, and what is made standing in a world: solid, moved, talked to, taken down.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../../../src/systems/creator/creatorLaw.js';
import { createCatalogue, collectBuildings } from '../../../src/systems/creator/creatorCatalogue.js';
import { createCreatorHost, standAt } from '../../../src/scenes/creatorHost.js';
import { modSaveRecords, restoreModSaveRecords, newGameModSaveRecords } from '../../../src/systems/modSaveData.js';
import { Collider } from '../../../src/player/collider.js';
import { BLOCK_TYPES } from '../../../src/formats/blocksFile.js';
import { FEATURES, checkFeature } from '../../../src/systems/features.js';

beforeEach(() => newGameModSaveRecords());
const box = { positions: Float32Array.from([-2, 0, -2, 2, 0, -2, 2, 3, -2, -2, 3, -2, -2, 0, 2, 2, 0, 2, 2, 3, 2, -2, 3, 2]), indices: Uint32Array.from([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 3, 2, 6, 3, 6, 7, 0, 3, 7, 0, 7, 4, 1, 5, 6, 1, 6, 2]), subMeshes: [] };

test('CREATOR: a record from anywhere is made safe, and a save gives back what was made', () => {
  const w = L.cleanWorld({ pieces: [{ i: 3, m: 100, n: [1, 2, 3], y: 725, s: 99 }, { i: 3, m: 5, n: [0, 0, 0] }, { i: 4, m: 100, n: [NaN, 0, 0] }, { i: 5, n: [0, 0, 0] }, null], folk: [{ i: 6, f: [182, 1], n: [0, 0, 0], name: '<b>Anna</b>', say: ['hi', 5, ''], do: 'guard' }], crew: [{ i: 7, c: 144, pow: 9, st: 'odd' }], designs: [{ parts: [] }] });
  assert.deepEqual(w.pieces, [{ i: 3, m: 100, y: 5, s: L.SIZE_MAX, n: [1, 2, 3] }]);
  assert.equal(w.folk[0].name, 'b Anna /b'); assert.equal(w.folk[0].do, 'stand', 'a townsperson only stands');
  assert.deepEqual([w.crew[0].pow, w.crew[0].st, w.designs.length, w.next], [1, 'home', 0, 8]);
  L.addPiece({ m: 100, n: [10, 0, 10], y: 90, s: 2 }); L.addPerson({ c: 144, g: 1, name: 'Mara', n: [0, 0, 0], do: 'walk', say: ['Hello.'] }); L.addFollower({ c: 128, name: 'Orin', st: 'with', hp: 20, max: 40 });
  const before = JSON.stringify(L.creation()), saved = JSON.parse(JSON.stringify(modSaveRecords()));
  newGameModSaveRecords(); assert.equal(L.creation().pieces.length, 0);
  restoreModSaveRecords(saved); assert.equal(JSON.stringify(L.creation()), before);
});
test('CREATOR: one taken up to be moved is still saved; undo brings back what stood', () => {
  const p = L.addPiece({ m: 1, n: [0, 0, 0] });
  L.remember(); L.dropThing(p.i); L.holding({ p, person: false });
  assert.equal(L.creation().pieces.length, 0);
  restoreModSaveRecords(JSON.parse(JSON.stringify(modSaveRecords())));
  assert.deepEqual(L.creation().pieces, [p]);
  L.remember(); L.dropThing(p.i); assert.ok(L.undo()); assert.deepEqual(L.creation().pieces, [p]); assert.ok(!L.undo());
});
test('CREATOR: the limits hold', () => {
  for (let i = 0; i < L.PIECES_MAX + 5; i++) L.addPiece({ m: 1, n: [i, 0, 0] });
  for (let i = 0; i < L.CREW_MAX + 2; i++) L.addFollower({ c: 144, name: 'x' });
  assert.deepEqual([L.creation().pieces.length, L.creation().crew.length], [L.PIECES_MAX, L.CREW_MAX]);
});
test('CREATOR: a design placed where it was made is what was made, and turns and grows as one', () => {
  const ps = [{ i: 1, m: 1, n: [100, 5, 200], y: 0, s: 1 }, { i: 2, m: 2, n: [104, 6, 200], y: 90, s: 1 }], d = L.designOf('Yard', ps);
  assert.deepEqual(L.designAt(d, [102, 5, 200]).map((p) => p.n), [[100, 5, 200], [104, 6, 200]]);
  const t = L.designAt(d, [0, 0, 0], 90, 2);
  assert.ok(Math.abs(Math.hypot(t[0].n[0] - t[1].n[0], t[0].n[2] - t[1].n[2]) - 8) < 1e-9); assert.deepEqual([t[1].y, t[1].n[1], t[1].s], [180, 2, 2]);
});
test('CREATOR: buildings are named by what their block says they are, their greatest model', async () => {
  const sub = (...ids) => ({ exterior: { block3dObjectRecords: ids.map((modelIdNum) => ({ modelIdNum })), blockFlatObjectRecords: [] }, interior: { block3dObjectRecords: [{ objectType: 0, modelIdNum: 41000 }], blockFlatObjectRecords: [], blockPeopleRecords: [{ textureArchive: 182, textureRecord: 5 }], blockDoorRecords: [] } });
  const block = { rmbBlock: { fldHeader: { buildingDataList: [{ buildingType: 15 }, { buildingType: 17 }, { buildingType: 17 }] }, subRecords: [sub(10, 500), sub(501), sub(502)], misc3dObjectRecords: [], miscFlatObjectRecords: [] } };
  const radius = (id) => id;
  assert.deepEqual([...collectBuildings(block, radius, new Map()).keys()], [500, 501, 502]);
  const cat = createCatalogue({ blocks: { count: 1, getBlockType: () => BLOCK_TYPES.Rmb, getBlock: () => block }, radius, caption: (a, r) => `P${a}.${r}` });
  await new Promise((ok) => { cat.read(() => { if (cat.ready()) ok(); }); });
  const by = Object.fromEntries(cat.groups().map((g) => [g.id, g.items]));
  assert.deepEqual([by.tavern.map((x) => x.m), by.house.map((x) => x.name)], [[500], ['House 1', 'House 2']]);
  assert.equal(by.kit.length, 63); assert.deepEqual(cat.people(), [{ f: [182, 5], name: 'P182.5' }]); assert.equal(cat.nameOf({ m: 500 }), 'Tavern 1');
});

function street() {
  const col = new Collider(() => 0), cam = { feet: [0, 0, 0], yaw: 0, eye: [0, 1.7, 0], pitch: -0.2 }, made = [], shift = [0, 0, 0], ghosts = [], pool = [];
  const host = { collider: () => col, toNatives: (p) => p.map((v, k) => (v - shift[k] + 1000) * (k === 1 ? 1 : 40)), fromNatives: (n) => n.map((v, k) => v / (k === 1 ? 1 : 40) + shift[k] - 1000)   /* the world's own: forty to a metre along the ground */, meshes: { getGpuMesh: async (id) => (id === 9 ? null : { id, subMeshes: [] }), cpuModels: new Map([[100, box], [101, box]]) }, clearTrees: (k) => ghosts.push(k), minutes: () => 0,
    street: () => ({ spawn: async (c, feet, o) => { const r = { c, o, entity: { health: 10 }, ai: { feet: [...feet] } }; pool.push(r); return r; }, remove: (r) => pool.splice(pool.indexOf(r), 1), has: (r) => pool.includes(r) }) };
  const renderer = { createBillboardBatch: (a, r, size, at) => { const b = { a, r, size, origin: at[0] }; made.push(b); return b; }, destroyBillboardBatch: (b) => made.splice(made.indexOf(b), 1) };
  const w = createCreatorHost({ host, camera: () => cam, renderer, getTexture: async () => ({ recordCount: 99, getFrameCount: () => 1, getSize: () => ({ width: 40, height: 80 }) }), uploadRecordFrame() {} });
  const settle = async () => { for (let i = 0; i < 4; i++) { w.tick(0.016); await new Promise((ok) => setTimeout(ok, 2)); } };
  return { col, cam, made, shift, w, settle, pool, down: (x, z) => col.raycastHit([x, 20, z], [0, -1, 0], 40).dist };
}
test('CREATOR: a house stands on its foot, solid, goes with the floating origin, and leaves nothing behind', async () => {
  const s = street();
  const p = L.addPiece({ m: 100, n: [1010, 1000, 1000], s: 2 }); L.touched(); await s.settle();
  assert.ok(Math.abs(s.down(10, 0) - 14) < 1e-3, 'its roof six metres up, grown twice');
  s.shift[0] = -10; s.w.resync(); assert.ok(Math.abs(s.down(0, 0) - 14) < 1e-3);
  L.creation().pieces[0].k = 0; L.touched(); await s.settle(); assert.equal(s.down(0, 0), Infinity, 'walked through when told so');
  L.dropThing(p.i); L.touched(); await s.settle(); assert.equal(s.w.standing(), 0);
});
test('CREATOR: the thing in hand stands where the eye meets the ground, is never solid, and is placed from there', async () => {
  const s = street();
  s.w.take({ m: 100 }, { list: [{ m: 100, name: 'a' }, { m: 101, name: 'b' }] }); await s.settle();
  const [q] = s.w.parts(), far = 1.7 / Math.tan(0.2);
  assert.ok(Math.abs(q.n[2] - 1000 - far) < 0.02 && Math.abs(q.n[1] - 1000) < 0.02, `${q.n}`);
  assert.equal(s.down(0, far), Infinity); assert.ok(s.w.hand.ready);
  s.w.swap(-1); assert.equal(s.w.hand.it.m, 101);
  s.w.nudge('hold', 1); s.cam.yaw = 1; await s.settle(); assert.ok(Math.abs(s.w.parts()[0].n[2] - q.n[2]) < 1e-9, 'held where it is');
  s.w.nudge('ahead', 2); assert.ok(Math.abs(Math.hypot(s.w.parts()[0].n[0] - q.n[0], s.w.parts()[0].n[2] - q.n[2]) - 2) < 1e-6, 'pushed along the look'); s.w.nudge('ahead', -2);
  s.w.nudge('up', 0.5); assert.ok(Math.abs(s.w.parts()[0].n[1] - q.n[1] - 0.5) < 1e-9);
  s.cam.pitch = 0.8; s.w.take({ m: 100 }); await s.settle(); assert.ok(Math.abs(s.w.parts()[0].n[1] - 1000) < 0.02, 'looking at the sky it stays on the ground');
  s.w.take({ m: 9 }); await s.settle(); assert.ok(!s.w.hand.ready && s.w.hand.none, 'a model this game lacks is never placed');
  s.w.letGo(); assert.equal(s.w.hand, null);
});
test('CREATOR: people are pressed to talk, pieces only to edit; fighters are bodies at their post', async () => {
  const s = street(), heard = [];
  s.w.pressed = (p, mine) => heard.push([p.name ?? p.m, mine]);
  L.addPerson({ f: [182, 1], name: 'Anna', n: [1002, 1000, 1000] }); const m = L.addPiece({ m: 100, n: [1010, 1000, 1000] }), k = L.addPerson({ c: 144, name: 'Bron', do: 'guard', n: [1000, 1000, 1004] });
  L.touched(); await s.settle();
  assert.deepEqual(s.w.targets().map((t) => t.key), ['creator:n2'.replace('2', L.creation().folk[0].i)]);
  s.w.editing = true; assert.equal(s.w.targets().length, 2);
  for (const t of s.w.targets()) s.w.activate(t.key);
  assert.deepEqual(heard.sort(), [['Anna', true], [100, true]].sort());
  assert.equal(s.pool.length, 1); assert.deepEqual([s.pool[0].entity.name, s.pool[0].ai.follow.feet()], ['Bron', [0, 0, 4]]);
  L.dropThing(k.i); L.dropThing(m.i); L.touched(); s.w.takeDown(); assert.equal(s.pool.length, 0); assert.equal(s.made.length, 0);
});
test('CREATOR: a friend\'s making stands and is not mine to edit; its row is on the settings page', async () => {
  const s = street();
  s.w.friend('q', L.readWord({ p: [{ i: 1, m: 100, n: [1010, 1000, 1000] }], f: [{ i: 2, c: 144, n: [0, 0, 0] }] })); await s.settle();
  assert.equal(s.w.standing(), 1); s.w.editing = true; assert.equal(s.w.targets().length, 0);
  s.w.friend('q', null); await s.settle(); assert.equal(s.w.standing(), 0);
  assert.ok(standAt(10) > standAt(1)); checkFeature(FEATURES.find((f) => f.id === 'dff-creator'));
});
