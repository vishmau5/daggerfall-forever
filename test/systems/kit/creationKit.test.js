import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../../../src/systems/kit/kitLaw.js';
import { createKitRun, readState } from '../../../src/systems/kit/kitRun.js';
import { makeItem, makeSpell, itemBases, shapeFoe, effectList, powerList } from '../../../src/systems/kit/kitMake.js';
import { blockOf, blocksWith, locationOf, roomFrom, isKitDungeon } from '../../../src/systems/kit/kitDungeon.js';
import { toText, fromText, fileName } from '../../../src/systems/kit/kitStore.js';
import { rayBox, rayMesh, magnet, alongAxis, rayFloor, matrixOf } from '../../../src/systems/kit/kitPick.js';
import { layoutDungeon } from '../../../src/world/dungeon/dungeonLayout.js';
import { testEntryById, testStartLocation, testStartsOutdoors } from '../../../src/systems/testRoom.js';
import { ASK_WORD, DO_WORD, GOAL_WORD, WHEN_WORD, KIND_WORD, ONE_WORD, KIND_HELP, FAULT_WORD } from '../../../src/systems/kit/kitWords.js';

const made = () => {
  const m = L.emptyMod('The Lost Ring');
  const ring = L.newThing('items', 'Ring', { sort: 'thing', t: itemBases('thing')[0].t, g: itemBases('thing')[0].g }), who = L.newThing('people', 'Merek', {}), beast = L.newThing('creatures', 'Thief', { b: 4, hp: 2, size: 1.5, loot: [{ item: ring.id, ch: 100 }] });
  const q = L.newThing('quests', 'Ring', { gold: 50, stages: [{ id: 's1', log: 'Kill it', goal: { k: 'kill', foe: { c: beast.id }, n: 2 } }, { id: 's2', log: 'Get it', goal: { k: 'fetch', item: ring.id, n: 1 } }, { id: 's3', log: 'Bring it', goal: { k: 'bring', item: ring.id, n: 1, who: who.id } }] });
  const talk = L.newThing('talks', 'Merek', { nodes: [{ id: 'n1', say: 'Help?', opts: [{ say: 'Yes', do: [{ k: 'start', quest: q.id }], to: 'n2' }, { say: 'Never', if: [{ k: 'level', n: 99 }] }] }, { id: 'n2', say: 'Good.', opts: [] }, { id: 'n3', say: 'Thanks', if: [{ k: 'done', quest: q.id }], opts: [] }] });
  who.talk = talk.id; m.items.push(ring); m.people.push(who); m.creatures.push(beast); m.quests.push(q); m.talks.push(talk);
  return { m: L.cleanMod(m), ring, who, beast, q, talk };
};
const world = () => {
  const w = { said: [], bag: new Map(), gold: 0, asked: null, time: 600, place: () => false };
  w.run = createKitRun({ say: (s) => w.said.push(s), box: (s) => w.said.push(s), choose: (lines, options) => { w.asked = { lines, options }; }, later: (fn) => fn(), level: () => 5, gold: () => w.gold, addGold: (n) => { w.gold += n; }, rep: () => 0, addRep() {}, night: () => false, hour: () => Math.floor(w.time / 60) % 24, minutes: () => w.time, female: () => false, heal() {}, hurt() {}, pass(h) { w.time += h * 60; }, sound() {},
    count: (k) => w.bag.get(k) ?? 0, give: (m, it, n) => w.bag.set(`${m.id}:${it.id}`, (w.bag.get(`${m.id}:${it.id}`) ?? 0) + n), take: (k, n) => w.bag.set(k, Math.max(0, (w.bag.get(k) ?? 0) - n)), learn() {}, spawn() {}, peopleChanged() {}, fight() {}, enter() {}, out() {}, at: (m, p) => w.place(m, p), near: () => true, changed() {} });
  return w;
};

test('a mod survives its own file, and a broken file is a smaller mod or none', () => {
  const { m } = made();
  assert.deepEqual(fromText(toText(m)).mod, m);
  assert.equal(fromText('{').why, 'file'); assert.equal(fromText('{"a":1}').why, 'file'); assert.equal(fromText('x'.repeat(L.MOD_BYTES + 1)).why, 'size');
  const bad = structuredClone(m); bad.items.push({ id: '<b>', name: 'x' }, null, 7); bad.quests[0].stages.push({ id: '??' }); bad.talks[0].nodes[0].do.push({ k: 'constructor' }, { k: 'start', quest: '"; drop' }); bad.people[0].at = { k: 'map', p: ['a', 1] };
  const got = L.cleanMod(bad);
  assert.equal(got.items.length, 1); assert.equal(got.quests[0].stages.length, 3); assert.deepEqual(got.talks[0].nodes[0].do, [{ k: 'start', quest: '' }]); assert.deepEqual(got.people[0].at, { k: 'any' });
  assert.equal(fileName({ name: 'A/b: c' }), 'Ab-c.dfkit.json');
});
test('a quest runs its steps: kill, fetch, bring, then its reward, by way of a talk', () => {
  const { m, ring, who, beast, q } = made(), w = world(), run = w.run;
  run.setMods([m]); run.tick();
  run.talkTo(m, m.people[0]);
  assert.deepEqual(w.asked.options.map((o) => o.label), ['Yes', 'Goodbye.']);   // the answer whose question is false is not there
  w.asked.options[0].onPick();
  assert.equal(run.questOf(m, q.id).s, 's1'); assert.equal(w.asked.lines[1], 'Good.');
  run.killed({ kit: null, b: 4 }); assert.equal(run.questOf(m, q.id).n, 0);   // an ordinary one of its kind is not it
  run.killed({ kit: `${m.id}:${beast.id}`, b: 4 }); run.killed({ kit: `${m.id}:${beast.id}`, b: 4 });
  assert.equal(run.questOf(m, q.id).s, 's2');
  w.bag.set(`${m.id}:${ring.id}`, 1); run.tick(); assert.equal(run.questOf(m, q.id).s, 's3');
  run.talkTo(m, m.people.find((p) => p.id === who.id)); assert.match(w.asked.options[0].label, /Give Ring/); w.asked.options[0].onPick();
  assert.equal(run.questOf(m, q.id).x, 'done'); assert.equal(w.gold, 50); assert.equal(w.bag.get(`${m.id}:${ring.id}`), 0);
  run.talkTo(m, m.people[0]); assert.equal(w.asked.lines[1], 'Thanks');
  assert.equal(run.start(m, q.id), false);   // not one to do again
  const kept = readState(JSON.parse(JSON.stringify(run.state))), again = world(); again.run.setMods([m]); again.run.load(kept); assert.equal(again.run.questOf(m, q.id).x, 'done');
});
test('events: once, in and out of a place, at an hour, on a counter, and a ring of them ends', () => {
  const m = L.emptyMod(), v = L.newThing('vars', 'Count', { n: 2 }), w = world(); let at = false; w.place = () => at;
  const e1 = L.newThing('events', 'In', { once: 0, when: { k: 'reach', at: { k: 'any' } }, do: [{ k: 'add', v: v.id, n: 1 }] }), e2 = L.newThing('events', 'Three', { when: { k: 'hour', n: 11 }, if: [{ k: 'var', v: v.id, op: 'least', n: 4 }], do: [{ k: 'say', text: 'four' }] });
  const q = L.newThing('quests', 'Loop', { again: 1, stages: [{ id: 'aa', goal: { k: 'own' } }], reward: [{ k: 'start', quest: '' }, { k: 'finish', quest: '' }] }); q.reward[0].quest = q.reward[1].quest = q.id;
  m.vars.push(v); m.events.push(e1, e2); m.quests.push(q); w.run.setMods([L.cleanMod(m)]);
  at = true; w.run.tick(); w.run.tick(); at = false; w.run.tick(); at = true; w.run.tick();
  assert.equal(w.run.state.v[`${m.id}:${v.id}`], 4);
  w.time = 11 * 60; w.run.tick(); w.time += 5; w.run.tick(); assert.equal(w.said.filter((s) => s === 'four').length, 1);
  w.run.start(w.run.mods[0], q.id); assert.doesNotThrow(() => w.run.act(w.run.mods[0], [{ k: 'finish', quest: q.id }]));
});
test('items, spells and creatures come out as the game\u2019s own', () => {
  const { m, beast } = made(), sword = L.newThing('items', 'Blade', { sort: 'weapon', t: itemBases('weapon')[3].t, mat: 3, lo: 9, hi: 20, pow: [[6, 1]], value: 900, kg: 2 });
  const it = makeItem(m, sword); assert.equal(it.name, 'Blade'); assert.equal(it.minDamage, 9); assert.equal(it.maxDamage, 20); assert.equal(it.value, 900); assert.deepEqual(it.enchantments, [{ type: 6, param: 1 }]); assert.equal(it.kit, `${m.id}:${sword.id}`);
  for (const s of L.ITEM_SORTS) { assert.ok(itemBases(s).length > 5); assert.ok(makeItem(m, L.newThing('items', 'x', { sort: s, t: itemBases(s)[0].t, g: itemBases(s)[0].g, mat: s === 'armor' ? 0x200 : 1 }))); }
  const sp = makeSpell(m, L.newThing('spells', 'Zap', { el: 3, range: 2, fx: [{ t: 4, s: 0, lo: 30, hi: 10, up: 2 }] })); assert.ok(sp.index < -1e6); assert.equal(sp.effects[0].magnitudeBaseLow, 10); assert.equal(makeSpell(m, L.newThing('spells', 'None', {})), null);
  assert.ok(effectList().length > 60); assert.ok(powerList().every((p) => p.ps.length));
  const rec = { entity: { health: 10, maxHealth: 10, name: 'Bear' } }; shapeFoe(m, m.creatures[0], rec); shapeFoe(m, m.creatures[0], rec);
  assert.equal(rec.entity.maxHealth, 20); assert.equal(rec.entity.kitSize, 1.5); assert.equal(rec.entity.properName, 'Thief'); assert.equal(rec.entity.items.length, 1); assert.equal(rec.entity.kitFoe, `${m.id}:${beast.id}`);
});
test('a made dungeon is one of the game\u2019s own blocks, and an original block is read back whole', () => {
  const { m, beast } = made(), d = L.newThing('dungeons', 'Deep', { water: -3, objs: [{ i: 1, k: 'm', m: 55006, at: [0, 0, 0], d: 'DOR', lk: 3 }, { i: 2, k: 'm', m: 61000, at: [4, 1, 2], r: [0, 90, 0], u: { f: 8, ax: 4, du: 20, mg: 512, tr: 2, nx: 1 } }, { i: 3, k: 's', at: [1, 1, 1] }, { i: 4, k: 'x', at: [3, 0, 3] }, { i: 5, k: 'e', at: [6, 0, 6], foe: { c: beast.id } }, { i: 6, k: 't', at: [2, 0, 2] }, { i: 7, k: 'l', at: [2, 3, 2], rad: 9 }, { i: 7, k: 'nope', at: [0, 0, 0] }] });
  const block = blockOf(d, (f) => (f.c ? 4 : f.b)), loc = locationOf(m, d), g = layoutDungeon(loc, blocksWith(null, block), () => ({ positions: new Float32Array(9), doors: [] })), l = g.blocks[0].layout;
  assert.ok(isKitDungeon(loc)); assert.ok(g.startMarker); assert.equal(l.actionDoors.length, 1); assert.equal(l.actionDoors[0].startingLockValue, 6); assert.equal(l.placements.length, 2); assert.equal(l.waterLevel, 120);
  assert.equal(l.actionLinks.get(2).action.nextObject, 1); assert.equal(l.actionLinks.get(1).action.actionFlag, 18); assert.equal(l.markers.find((x) => x.record === 15).factionOrMobileId, 4);
  const back = roomFrom(block, [0, 0, 0], 1); assert.equal(back.length, 7); assert.deepEqual(back.find((x) => x.m === 61000).u, { ...d.objs[1].u }); assert.equal(back.find((x) => x.d).lk, 3); assert.equal(back.find((x) => x.d).u.f, 18); assert.ok(back.every((x) => L.cleanObj(x)));
});
test('the console names what would not work, and nothing in a sound mod', () => {
  const { m, q } = made(); assert.deepEqual(L.checkMod(m), []);
  m.quests[0].stages[1].goal.item = 'gone1'; m.talks[0].nodes[0].opts[0].to = 'gone2'; m.dungeons.push(L.newThing('dungeons', 'D', {})); m.quests.push(L.newThing('quests', 'Q', {}));
  const keys = L.checkMod(m).map((f) => f.k); for (const k of ['missing', 'noLine', 'empty', 'noArrive', 'noExit', 'noSteps']) assert.ok(keys.includes(k), k);
  assert.ok(L.checkMod(m).every((f) => typeof FAULT_WORD[f.k](f.p) === 'string')); assert.equal(L.usersOf(m, q.id)[0].kind, 'talks');
});
test('every word of the vocabulary is said', () => {
  for (const [table, say] of [[L.ASKS, ASK_WORD], [L.DOES, DO_WORD], [L.GOALS, GOAL_WORD], [L.WHENS, WHEN_WORD]]) assert.deepEqual(Object.keys(table).sort(), Object.keys(say).sort());
  for (const k of L.KINDS) for (const w of [KIND_WORD, ONE_WORD, KIND_HELP]) assert.ok(w[k]().length > 2);
});
test('the hand: a ray finds a face, an edge meets its neighbour, an arrow is followed', () => {
  assert.equal(rayBox([0, 0, -5], [0, 0, 1], [-1, -1, -1, 1, 1, 1]), 4); assert.equal(rayBox([5, 0, -5], [0, 0, 1], [-1, -1, -1, 1, 1, 1]), null);
  const p = [-1, -1, 0, 1, -1, 0, 0, 1, 0], m = matrixOf({ at: [0, 2, 3] }); assert.ok(Math.abs(rayMesh([0, 2, -1], [0, 0, 1], p, [0, 1, 2], m) - 4) < 1e-6); assert.equal(rayMesh([0, 2, -1], [0, 0, 1], p, [0, 1, 2], m, 1), null);
  assert.deepEqual(magnet([0, 0, 0, 2, 2, 2], [[2.3, 0, 0, 4, 2, 2]]).map((v) => Math.round(v * 10) / 10), [0.3, 0, 0]); assert.deepEqual(magnet([0, 0, 0, 2, 2, 2], [[9, 0, 0, 12, 2, 2]]), [0, 0, 0]);
  assert.ok(Math.abs(alongAxis([3, 0, -5], [0, 0, 1], [0, 0, 0], [1, 0, 0]) - 3) < 1e-6); assert.deepEqual(rayFloor([0, 4, 0], [0, -1, 0], 1), [0, 1, 0]);
});
test('the Test button starts a made character where its maker said', () => { assert.equal(testEntryById('kit').kit, true); assert.ok(testEntryById('kit').preset); assert.ok(testStartsOutdoors('kit')); assert.deepEqual(testStartLocation('kit'), { region: 'Daggerfall', loc: 'Daggerfall' }); });
