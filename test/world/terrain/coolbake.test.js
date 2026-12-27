// COOL-BAKE / FRAME-ROOM (Daggerfall Ultimate): the work a phone heated itself with, made cheaper - each to the same answer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateSamples, sampleKernel } from '../../../src/world/terrain/terrainSampler.js';
import { perlinNoise } from '../../../src/world/perlin.js';
import { tileDistance } from '../../../src/world/townShape.js';
import { openFromBorder } from '../../../src/world/tamriel/tamrielLand.js';
import { floodSteps, PIXEL_LAND, PIXEL_MIXED, PIXEL_SEA } from '../../../src/world/deepWater/deepWatersBake.js';
import { restingBake, PART_KEEP_MS } from '../../../src/world/deepWater/deepWatersBakeCache.js';
import { roomMs } from '../../../src/systems/frameRoom.js';

let seed = 11;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const bytes = (n) => Uint8Array.from({ length: n }, () => Math.floor(rnd() * 60));

test('a pixel sampled whole is the kernel at each sample, to the bit', () => {
  for (const [px, py] of [[3, 4], [207, 213], [999, 499], [0, 0]]) {
    const shm = bytes(16), lhm = bytes(81), woods = { getHeightMapValuesRange1Dim: () => shm, getLargeHeightMapValuesRange: () => lhm };
    for (const n of [129, 33]) {
      const all = generateSamples(woods, px, py, n), k = sampleKernel(woods, px, py, n);
      for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) assert.equal(all[x * n + y], Math.fround(k(x, y)));
    }
  }
});

test('the noise is Perlin\'s own gradients', () => {
  const lo = perlinNoise(3.25, 7.5);
  assert.ok(lo >= 0 && lo <= 1);
  assert.equal(perlinNoise(4, 9), 0.5);   // nothing on the lattice
  assert.equal(perlinNoise(3.25 + 256, 7.5 + 256), lo);
});

test('distances are the nearest taken tile\'s', () => {
  const W = 23, H = 17, occ = Uint8Array.from({ length: W * H }, () => (rnd() < 0.05 ? 1 : 0));
  const d = tileDistance(occ, W, H);
  for (let i = 0; i < W * H; i++) {
    let best = Infinity;
    for (let k = 0; k < W * H; k++) if (occ[k]) best = Math.min(best, Math.hypot((i % W) - (k % W), Math.floor(i / W) - Math.floor(k / W)));
    assert.ok(Math.abs(d[i] - best) < 1e-9);
  }
  assert.ok(tileDistance(new Uint8Array(W * H), W, H).every((v) => v === Infinity));
});

test('the sea reached from the border is a cell at a time\'s', () => {
  for (let go = 0; go < 60; go++) {
    const w = 1 + Math.floor(rnd() * 24), h = 1 + Math.floor(rnd() * 24), four = go % 2 === 0, wet = Uint8Array.from({ length: w * h }, () => (rnd() < 0.62 ? 1 : 0));
    const open = new Uint8Array(w * h), stack = [];
    const reach = (x, y) => { const i = y * w + x; if (x >= 0 && y >= 0 && x < w && y < h && wet[i] && !open[i]) { open[i] = 1; stack.push([x, y]); } };
    for (let x = 0; x < w; x++) { reach(x, 0); reach(x, h - 1); }
    for (let y = 0; y < h; y++) { reach(0, y); reach(w - 1, y); }
    while (stack.length) { const [x, y] = stack.pop(); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((a || b) && !(four && a && b)) reach(x + a, y + b); }
    assert.deepEqual(openFromBorder(w, h, wet, four), open);
  }
});

test('a bake stopped and gone on from is the bake whole, and what is done is not done again', async () => {
  const W = 40, H = 30, cls = Uint8Array.from({ length: W * H }, () => [PIXEL_LAND, PIXEL_SEA, PIXEL_MIXED][Math.floor(rnd() * 3)]), bits = bytes(W * H * 8);
  let asked = 0;
  const steps = (part) => floodSteps(W, H, (x, y) => (asked++, cls[y * W + x]), (x, y) => (asked++, bits.subarray((y * W + x) * 8, (y * W + x) * 8 + 8)), null, part);
  const run = steps(null); let r = run.next(); while (!r.done) r = run.next();
  const whole = asked, kept = new Map(), store = { get: async (k) => structuredClone(kept.get(k)) ?? null, set: async (k, v) => void kept.set(k, structuredClone(v)) };
  asked = 0; let clock = 0, got = null, starts = 0;
  while (!got) {
    assert.ok(++starts < 200);
    let n = 0;
    got = await restingBake({ key: 'k', store, steps, now: () => (clock += 5), rest: async () => { clock += PART_KEEP_MS; }, gentle: () => 2, stopped: () => ++n > 3 });
  }
  assert.ok(starts > 3);
  for (const k of ['state', 'classes', 'partialIndex', 'partialBits']) assert.deepEqual(got[k], r.value[k]);
  assert.ok(asked < whole * 1.6, `${asked} of ${whole}`);
  assert.equal(kept.get('k:part'), 0);
  assert.equal((await restingBake({ key: 'k', store, steps: () => { throw new Error('built again'); } })).cached, true);
});

test('a slice is cut only while frames have no room', () => {
  assert.equal(roomMs(3), 3);
  globalThis.__dffRoom = 0.4;
  assert.equal(roomMs(10), 4);
  delete globalThis.__dffRoom;
});
