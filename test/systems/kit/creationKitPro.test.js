// @ts-check
// CREATION KIT PRO SUITE TESTS:
// 1. Dialogue Simulator condition evaluation (evalSimAsk)
// 2. 1-Click Quest Wizards (fetch, bounty, escort, delve) + Procedural Dungeon Generator
// 3. Group Prefabs / Stamps (savePrefab, stampPrefab)
// 4. Multi-Mod Conflict Checker & Bundle Export

import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyMod, checkMod } from '../../../src/systems/kit/kitLaw.js';
import { evalSimAsk } from '../../../src/ui/kit/kitGraph.js';
import {
  runQuestWizard,
  generateProceduralDungeon,
  savePrefab,
  stampPrefab,
  checkModConflicts,
  buildModBundle,
} from '../../../src/ui/kit/kitWizards.js';

test('Creation Kit Pro: evalSimAsk evaluates level, gold, night, quests, vars, and negation', () => {
  const st = { level: 10, gold: 200, night: true, vars: { v1: 5 }, quests: { q1: 'on', q2: 'done' } };
  assert.equal(evalSimAsk({ k: 'level', n: 5 }, st), true);
  assert.equal(evalSimAsk({ k: 'gold', n: 500 }, st), false);
  assert.equal(evalSimAsk({ k: 'gold', n: 500, no: 1 }, st), true);
  assert.equal(evalSimAsk({ k: 'night' }, st), true);
  assert.equal(evalSimAsk({ k: 'on', quest: 'q1' }, st), true);
  assert.equal(evalSimAsk({ k: 'done', quest: 'q2' }, st), true);
  assert.equal(evalSimAsk({ k: 'var', v: 'v1', op: 'least', n: 5 }, st), true);
});

test('Creation Kit Pro: 1-Click Quest Wizards generate valid clean mods for all 4 templates', () => {
  for (const tpl of /** @type {const} */ (['fetch', 'bounty', 'escort', 'delve'])) {
    const mod = emptyMod(`Wizard ${tpl}`);
    const out = runQuestWizard(mod, tpl, { foes: () => [{ b: 0, name: 'Rat' }, { b: 6, name: 'Orc' }] });
    assert.ok(out.quest.id);
    assert.ok(out.npc.id);
    assert.equal(out.npc.talk, out.talk.id);
    const bad = checkMod(mod).filter((f) => f.bad);
    assert.equal(bad.length, 0, `${tpl} wizard produced bad faults: ${JSON.stringify(bad)}`);
  }
});

test('Creation Kit Pro: Procedural 3-5 room dungeon + Prefab stamps + Conflict checker + Bundle export', () => {
  const dg = generateProceduralDungeon('Test Crypt', 4, 6);
  assert.ok(dg.objs.some((o) => o.k === 's'), 'has entrance');
  assert.ok(dg.objs.some((o) => o.k === 'x'), 'has exit');
  assert.ok(dg.objs.some((o) => o.k === 'l'), 'has lights');
  assert.ok(dg.objs.some((o) => o.k === 'e'), 'has enemies');

  const stamp = savePrefab('Torch Pair', [
    { i: 1, k: 'l', at: [0, 2, 0], r: [0, 0, 0], s: 1, rad: 8 },
    { i: 2, k: 'l', at: [4, 2, 0], r: [0, 0, 0], s: 1, rad: 8 },
  ]);
  assert.ok(stamp);
  const placed = stampPrefab(stamp, dg, [10, 0, 10]);
  assert.equal(placed.length, 2);

  const mA = emptyMod('Mod A');
  const mB = emptyMod('Mod B');
  mA.dungeons.push({ ...dg, door: { k: 'map', p: [100, 200], name: 'Daggerfall' } });
  mB.dungeons.push({ ...dg, id: 'dg2', door: { k: 'map', p: [100, 200], name: 'Daggerfall' } });
  const conflicts = checkModConflicts([mA, mB]);
  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0].kind, 'door');

  const bundle = JSON.parse(buildModBundle(mA, { thumbnail: 'data:image/png;base64,abc', changelog: 'v1' }));
  assert.equal(bundle.format, 'dff-kit-bundle-v1');
  assert.equal(bundle.thumbnail, 'data:image/png;base64,abc');
  assert.equal(bundle.mod.name, 'Mod A');
});
