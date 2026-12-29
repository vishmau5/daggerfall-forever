// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ENEMY_BASICS, isClassEnemyId, enemyDisplayName } from '../../src/characters/enemy/enemyBasics.js';
import { customCareerTemplate } from '../../src/characters/enemy/customEnemies.js';
import { pseudoArchiveCollisions } from '../../src/world/eliteGates/pseudoArchives.js';
import { ANIMALS, ANIMAL_IDS, TRUST, alarmRange, court, isWildAnimal, rollHerd, strokeChance } from '../../src/systems/wildAnimals/animalLaw.js';
import { animalSprites, installWildAnimals, pictureOf, FRAMES } from '../../src/systems/wildAnimals/animalInstall.js';
import { corpseFood } from '../../src/systems/survival/loot.js';
import { createAnimalHost, HERDS } from '../../src/scenes/animalHost.js';
import { EnemyAI } from '../../src/characters/enemy/enemyMotor.js';
import { seedTestMount } from '../../src/systems/testRoom.js';
import { hasHorse } from '../../src/systems/inventorySession.js';
installWildAnimals();

test('WILD ANIMALS: six kinds, each with a row, a career and every picture it draws', async () => {
  assert.deepEqual(ANIMALS.map((a) => a.key), ['deer', 'sheep', 'goat', 'chicken', 'rabbit', 'horse']);
  for (const a of ANIMALS) {
    const b = ENEMY_BASICS[a.id];
    assert.ok(b && b.affinity === 'Animal' && !isClassEnemyId(a.id)); assert.equal(enemyDisplayName(a.id), a.name);
    assert.equal((await customCareerTemplate(a.id).load()).speed, a.speed);
    FRAMES.forEach((n, r) => { for (let f = 0; f < n; f++) assert.ok(fs.existsSync(new URL(`../../public/art/wild-animals/${a.key}_${pictureOf(r, f)}.png`, import.meta.url)), `${a.key} ${r}-${f}`); });
  }
  assert.equal(animalSprites().length, 6 * FRAMES.reduce((x, y) => x + y, 0));
  assert.deepEqual(pseudoArchiveCollisions(), []);
});
test('WILD ANIMALS: what they leave, and where they live', () => {
  const meat = (id) => { let n = 0; for (let i = 0; i < 400; i++) n += corpseFood({ mobileType: id, basics: ENEMY_BASICS[id] }).length; return n / 400; };
  assert.ok(Math.abs(meat(ANIMAL_IDS.Deer) - 3.5) < 0.3); assert.ok(Math.abs(meat(ANIMAL_IDS.Rabbit) - 1) < 0.01); assert.ok(Math.abs(meat(ANIMAL_IDS.WildHorse) - 4) < 0.4);
  assert.equal(rollHerd(223), null, 'none at sea');
  const seen = new Set(); for (let i = 0; i < 500; i++) { const h = rollHerd(231); seen.add(h.animal.key); assert.ok(h.n >= h.animal.herd[0] && h.n <= h.animal.herd[1]); }
  assert.equal(seen.size, 6); for (let i = 0; i < 200; i++) assert.ok(['goat', 'rabbit', 'horse'].includes(rollHerd(224).animal.key));
});
test('WILD ANIMALS: a man sneaking gets close, one running does not; trust', () => {
  const deer = ANIMALS[0];
  assert.ok(alarmRange(deer, { speed: 2, sneaking: true }) < 8); assert.equal(alarmRange(deer, { speed: 2 }), 20); assert.ok(alarmRange(deer, { speed: 7 }) > 25); assert.equal(alarmRange(ANIMALS[5], { speed: 2, calm: true }), 0);
  assert.deepEqual([court(0, 'food').trust, court(40, 'food').trust, court(80, 'food').won], [40, 80, true]);
  assert.deepEqual(court(50, 'stroke', { chance: 60, rnd: () => 0.5 }), { ok: true, trust: 75, won: false }); assert.deepEqual(court(10, 'stroke', { chance: 60, rnd: () => 0.9 }), { ok: false, trust: 0, won: false });
  assert.ok(strokeChance({ trust: 80, personality: 70 }) > strokeChance({ trust: 0, personality: 40 })); assert.equal(TRUST.won, 100);
});
test('WILD ANIMALS: a herd stands out of sight, grazes, bolts together, never fights; a horse is won', async () => {
  const foes = [], said = [], shown = [], me = { feet: [0, 0, 0], yaw: 0, sneaking: false, riding: false }, bag = [{ templateIndex: 532, name: 'Apple', stackCount: 3 }]; let kept = 0;
  const col = { sphereSlide: null };
  const pool = { foes, spawnFoe: async (id, at) => { const f = { mobileType: id, dead: false, entity: { health: 20 }, ai: { feet: [...at], yaw: 0, fleeLeft: 0, isHostile: true, target: 1, flee(from, s, p) { this.fleeLeft = s; this.ran = p; this.from = from; } } }; foes.push(f); return f; }, removeFoe: (f) => { f.dead = true; foes.splice(foes.indexOf(f), 1); } };
  const h = createAnimalHost({ pool, on: () => true, may: () => true, me: () => me, others: () => [], climate: () => 231, wet: () => false, ground: () => 0, wild: () => true, player: () => ({ items: bag, stats: { personality: 50, luck: 50 } }), foodFor: (i) => i[0] ?? null, spend: (it) => { it.stackCount--; }, keep: () => { kept++; }, say: (s) => said.push(s), show: (s) => shown.push(s), rnd: () => 0.5 });
  h.frame(4); await new Promise((r) => setTimeout(r, 5));
  assert.ok(foes.length >= 1 && foes.length <= HERDS.most); for (const f of foes) assert.ok(Math.hypot(f.ai.feet[0], f.ai.feet[2]) > 30);
  foes.length = 0; await h.call('horse', 3); assert.equal(foes.length, 3); assert.ok(foes.every((f) => f.ai.isHostile === false));
  h.frame(0.02); assert.ok(foes.every((f) => !(f.ai.fleeLeft > 0) && f.ai.grazing && f.ai.target === null));
  foes[0].entity.health = 10; foes[0].ai.isHostile = true; h.frame(0.02); assert.ok(foes.every((f) => f.ai.fleeLeft > 3 && f.ai.ran > 1.5), 'one struck, all run'); assert.equal(foes[0].ai.isHostile, false);
  const f = foes[1]; assert.equal(h.press(f, 9), true); assert.equal(shown.length, 0); h.press(f, 2); assert.equal(f.ai.fleeLeft, 0);
  for (let i = 0; i < 3; i++) { shown.at(-1).options.find((o) => o.code === '1').action(); await Promise.resolve(); await Promise.resolve(); }
  assert.equal(kept, 1); assert.ok(!foes.includes(f)); assert.equal(bag[0].stackCount, 0); assert.match(said.at(-1), /yours/);
  void col;
});
test('WILD ANIMALS: a horse won is a second horse beside the first; at its grass a beast stands still', () => {
  const p = { items: [] }; seedTestMount(p); assert.equal(seedTestMount(p), false); assert.equal(seedTestMount(p, { another: true, coat: 0 }), true); assert.equal(p.items.length, 2); assert.ok(hasHorse(p.items) && p.items[1].horseSeed > 0);
  assert.equal(typeof EnemyAI.prototype._grazeStep, 'function');
});
