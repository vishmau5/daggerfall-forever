// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPrisonCamp, buildTownMarks, CAMP, LOOKS, set } from '../../src/world/storyModels.js';
import { MeshBuilder } from '../../src/world/detStandIns.js';
import { createStoryScenes, setStoryTown, pitchPrison, standPrison, campPoint, friendPrisons } from '../../src/scenes/storyScenesHost.js';

const DOORS = Array.from({ length: 120 }, (_, i) => ({ at: [(i % 12) * 14, 1.1, Math.floor(i / 12) * 14], yaw: (i % 4) * 1.5708, w: 1.2, h: 2.2, house: i % 5 !== 0, gap: 9 }));
const sound = (m) => { assert.ok(m.positions.length && m.positions.every(Number.isFinite) && [...m.indices].every((i) => i < m.positions.length / 3)); return m.indices.length / 3; };
test('STORY SCENES, a town: one mesh at its own doors, more of them where nobody is left, the same every time, and never too heavy for a phone', () => {
  const n = {};
  for (const look of Object.keys(LOOKS)) { const a = buildTownMarks({ look, seed: 5, doors: DOORS }), b = buildTownMarks({ look, seed: 5, doors: DOORS }); assert.deepEqual([...a.model.positions], [...b.model.positions]); const t = sound(a.model); assert.ok(t < 16000, `${look} ${t}`); assert.ok(a.marks <= LOOKS[look].most); n[look] = a.marks;
    for (let i = 0; i < a.model.positions.length; i += 3) assert.ok(DOORS.some((d) => Math.hypot(d.at[0] - a.model.positions[i], d.at[2] - a.model.positions[i + 2]) < 7)); assert.equal(!!a.solid, look === 'chief' || look === 'besieged'); }
  assert.ok(n.empty > n.burnt && n.burnt > n.hunger && n.hunger > 3 && n.chief > 5, JSON.stringify(n)); assert.equal(buildTownMarks({ look: 'nope', seed: 1, doors: DOORS }), null); assert.equal(buildTownMarks({ look: 'empty', seed: 1, doors: [] }), null);
});
test('STORY SCENES: a prop faces out of the wall it is on', () => {
  const mb = new MeshBuilder(); set(mb, [10, 0, 20], Math.PI / 2, () => mb.box([1, 1], [0, 0, 1], [0.1, 0.1, 0.1])); const p = mb.build().positions; for (let i = 0; i < p.length; i += 3) assert.ok(p[i] > 10.9 && Math.abs(p[i + 2] - 20) < 0.1);
});
test('STORY SCENES, the prison: the cage has a way out toward the fire, and the camp stands on level land, near', async () => {
  for (const orc of [false, true]) { const m = buildPrisonCamp({ orc }); assert.ok(sound(m) < 4000); }
  const p = buildPrisonCamp().positions; for (let i = 0; i < p.length; i += 3) assert.ok(!(Math.abs(p[i]) < 0.5 && p[i + 1] > 0.3 && p[i + 1] < 1.9 && p[i + 2] > 1.3 && p[i + 2] < 1.9), 'the gate stands open');
  const col = { heightAt: (x, z) => (x > 40 ? 5 : 5 + Math.abs(Math.sin(x * 0.4)) * 6 + Math.abs(z) * 0), added: new Map(), addMesh(k) { this.added.set(k, (this.added.get(k) ?? 0) + 1); }, removeBucket(k) { this.added.delete(k); } };
  const cpu = { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2] }, feet = [0, 6, 0]; let lifted = null, drawn = 0, off = 0;
  const host = { toNatives: (q) => q.map((v, i) => (i === 0 ? v - off : v)), fromNatives: (q) => q.map((v, i) => (i === 0 ? v + off : v)), collider: () => col, landOk: () => true, meshes: { getGpuMesh: async () => ({}), cpuModels: { get: () => cpu } }, clearTrees() {}, liftPlayer: (f) => { lifted = f; } };
  const h = createStoryScenes({ host, camera: () => ({ feet }), renderer: { createBillboardBatch: () => ({}), destroyBillboardBatch() {} }, getTexture: async () => ({ getFrameCount: () => 4, getSize: () => ({ width: 20, height: 40 }) }), uploadRecordFrame() {} });
  const c = pitchPrison(false); assert.ok(c && c.n[0] > 40); const cell = campPoint(CAMP.cell); feet[0] = cell[0]; feet[2] = cell[2]; feet[1] = 4.8;
  for (let i = 0; i < 4; i++) { h.tick(1000 * i); await new Promise((r) => setTimeout(r)); } assert.equal(col.added.size, 3); assert.ok(lifted, 'lifted onto the floor'); assert.equal(h.batches().length, 1); h.draw({}, () => { drawn++; }); assert.equal(drawn, 3);
  off = 100; feet[0] += 100; h.resync(); assert.ok(Math.abs(h.prison.parts[0].at[0] - (c.n[0] + 100)) < 1e-6, 'the world moved under it'); feet[0] += 500; h.tick(9000); assert.equal(h.prison, null); assert.equal(col.added.size, 0); standPrison(null);
  const at = [feet[0] - off + 5, 5, 3]; friendPrisons([{ who: 'b', n: at, yaw: 90, orc: true }]); for (let i = 0; i < 3; i++) { h.tick(12000 + i * 1000); await new Promise((r) => setTimeout(r)); } assert.equal(h.theirs.size, 1); assert.equal(col.added.size, 3, 'a friend\'s cage stands here too'); friendPrisons([]); h.tick(16000); assert.equal(col.added.size, 0);
  let look = 'chief'; setStoryTown(() => (look ? { key: 'k', look, seed: 3, fresh: true, origin: () => [0, 5, 0], doors: () => DOORS } : null)); for (let i = 0; i < 3; i++) { h.tick(20000 + i * 1000); await new Promise((r) => setTimeout(r)); } assert.ok(h.marks.solid && col.added.has('story:town')); look = 'burnt'; h.tick(30000); assert.equal(h.marks.fires.length, 7); assert.ok(!col.added.has('story:town')); look = null; h.tick(40000); assert.equal(h.marks, null); setStoryTown(null);
});
