// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../../src/systems/downfall/downfallLaw.js';
import { createDownfall } from '../../src/scenes/downfallHost.js';
import { MOBILE_TYPES as M } from '../../src/characters/mobile/mobileTypes.js';
import { DeathScreen } from '../../src/ui/deathScreen.js';
import { modSaveRecords, restoreModSaveRecords } from '../../src/systems/modSaveData.js';

const flush = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };
function game(over = {}) {
  D.setRecord(null);
  const g = { day: 100, gold: 500, bank: 0, items: [{ templateIndex: 1, value: 300, n: 'sword', group: 'Weapons', equipSlot: 1 }, { templateIndex: 2, value: 90, n: 'ring' }, { templateIndex: 3, value: 5, n: 'torch' }, { templateIndex: 4, value: 40, n: 'shirt', equipSlot: 7 }, { templateIndex: 5, n: 'quest', questItem: true }], foes: [], said: [], wrote: [], win: null, at: [0, 0, 0], by: { type: M.Rogue }, dice: 0.1, armed: false, pal: null, street: false, sneak: false };
  g.p = { health: 50, maxHealth: 50, stats: { speed: 50, strength: 50 }, activeEffects: [] };
  g.d = { roll: () => g.dice, on: () => true, ready: () => true, outside: () => true, busy: () => !!g.win, killer: () => g.by, felledBy: () => { g.felled = true; }, friend: () => g.pal, lair: () => '5,5', townName: () => 'Aldleigh', fiefs: () => 0, street: () => g.street, write: (k, x, c) => { g.wrote.push([k, c]); return `e${g.wrote.length}`; },
    day: () => g.day, night: () => false, name: () => 'Vishesh', level: () => 5, entity: () => g.p, person: () => 'Berich Ash', stealth: () => 40, speech: () => 40, sneaking: () => g.sneak, feet: () => g.at, pack: (arms) => g.items.filter((i) => !i.questItem && (i.equipSlot == null || (arms && i.group === 'Weapons'))), worth: (i) => i.value ?? 0, label: (i) => i.n,
    remove: (l) => { g.items = g.items.filter((i) => !l.includes(i)); }, give: (l, n) => { g.items.push(...l); g.gold += n; }, takeGold: (s) => { const n = Math.floor(g.gold * s); g.gold -= n; return n; }, pay: (n) => (g.gold < n ? false : ((g.gold -= n), true)), bank: () => g.bank, payBank: (n) => (g.bank < n ? false : ((g.bank -= n), true)), arm: () => { g.armed = true; }, untilNight: () => {}, pass: (h) => { g.day += h / 24; }, wilds: () => ({ x: 9, y: 9 }), toNatives: (p) => p.map((x) => x * 40), fromNatives: (p) => p.map((x) => x / 40), fit: () => { g.p.health = Math.max(g.p.health, 30); },
    stand: async (hit) => { const f = { ai: { feet: [3, 0, 3], isHostile: true }, entity: { health: 30, maxHealth: 30 }, mobileType: hit.mobileType }; g.foes.push(f); return f; }, inPool: (f) => g.foes.includes(f), remove_: (f) => { g.foes = g.foes.filter((x) => x !== f); }, danger: () => false, say: (s) => g.said.push(s), choose: (lines, options) => { g.win = { lines, options }; }, ...over };
  g.h = createDownfall(g.d); g.h.frame(0.6);
  g.fall = (kind) => { const f = g.h.fell(kind ?? null); const b = g.h.begin(); return b ? g.h.wake(b, g.h.land(b, { x: 1, y: 1 })) : f; };
  g.run = async (n = 4) => { for (let i = 0; i < n; i++) { g.h.frame(0.5); await flush(); } };
  g.press = (re) => { const w = g.win, o = w.options.find((x) => re.test(x.label)); assert.ok(o, `${re} in ${w.options.map((x) => x.label)}`); g.win = null; o.action(); };
  g.names = () => g.items.map((i) => i.n).sort().join();
  return g;
}
const ALL = 'quest,ring,shirt,sword,torch';

test('BEATEN, NOT DEAD: who strikes you down decides', () => {
  assert.equal(D.sortOf(M.Orc), 'orc'); assert.equal(D.sortOf(M.Rat), 'beast'); assert.equal(D.sortOf(M.Thief), 'person'); assert.equal(D.sortOf(M.Knight_CityWatch), 'watch'); assert.equal(D.sortOf(null), 'none');
  assert.equal(D.fateOf({ sort: 'person', dice: 10 }), 'taken'); assert.equal(D.fateOf({ sort: 'person', dice: 10, days: 1 }), 'robbed'); assert.equal(D.fateOf({ sort: 'person', dice: 60, thief: true }), 'wounded'); assert.equal(D.fateOf({ sort: 'beast', dice: 10 }), 'wounded'); assert.equal(D.fateOf({ sort: 'watch', dice: 1 }), null); assert.equal(D.fateOf({ sort: 'none', dice: 1 }), null); assert.equal(D.fateOf({ sort: 'beast', dice: 1, captive: true }), 'thrown');
});
test('BEATEN, NOT DEAD, a prisoner: stripped but for the clothes and the quest; the bank may buy you out', async () => {
  const g = game(); g.bank = 5000; const said = g.fall(); assert.match(said[0], /hands tied/); assert.equal(g.names(), 'quest,shirt'); assert.equal(g.gold, 0); assert.equal(D.record().stash.length, 3);
  await g.run(); assert.equal(g.foes.length, 3); assert.ok(g.foes.every((f) => f.ai.isHostile === false)); assert.equal(g.foes[0].entity.displayNameOverride, 'Berich Ash'); assert.match(g.win.lines[0], /ransom/);
  g.press(/ransom/); assert.equal(g.names(), ALL); assert.equal(g.bank, 5000 - D.ransomOf(5)); assert.equal(g.gold, 0); assert.equal(g.foes.length, 0); assert.equal(g.h.captive, false); assert.deepEqual(g.wrote, [['dftaken', undefined], ['dfransom', 'e1']]);
});
test('BEATEN, NOT DEAD, a prisoner may fight, walk off unseen, be caught thrice, work, or be fetched by a friend', async () => {
  let g = game(); g.fall(); await g.run(); g.press(/fight all/); assert.ok(g.armed && g.foes.every((f) => f.ai.isHostile)); for (const f of g.foes) f.dead = true; await g.run(1); assert.equal(g.names(), ALL); assert.equal(g.gold, 500); assert.equal(g.wrote.at(-1)[0], 'dfbroke');
  g = game(); g.fall(); await g.run(); g.press(/Look around/); g.sneak = true; g.at = [30, 0, 0]; await g.run(3); assert.equal(g.h.camp.alarm, false); g.at = [70, 0, 0]; await g.run(1); assert.equal(g.h.captive, false); assert.equal(D.record().thief.items.length, 3); assert.equal(g.names(), 'quest,shirt');
  g = game(); g.fall(); await g.run(); g.press(/Look around/); g.dice = 0.99; g.at = [30, 0, 0]; await g.run(1); assert.equal(g.h.camp.alarm, true, 'seen'); g.at = [90, 0, 0]; await g.run(1); assert.equal(g.h.captive, false);
  g = game(); g.fall(); g.dice = 0.99; for (let i = 0; i < 3; i++) { await g.run(8); g.press(/slip away/); } assert.equal(g.h.captive, false); assert.ok(g.p.health > 0 && g.p.health < 20); assert.equal(D.record().thief.n, 'Berich Ash');
  g = game(); g.fall(); await g.run(); g.press(/Work for/); assert.equal(g.names(), 'quest,ring,shirt,torch', 'the best stays'); assert.equal(g.day, 102);
  g = game(); g.pal = 'Mira Bell'; g.fall(); await g.run(); g.dice = 0.99; g.press(/slip away \(100/); assert.equal(g.names(), ALL); assert.match(g.said.at(-1), /Mira Bell/);
});
test('BEATEN, NOT DEAD, robbed: the best is gone, the thief is in a town, and may be fought or paid', async () => {
  const g = game(); g.dice = 0.6; const said = g.fall(); assert.match(said[0], /took 300 gold, ring/); assert.match(said[1], /Aldleigh/); assert.equal(g.gold, 200); assert.equal(g.h.watch()[0].name, 'Berich Ash');
  g.street = true; g.dice = 0.1; await g.run(2); assert.equal(g.win, null, 'not the same day'); g.day++; await g.run(1); g.press(/by force/); await g.run(1); assert.equal(g.foes.length, 1); g.foes[0].dead = true; await g.run(1); assert.equal(g.names(), ALL); assert.equal(g.gold, 500); assert.equal(D.record().thief, null);
  const h = game(); h.dice = 0.6; h.fall(); h.street = true; h.dice = 0.1; h.day += 2; await h.run(1); h.press(/Buy your things/); assert.equal(h.names(), ALL); assert.ok(h.gold < 200);
  const k = game(); k.dice = 0.6; k.fall(); k.day += 60; await k.run(1); assert.equal(D.record().thief, null); assert.equal(k.wrote.at(-1)[0], 'dfsold');
});
test('BEATEN, NOT DEAD, wounded: slower for three days; an avenger goes home satisfied; nobody, no fate', async () => {
  const g = game(); g.by = { type: M.Rat }; assert.match(g.fall()[1], /wounded/); assert.equal(g.p.activeEffects.length, 2); assert.equal(g.names(), ALL); g.fall('wounded'); assert.equal(g.p.activeEffects.reduce((n, e) => n + e.magnitude, 0), 20, 'one wound, not two'); g.day += 3; await g.run(1); assert.equal(g.p.activeEffects.length, 0);
  g.by = { type: M.Assassin, name: 'Mira Bell' }; assert.match(g.fall()[0], /Mira Bell left you for dead/); assert.ok(g.felled); g.by = null; assert.equal(g.h.fell(), null);
});
test('BEATEN, NOT DEAD: struck down as a prisoner you are thrown out; it is all kept in a save; junk is not; the screen says beaten', async () => {
  const g = game(); g.fall(); const save = JSON.parse(JSON.stringify(modSaveRecords())); await g.run(); assert.equal(g.foes.length, 3); assert.match(g.fall()[0], /tired of you/); assert.equal(g.foes.length, 0); assert.equal(D.record().cap, null); assert.equal(D.record().thief.items.length, 3);
  restoreModSaveRecords(save); assert.equal(D.record().cap.by, 'Berich Ash'); assert.equal(D.record().stash.length, 3); g.foes = []; g.win = null; await g.run(); assert.equal(g.foes.length, 3, 'the camp stands again after a load');
  assert.deepEqual(D.clean({ cap: 5, stash: [1, {}], gold: 'x', thief: {}, wound: 1 }), D.fresh());
  g.h.fell('robbed'); const s = new DeathScreen({ offlineRespawn: true, online: false, entity: { goldPieces: 1000 } }); assert.equal(s.beaten, true); assert.equal(s.goldLoss, 0); g.h.begin(); assert.equal(new DeathScreen({ offlineRespawn: true, online: false, entity: { goldPieces: 1000 } }).beaten, false);
});
