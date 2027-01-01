// COMMAND MODE (Daggerfall Ultimate): soldiers who walk with the player, the horse's words, and the bar that says them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTownPolitics, _politicsForTests, POLITICS_VENDOR, ESCORT_MOST, HIRE_PRICE } from '../../../src/systems/politics/townPolitics.js';
import { restoreModSaveRecords, modSaveRecords } from '../../../src/systems/modSaveData.js';
import { horseActs, horseSays, menActs, menSay, padOf, COMMAND_PAD, createCommandBar } from '../../../src/ui/commandBar.js';
import { HORSE_MODE, TRANSPORT } from '../../../src/systems/horse/horseCartLaw.js';
import { SYSTEM_PANES, ACTION_PANES, SYSTEM_MODES } from '../../../src/ui/enhanced/enhancedMenu.js';
import { MODES } from '../../../src/player/interactionMode.js';

const AT = { name: 'Aford', px: 100, py: 100, type: 0, region: 17 }, K = '100,100';
function game({ save = { v: 1 } } = {}) {
  restoreModSaveRecords({ [POLITICS_VENDOR]: save });
  const g = { gold: 1000, said: [], pool: [], out: true, here: AT, dead: false, feet: [0, 0, 0] };
  g.pol = createTownPolitics({ solo: true, on: () => true, day: () => 1000, minute: () => 720, places: () => [AT], here: () => g.here, outdoors: () => g.out, region: () => 17, regionName: () => 'Daggerfall', rulesRegion: () => false, who: () => 'me1', name: () => 'Me', level: () => 5, personality: () => 50, speech: () => 50, gold: () => g.gold,
    pay: (n) => (g.gold < n ? false : ((g.gold -= n), true)), give() {}, say: (x) => g.said.push(x), choose() {}, person: (s) => `P${s}`, drawn: () => false, danger: () => false, crime: () => 0, offence() {}, disgrace() {}, roll: () => 0.5, busy: () => false, pixel: () => ({ px: 100, py: 100 }), residents: () => null,
    feet: () => g.feet, ahead: () => [0, 1], inPool: (f) => g.pool.includes(f), remove: (f) => { g.pool = g.pool.filter((x) => x !== f); }, dead: () => g.dead,
    stand: async (hit) => { const f = { ai: { feet: [0, 0, 0] }, entity: { health: 50, maxHealth: 50, damageScale: 1 }, hit }; g.pool.push(f); return f; } });
  g.run = async (s) => { for (let i = 0; i < s * 4; i++) { g.pol.frame(0.25); for (let j = 0; j < 6; j++) await Promise.resolve(); } };
  g.c = g.pol.command; g.esc = () => _politicsForTests().solo.esc;
  return g;
}

test('COMMAND: soldiers are hired in another lord\'s town, stand with the player, and are paid once', async () => {
  const g = game(); await g.run(2);
  assert.deepEqual(g.c.view().offer, { n: ESCORT_MOST, price: ESCORT_MOST * HIRE_PRICE });
  assert.ok(g.c.bring()); assert.equal(g.gold, 1000 - ESCORT_MOST * HIRE_PRICE);
  await g.run(8);
  assert.equal(g.pool.length, ESCORT_MOST); assert.ok(g.pool.every((f) => f.hit.spawn.allied && f.ai.follow));
  assert.equal(g.c.view().offer, null); assert.equal(g.c.bring(), false);
  g.c.dismiss(); assert.equal(g.pool.length, 0); assert.equal(g.esc(), null);
  g.gold = 10; assert.equal(g.c.bring(), false); assert.equal(g.gold, 10); assert.equal(g.esc(), null);
});
test('COMMAND: the player\'s own come free, are taken from the town, and those who live go home', async () => {
  const g = game(); await g.run(2); g.pol.force('lord'); await g.run(1);
  const men = () => Number(g.pol.card(100, 100)[1].match(/(\d+)\D*$/)[1]), was = men();
  assert.equal(g.c.view().offer.price, 0); g.c.bring(); assert.equal(g.gold, 1000); assert.equal(men(), was - ESCORT_MOST);
  await g.run(8);
  g.pool[0].dead = true; await g.run(1);
  assert.equal(g.c.view().n, ESCORT_MOST - 1);
  g.c.dismiss(); assert.equal(men(), was - 1);
});
test('COMMAND: each order gives its place; sent somewhere they hold that ground, and the next order calls them back', async () => {
  const g = game(); await g.run(2); g.c.bring(); await g.run(8);
  const far = (z) => g.pool.every((f) => Math.abs(f.ai.follow.feet()[2] - z) < 12);
  assert.ok(far(0));
  assert.ok(g.c.go([0, 0, 40])); await g.run(1); assert.equal(g.c.view().order, 'go'); assert.ok(far(40));
  g.c.go([0, 0, -40]); await g.run(1); assert.ok(far(-40), 'sent on to another place');
  assert.equal(g.c.go(null), false); assert.equal(g.c.go([NaN, 0, 0]), false);
  g.c.order('hold'); await g.run(1); assert.equal(g.c.view().order, 'hold'); assert.ok(far(0));
  g.c.order('charge'); await g.run(1); assert.ok(g.pool.every((f) => f.ai.follow.leash === 40), 'they come back from a charge');
  g.c.order('nonsense'); assert.equal(g.c.view().order, 'charge');
});
test('COMMAND: indoors nobody is stood; out again they are; all dead, it is over; the player dead, the living go home', async () => {
  const g = game(); await g.run(2); g.c.bring(); await g.run(8);
  g.out = false; g.pool = []; await g.run(40); assert.equal(g.pool.length, 0); assert.equal(g.c.view().n, ESCORT_MOST, 'none lost for a door');
  g.out = true; await g.run(8); assert.equal(g.pool.length, ESCORT_MOST);
  for (const f of g.pool) f.dead = true; await g.run(1);
  assert.equal(g.esc(), null); assert.match(g.said.at(-1), /have fallen/);
  g.c.bring(); await g.run(8); g.dead = true; await g.run(1); assert.equal(g.esc(), null);
});
test('COMMAND: kept in the save, stood again after a load; a broken record is nobody', async () => {
  const g = game(); await g.run(2); g.c.bring(); await g.run(8);
  const save = JSON.parse(JSON.stringify(modSaveRecords()[POLITICS_VENDOR]));
  const h = game({ save }); await h.run(8);
  assert.equal(h.pool.length, ESCORT_MOST);
  for (const esc of [{ k: 5, n: 2 }, { k: null, n: -1 }, { k: null, n: 1.5 }, 'x', { n: 2 }]) { const x = game({ save: { ...save, solo: { ...save.solo, esc } } }); assert.equal(x.esc(), null); }
  assert.equal(game({ save: { ...save, solo: { ...save.solo, esc: { k: null, n: 900 } } } }).esc().n, ESCORT_MOST);
});
test('COMMAND: the horse\'s tiles and words follow what it does', () => {
  const h = { hasHorse: true, horseName: 'Ash', transport: TRANSPORT.Foot, horseMode: HORSE_MODE.FollowingPlayer, horseAt: null };
  assert.equal(horseSays(h), 'Ash: follows you'); assert.ok(horseActs(h).find((a) => a.id === 'horse:follow').on);
  assert.equal(horseSays({ ...h, horseMode: HORSE_MODE.LooseStationary, horseAt: 12 }), 'Ash: waits, 12 m away');
  const up = horseActs({ ...h, transport: TRANSPORT.Horse }); assert.equal(up.find((a) => a.id === 'horse:mount').label, 'Get down'); assert.ok(up.find((a) => a.id === 'horse:stay').off);
  assert.deepEqual(horseActs({ hasHorse: false }), []); assert.deepEqual(horseActs(null), []);
});
test('COMMAND: with nobody along the bar offers only who may come; in a battle it gives the orders', () => {
  const m = { on: true, n: 0, battle: null, order: 'follow', orders: { follow: 'a', hold: 'b', charge: 'c', back: 'd' }, form: 'Line', offer: { n: 6, price: 300 } };
  assert.deepEqual(menActs(m).map((a) => a.id), ['men:bring']);
  assert.deepEqual(menActs({ ...m, offer: null }), []); assert.match(menSay({ ...m, offer: null }), /Go to a town/);
  assert.deepEqual(menActs({ ...m, offer: null, battle: { friends: 9, foes: 8 } }).map((a) => a.id), ['men:follow', 'men:hold', 'men:go', 'men:charge', 'men:back', 'men:form']);
  assert.deepEqual(menActs(null), []);
});
test('COMMAND: Build stands in the System list, squad and gambits on the Town tab, the other modes on the Mode button, and each starts something the world knows', () => {
  for (const act of Object.values(SYSTEM_MODES)) { if (act.startsWith('mode:')) assert.ok(MODES.includes(act.slice(5)), act); }
  const world = readFileSync(new URL('../../../src/scenes/world.js', import.meta.url), 'utf8');
  const at = world.indexOf('const ringMode = () => {'); assert.ok(at > 0);
  const ring = [...(/ring = \[([^\]]*)\]/.exec(world.slice(at, at + 900))?.[1] ?? '').matchAll(/'(\w+)'/g)].map((m) => m[1]);
  assert.deepEqual(ring, ['tactical', 'command', 'dwemer']); assert.match(world, /cycleMode: \(\) => ringMode\(\)/);
  const ids = [...SYSTEM_PANES, ...ACTION_PANES].map(([id]) => id);
  for (const id of Object.keys(SYSTEM_MODES)) assert.equal(ids.filter((x) => x === id).length + ring.filter((x) => x === id).length, 1, `${id}: one place, and only one`);
  assert.match(world, /act === 'command'/); assert.match(world, /act\.startsWith\('mode:'\)\) setInteractionMode/);
});
test('COMMAND: on the arrows and A X B Y, one command a button; the rest keep their own work', () => {
  for (const who of ['horse', 'men']) { const b = Object.entries(COMMAND_PAD).filter(([id]) => id.startsWith(who)).map(([, x]) => x); assert.equal(new Set(b).size, b.length, who); }
  const m = { on: true, n: 6, battle: null, order: 'hold', orders: { follow: 'a', hold: 'b', charge: 'c', back: 'd' }, form: 'Wedge', offer: null };
  const p = padOf(menActs(m));
  assert.deepEqual(Object.keys(p).sort(), ['A', 'B', 'Down', 'Left', 'Right', 'Up', 'X']); assert.ok(p.X.on); assert.equal(p.Left.label, 'Wedge');
  assert.deepEqual(Object.keys(padOf(horseActs({ hasHorse: true, transport: TRANSPORT.Horse, horseMode: 2 }))), ['Y'], 'in the saddle only getting down');
  assert.equal(createCommandBar({ press() { assert.fail(); }, close() {}, doc: /** @type {any} */ ({}) }).hit('A'), false, 'the bar down: nobody is told');
  const phone = readFileSync(new URL('../../../android/web/android.js', import.meta.url), 'utf8');
  for (const b of Object.values(COMMAND_PAD)) assert.match(phone, new RegExp(`p_${b}:`));
});
