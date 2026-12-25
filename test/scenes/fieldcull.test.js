// FIELD-CULL: the small dungeons in the wild and the bounties' farms and forts are drawn by the street's view test
// (scenes/world.js yardCull), as the yards, carts and tents are - each was a draw a mesh a frame, behind the eye or not.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createBountyFarms } from '../../src/scenes/bountyFarms.js';
import { createMiniDungeonsHost } from '../../src/scenes/miniDungeons/miniDungeonHost.js';
import { DECOR_DRAW, DECOR_SHADOW, DECOR_SKIP } from '../../src/scenes/decor/decorRoom.js';

const settle = () => new Promise((ok) => setTimeout(ok, 20));
/** A renderer that counts what it draws and what it only casts. */
const counter = () => { const n = { drawn: 0, cast: 0 }; return { n, drawMesh: () => { n.drawn++; }, recordShadowMesh: () => { n.cast++; } }; };
/** Every verdict, over one host's draw: what is drawn, what is cast, and where the test was asked. */
function verdicts(draw) {
  const all = counter(); draw(all);
  assert.ok(all.n.drawn > 0, 'with no view test every mesh is drawn, as before');
  const boxes = [], seen = counter(); draw(seen, (box) => { boxes.push([...box]); return DECOR_DRAW; });
  assert.equal(seen.n.drawn, all.n.drawn, 'in view: every mesh');
  assert.equal(boxes.length, all.n.drawn, 'each asked once');
  const gone = counter(); draw(gone, () => DECOR_SKIP);
  assert.deepEqual(gone.n, { drawn: 0, cast: 0 }, 'out of view and out of every shadow: nothing');
  const cast = counter(); draw(cast, () => DECOR_SHADOW);
  assert.deepEqual(cast.n, { drawn: 0, cast: all.n.drawn }, 'out of view in a shadow\'s reach: the shadow alone');
  return boxes;
}
const gpu = () => ({ bounds: Float32Array.of(0, 1, 0, 2) });

test('FIELD-CULL: a bounty farm is asked where it stands, and drawn only where it is seen', async () => {
  const farms = createBountyFarms({
    collider: () => ({ heightAt: () => 0, addMesh() {}, removeBucket() {} }), pixelTranslation: () => [500, 0, 0], pixelBuilt: () => ({}),
    farmBlockNear: () => ({ models: [{ modelIdNum: 1, matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }], side: 100 }),
    getGpuMesh: async () => gpu(), cpuModel: () => ({ positions: [0, 0, 0, 1, 0, 1], indices: [0] }), prepare: async () => {},
    spotOk: () => true, feet: () => [500, 0, 0], mode: () => 'exterior',
  });
  farms.sync([{ id: 'a.1', px: 5, py: 5 }]);
  await settle();
  const [box] = verdicts((r, cull) => farms.draw(r, cull));
  assert.ok(box.every(Number.isFinite) && box[3] > 500 && box[3] - box[0] === 4, `the mesh's own sphere, in the scene: ${box}`);
});

test('FIELD-CULL: a small dungeon in the wild is drawn only where it is seen', async () => {
  const built = new Map([['5,5', { px: 5, py: 5, texRemap: new Map() }]]);
  const host = createMiniDungeonsHost({
    built: () => built, renderer: { createBillboardBatch: () => ({ draw: () => {} }) },
    pipeline: { holdPlace: () => ({ getGpuMesh: async () => gpu(), release: () => {} }) },
    collider: () => ({ heightAt: () => 2, addMesh: () => {}, removeBucket: () => {} }),
    pixelTranslation: () => [0, 0, 0], pixelBuilt: (px, py) => built.get(`${px},${py}`) ?? null, getGpuMesh: async () => gpu(),
    cpuModel: () => ({ positions: new Float32Array([-1, 0, -1, 1, 2, 1]), indices: new Uint16Array([0, 1, 1]) }),
    getTexture: async () => ({ recordCount: 10, getSize: () => ({ width: 32, height: 32 }), getScale: () => [0, 0] }), uploadRecord: () => {},
    worldMinutes: () => 100, playerLevel: () => 2, playerPos: () => [409.6, 2, 409.6], currentPixel: () => ({ x: 5, y: 5 }),
    climateBaseAtPixel: () => 300, isOceanPixel: () => false,
  });
  assert.ok(host.forceSpawnHere('ruined_watchtower', false));
  await settle();
  verdicts((r, cull) => host.draw(r, cull));
  host.destroyAll();
});

test('FIELD-CULL by source: the world hands each its view test', () => {
  const w = readFileSync(new URL('../../src/scenes/world.js', import.meta.url), 'utf8');
  for (const s of ['bountyFarms?.draw(renderer, yardCull)', 'bountyForts?.draw(renderer, yardCull)', 'miniDungeonsHost?.draw(renderer, yardCull)']) assert.ok(w.includes(s), s);
});
