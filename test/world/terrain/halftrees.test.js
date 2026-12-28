// HALF-TREES (Daggerfall Ultimate): half the wild's trees, by each tree's own tile.
import test from 'node:test';
import assert from 'node:assert/strict';
import { thinTrees, moreBushes, isTreeRecord, TREES_KEPT, ROCKS_KEPT } from '../../../src/world/terrain/terrainNature.js';
import { responseByte } from '../../../src/systems/windfall.js';
import { TERRAIN_SIZE } from '../../../src/world/terrain/terrainSampler.js';

const T = TERRAIN_SIZE / 128;
const field = (at = 0) => Array.from({ length: 128 * 128 }, (_, i) => ({ record: 1 + (i % 31), x: ((i % 128) + at) * T, y: 0, z: (Math.floor(i / 128) + at) * T, n: i }));

test('half the trees and half the rocks stay, and everything else; those kept stand where they stood', () => {
  assert.deepEqual([TREES_KEPT, ROCKS_KEPT], [0.5, 0.5]);
  const rock = (f) => !isTreeRecord(504, f.record) && responseByte(504, f.record) === 0;
  for (const [px, py] of [[207, 213], [3, 499], [999, 0]]) {
    const all = field(0.5), left = thinTrees(all, 504, px, py), trees = (l) => l.filter((f) => isTreeRecord(504, f.record)), rest = (l) => l.filter((f) => !isTreeRecord(504, f.record) && !rock(f)), rocks = (l) => l.filter(rock);
    assert.ok(rocks(all).length > 1000 && Math.abs(rocks(left).length / rocks(all).length - 0.5) < 0.04);
    assert.equal(rest(left).length, rest(all).length);
    assert.ok(Math.abs(trees(left).length / trees(all).length - 0.5) < 0.03, `${trees(left).length} of ${trees(all).length}`);
    for (const f of left) assert.equal(f, all[f.n]);
  }
});

test('the same trees stand each time, on a tile\'s corner as inside it, and each flat by its own archive', () => {
  const ids = (l) => l.map((f) => f.n);
  assert.deepEqual(ids(thinTrees(field(0), 504, 10, 20)), ids(thinTrees(field(0.9), 504, 10, 20)));
  const palms = field(0.5).map((f) => ({ ...f, record: 14, archive: 500 }));
  assert.ok(Math.abs(thinTrees(palms, 508, 10, 20).length / palms.length - 0.5) < 0.03);
  assert.equal(thinTrees(palms, 508, 10, 20, 1, 1), palms);
});
test('MORE-BUSHES: each bush has a second in its own square of ground, on the ground; trees and rocks have none', () => {
  const tile = TERRAIN_SIZE / 128, samples = new Float32Array(129 * 129).fill(0.1);
  const bush = Array.from({ length: 31 }, (_, i) => i + 1).find((r) => !isTreeRecord(504, r) && responseByte(504, r) > 0), rock = Array.from({ length: 31 }, (_, i) => i + 1).find((r) => !isTreeRecord(504, r) && responseByte(504, r) === 0), tree = Array.from({ length: 31 }, (_, i) => i + 1).find((r) => isTreeRecord(504, r));
  const flats = [bush, rock, tree].flatMap((record) => [3, 60, 127].map((x) => ({ record, x: x * tile, y: 0, z: 5 * tile }))), out = moreBushes(flats, 504, 10, 20, samples, 2), more = out.slice(flats.length);
  assert.deepEqual(out.slice(0, flats.length), flats); assert.deepEqual(more.map((f) => f.record), [bush, bush, bush]);
  more.forEach((f, i) => assert.ok(Math.floor(f.x / tile) === [3, 60, 127][i] && Math.floor(f.z / tile) === 5 && Number.isFinite(f.y)));
  assert.deepEqual(moreBushes(flats, 504, 10, 20, samples, 2), out);
});
