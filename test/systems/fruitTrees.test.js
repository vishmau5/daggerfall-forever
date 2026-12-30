// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FRUITS, FRUIT_ARCHIVE, REGROW_DAYS, createFruit, fruitOfTree, treeKey, trees, yieldOf } from '../../src/systems/orchard/fruitLaw.js';
import { createOrchard, hangs, ORCHARD } from '../../src/scenes/orchardHost.js';
import { calculateCost, calculateTradePrice, shopBuysItem } from '../../src/systems/shopStock.js';
import { BUILDING_TYPES } from '../../src/world/buildingNames.js';
import { isFood } from '../../src/systems/survival/food.js';
import { addItem } from '../../src/systems/inventory.js';
import { pseudoArchiveCollisions } from '../../src/world/eliteGates/pseudoArchives.js';

test('FRUIT TREES: six fruits, each an item with a picture, food, and bought by a General Store for coin', () => {
  assert.equal(FRUITS.length, 6); assert.deepEqual(pseudoArchiveCollisions(), []);
  for (const f of FRUITS) {
    const it = createFruit(f.key, 3); assert.equal(it.stackCount, 3); assert.ok(isFood(it)); assert.ok(fs.existsSync(new URL(`../../public/art/fruit/${f.key}.png`, import.meta.url)));
    assert.ok(shopBuysItem(BUILDING_TYPES.GeneralStore, it)); const pays = calculateTradePrice(calculateCost(it.value, 10), 10, { mercantile: 20, personality: 50, entity: {} }, true, { online: false }); assert.ok(pays >= 2 && pays <= f.price * 1.6, `${f.key} ${pays}`);
  }
  const bag = []; addItem(bag, createFruit('apple', 2)); addItem(bag, createFruit('apple', 3)); assert.equal(bag.length, 1); assert.equal(bag[0].stackCount, 5);
});
test('FRUIT TREES: a share of the trees bear, by their climate, and always the same ones', () => {
  const n = {}; let all = 0; for (let i = 0; i < 4000; i++) { const k = fruitOfTree(504, 200, 200, i * 3.7, i * 1.9 % 800); if (k) { n[k] = (n[k] ?? 0) + 1; all++; } }
  assert.ok(all > 350 && all < 650, String(all)); assert.deepEqual(Object.keys(n).sort(), ['apple', 'cherry', 'pear']); assert.equal(fruitOfTree(504, 1, 2, 10.5, 20.25), fruitOfTree(504, 1, 2, 10.5, 20.25)); assert.equal(fruitOfTree(999, 1, 2, 3, 4), null);
  for (let i = 0; i < 300; i++) { const y = yieldOf(100, 50); assert.ok(y >= 2 && y <= 5); } assert.ok(hangs({ w: 5, h: 9 }).every((h) => h[1] < 9 * 0.62) && hangs({ w: 1, h: 2 }).length === 15);
});
test('FRUIT TREES: drawn round the player, picked with a press, bare for three days', async () => {
  const c = []; for (let i = 0; i < 400; i++) c.push([100 + (i % 20) * 6, 5, 100 + Math.floor(i / 20) * 6]);
  const p = { px: 3, py: 4, batches: [], forest: { base: 504, archive: 504, groups: new Map([['504_13', { batch: {}, centers: c, size: { w: 4, h: 8 } }], ['504_2', { batch: {}, centers: [[101, 5, 101]], size: { w: 1, h: 1 } }]]) } };
  const mine = c.find((q) => fruitOfTree(504, 3, 4, q[0], q[2])), got = [], said = []; let day = 10, dead = 0, rival = false; trees.load(null);
  const o = createOrchard({ built: new Map([['3,4', p]]), state: { pixelTranslation: () => [0, 0, 0] }, renderer: { createBillboardBatch: (a, r, s, l) => ({ a, r, n: l.length }), destroyBatch: () => { dead++; } }, getTexture: async () => ({}), uploadRecord: () => {}, on: () => true, me: () => ({ feet: [mine[0], 5, mine[2] - 2], eye: [0, 0, 0], dir: [0, 0, 1] }), day: () => day, agility: () => 50, rival: () => rival, give: (i) => got.push(i), say: (s) => said.push(s), rnd: () => 0.5 });
  o.frame(1); await Promise.resolve(); await Promise.resolve(); o.frame(1);
  assert.ok(p.batches.length >= 1 && p.batches.every((b) => b.a === FRUIT_ARCHIVE)); assert.ok(p.batches.reduce((n, b) => n + b.n, 0) <= ORCHARD.most * 15); assert.match(said[0], /Interact/);
  const had = o.near([mine[0], 5, mine[2]], 3).length; rival = true; assert.equal(o.press(), false); rival = false; assert.equal(o.press(), true); assert.equal(got[0].stackCount, 3 + 0); assert.equal(o.near([mine[0], 5, mine[2]], 3).length, had - 1); o.frame(1); assert.ok(dead > 0);
  const s = JSON.parse(JSON.stringify(trees.state)); trees.load(s); assert.equal(trees.bears(treeKey(3, 4, mine[0], mine[2]), 12), false); day = 10 + REGROW_DAYS; assert.equal(o.near([mine[0], 5, mine[2]], 3).length, had);
  const summer = o.near([150, 5, 150], 200).length; p.forest = { ...p.forest, archive: 505 }; const winter = o.near([150, 5, 150], 200).length; assert.ok(winter > 0 && winter < summer * 0.8, `fewer under snow: ${winter} of ${summer}`);
});
