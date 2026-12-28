// TOWN POLITICS, THE TOWN HALL: its ledger, the defences set from it, the engines at work, and the townspeople nobody can kill.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../../../src/systems/politics/workerLaw.js';
import * as V from '../../../src/systems/politics/villageLaw.js';
import * as L from '../../../src/systems/politics/townLaw.js';
import * as B from '../../../src/systems/politics/townWorks.js';
import { createTownPolitics, _politicsForTests, POLITICS_VENDOR } from '../../../src/systems/politics/townPolitics.js';
import { restoreModSaveRecords, modSaveRecords } from '../../../src/systems/modSaveData.js';
import { mix } from '../../../src/systems/cityEvents/cityEventLaw.js';

const soul = (i, over = {}) => ({ id: `L9.${i}`, seed: mix(9, i), name: `N${i}`, job: 'labourer', temper: 1, social: 0.5, pious: 0.2, drink: 0.2, ...over });
const AT = { name: 'Aford', px: 100, py: 100, type: 2, region: 17 }, K = '100,100';

function game() {
  restoreModSaveRecords({ [POLITICS_VENDOR]: { v: 1 } });
  const g = { day: 1000, minute: 720, gold: 1e6, said: [], replans: 0, sheet: null, land: { n: [400, 0, 400], yaw: 90 }, win: null, folk: Array.from({ length: 80 }, (_, i) => ({ ...soul(i), town: 9, roll: 'h' })) };
  g.pol = createTownPolitics({ solo: true, on: () => true, day: () => g.day, minute: () => g.minute, places: () => [AT], here: () => AT, outdoors: () => true, region: () => 17, regionName: () => 'Daggerfall', rulesRegion: () => false, who: () => 'me1', name: () => 'V', level: () => 10, personality: () => 60, speech: () => 40,
    pay: (n) => (g.gold < n ? false : ((g.gold -= n), true)), give: (n) => { g.gold += n; }, say: (x) => g.said.push(x), choose: (lines, options) => { g.win = { lines, options }; }, person: (s) => `P${s}`, drawn: () => false, danger: () => false, crime: () => 0, offence() {}, disgrace() {}, stealth: () => 10,
    stand: async () => null, inPool: () => false, remove() {}, dead: () => false, roll: () => 0.5, busy: () => false, pixel: () => ({ px: 100, py: 100 }), worksLand: () => ({ n: [0, 0, 0], yaw: 0 }), engineLand: () => g.land, hallWay: () => ({ east: -30, north: 30, m: 42.4 }),
    residents: () => (g.away ? null : { list: g.folk, sig: `${g.day}`, now: () => 'market', day: () => [[4, 'home'], [7, 'work'], [18, 'tavern']] }), replan: () => { g.replans++; } });
  g.run = async (s) => { for (let i = 0; i < s * 4; i++) { g.pol.frame(0.25); for (let j = 0; j < 6; j++) await Promise.resolve(); } };
  g.rec = () => _politicsForTests().solo.rec[K];
  g.days = async (n) => { for (let i = 0; i < n; i++) { g.day++; await g.run(2); } };
  return g;
}
const ruled = async () => { const g = game(); await g.run(2); g.pol.force('lord'); g.w = g.pol.workers; g.all = () => g.w.soulsOf(K); return g; };


import * as S from '../../../src/systems/politics/siegeLaw.js';
import { createSiegeHost, edgeAt, yawTo } from '../../../src/scenes/siegeHost.js';
import { turned } from '../../../src/systems/gear/homestead.js';
import { setTownGround } from '../../../src/systems/politics/townWorks.js';
import { setPlayerDoor } from '../../../src/systems/playerDoor.js';
import { buildEngineModel, buildWorksModel } from '../../../src/world/townWorksModel.js';
import { lastBreath, essentialOn } from '../../../src/systems/essentialFolk.js';
import { createTownFight } from '../../../src/systems/townFight.js';
import { FEATURES, checkFeature } from '../../../src/systems/features.js';

const whole = (v) => assert.ok(!/undefined|NaN|\{\w+\}|\[object/.test(JSON.stringify(v)), JSON.stringify(v).match(/.{50}(undefined|NaN|\{\w+\}|\[object).{20}/)?.[0]);
const page = (g, tab, id = null) => g.pol.townHall.ledger.view(tab, id);

test('TOWN HALL: anybody may read the ledger: the people, the work, the resources, the defences; only the lord gives work from it', async () => {
  const g = game(); await g.run(2); assert.equal(g.pol.townHall.open(K), true); assert.match(g.said.at(-1), /villagers/);
  for (const tab of g.pol.townHall.ledger.tabs()) whole(page(g, tab.id));
  let s = JSON.stringify(page(g, 'folk', g.folk[3].id)); for (const x of ['N3', 'Strength', 'at the market', 'Their day']) assert.ok(s.includes(x), x); assert.ok(!s.includes('Give them work'));
  s = JSON.stringify(page(g, 'work')); assert.ok(s.includes('Out of work') && s.includes('Labourer')); assert.match(JSON.stringify(page(g, 'goods')), /Food \(\+\d/);
  const book = page(g, 'goods').blocks[0].items.map((x) => x.value); assert.ok(book.every((n) => n > 0), 'a town with a lord of its own has a store');
  g.pol.force('lord'); assert.ok(JSON.stringify(page(g, 'folk')).includes('Give them work')); for (const tab of g.pol.townHall.ledger.tabs()) whole(page(g, tab.id));
});
test('DEFENCES: placed for gold and the store\'s wood, turned, taken down for half, never past the town\'s most; the save keeps them', async () => {
  const g = await ruled(), H = g.pol.townHall; g.rec().st = { wood: 20, fruit: 0, ore: 10 }; let gold = g.gold;
  assert.equal(H.set(K, 'ballista'), true); assert.equal(g.gold, gold - S.ENGINES.ballista.gold); assert.equal(g.rec().st.wood, 8); assert.deepEqual(g.rec().tr[0], { e: 'ballista', n: [400, 0, 400], yaw: 90, i: 1 });
  gold = g.gold; g.rec().st = { wood: 0, fruit: 0, ore: 0 }; assert.ok(H.costOf(K, 'spikes').gold > S.ENGINES.spikes.gold, 'what the store lacks is bought'); H.set(K, 'spikes'); assert.equal(g.rec().tr.length, 2);
  H.turn(K, 1); assert.equal(g.rec().tr[0].yaw, 135); gold = g.gold; H.down(K, 1); assert.equal(g.gold, gold + 200); assert.equal(g.rec().tr.length, 1);
  g.land = null; assert.equal(H.set(K, 'fire'), false); g.land = { n: [0, 0, 0], yaw: 0 }; for (let i = 0; i < 30; i++) H.set(K, 'spikes'); assert.equal(g.rec().tr.length, S.enginesMost(AT));
  const was = JSON.stringify(g.rec().tr); restoreModSaveRecords(JSON.parse(JSON.stringify(modSaveRecords()))); assert.equal(JSON.stringify(g.rec().tr), was); assert.equal(S.cleanEngines([{ e: 'toString', n: [0, 0, 0], i: 1 }, null, { e: 'fire', n: [0, NaN, 0], i: 2 }]), null);
  const gr = g.pol.ground(); assert.equal(gr.own, true); assert.equal(gr.set.length, S.enginesMost(AT)); assert.equal(H.set('1,1', 'fire'), false);
});
test('DEFENCES: another lord\'s are what the town affords, the same each time, and loose only while it is stormed', async () => {
  const g = game(); await g.run(2); const a = g.pol.ground(); assert.equal(a.own, false); assert.equal(a.war, false); assert.ok(a.theirs.length >= 1); assert.deepEqual(a.theirs, g.pol.ground().theirs);
  assert.ok(S.lordsEngines({ ...AT, type: 0 }, 80).length > S.lordsEngines({ ...AT, type: 2 }, 10).length); assert.deepEqual(S.lordsEngines(AT, 0), []);
});
const field = (ground, foes = [], feet = [0, 0, 0]) => {
  const f = { feet, me: 0, hurts: [], said: [], opened: null, touched: null };
  setTownGround({ ground: () => ground, rect: () => ({ x0: -60, x1: 60, z0: -60, z1: 60 }), hurt: (n) => { f.me += n; }, say: (x) => f.said.push(x), touch: (...x) => { f.touched = x; } });
  setPlayerDoor({ foes: () => foes, feet: () => f.feet, hurtFoe: (x, n) => { f.hurts.push(n); x.entity.health -= n; if (x.entity.health <= 0) x.dead = true; }, isPuppet: () => false });
  f.host = createSiegeHost({ camera: () => ({ feet: f.feet, yaw: 0 }), renderer: null, picture: () => null, posOf: (w) => w.n, taken: () => [], span: () => ({ lo: 0, hi: 0.2 }), rand: () => 0.5,
    host: { collider: () => ({ heightAt: () => 0, raycast: () => Infinity, addMesh() {}, removeBucket() {} }), toNatives: (p) => p, landOk: () => true, meshes: { getGpuMesh: async () => null } } });
  let ms = 1000; f.run = (s) => { for (let i = 0; i < s * 30; i++) f.host.tick((ms += 1000 / 30)); }; return f;
};
const foe = (x, z, hp = 500) => ({ entity: { health: hp, maxHealth: hp }, ai: { feet: [x, 0, z], isHostile: true }, dead: false });
test('TOWN HALL: anybody may ask the way to it', async () => { const g = game(); await g.run(2); g.pol.townHall.way(); assert.match(g.said.at(-1), /42 metres to the north-west/); });
test('SIEGE: the hall finds its ground outside the town, facing it, and each engine its own place', () => {
  const f = field({ k: 'a', own: false, war: false, seed: 77, set: null, theirs: ['ballista', 'spikes', 'launcher'] }); f.run(8); const h = f.host.hall(), b = f.host.book('a');
  assert.ok(h && Math.max(Math.abs(h.n[0]), Math.abs(h.n[2])) >= 72, JSON.stringify(h)); const [fx, fz] = turned(h.yaw, 0, 1); assert.ok(fx * -h.n[0] + fz * -h.n[2] > 0, 'its door to the town'); assert.equal(h.yaw % 90, 0); assert.equal(b.spots.length, 7); assert.equal(f.host.standing(), 3);
  assert.deepEqual(f.host.hall(), h); f.run(60); assert.equal(f.me, 0, 'at peace nothing is loosed');
});
test('SIEGE: the lord\'s own engines shoot who is hostile, a trap goes off under them, and the player is never hit', () => {
  const near = foe(10, 10), far = foe(0, 300), friend = { ...foe(8, 8), ai: { feet: [8, 0, 8], isHostile: false } }, on = foe(-20, 0.5);
  const f = field({ k: 'b', own: true, war: false, seed: 5, set: [{ e: 'ballista', n: [0, 0, -5], yaw: 0, i: 1 }, { e: 'launcher', n: [5, 0, -5], yaw: 0, i: 2 }, { e: 'catapult', n: [0, 0, -25], yaw: 0, i: 3 }, { e: 'spikes', n: [-20, 0, 0], yaw: 0, i: 4 }], theirs: [] }, [near, far, friend, on]); f.run(12);
  assert.ok(near.entity.health < 500 && on.entity.health < 500, `${near.entity.health} ${on.entity.health}`); assert.equal(far.entity.health, 500); assert.equal(friend.entity.health, 500); assert.equal(f.me, 0);
  assert.equal(f.host.targets().length, 2); assert.equal(f.host.activate('siege:b:1'), true); assert.deepEqual(f.touched, ['b', 1, 'ballista']);
});
test('SIEGE: a stormed town\'s engines hit the player who stands still, and may be broken', () => {
  const g = { k: 'c', own: false, war: true, seed: 9, set: null, theirs: ['ballista'] }, f = field(g); f.run(8); const at = f.host.book('c').spots[0].n; f.feet = [at[0], 0, at[2] - 6]; f.run(12);
  assert.ok(f.me >= S.ENGINES.ballista.me, String(f.me)); const had = f.me; assert.equal(f.host.activate('siege:c:0'), true); f.run(12); assert.ok(f.me <= had + S.ENGINES.ballista.me); assert.equal(f.host.standing(), 0); g.war = false; f.run(1); assert.equal(f.host.standing(), 1);
});
test('SIEGE: models are whole, the edge goes all the way round, a yaw looks where it is told', () => {
  for (const id of [...S.ENGINE_IDS, 'bolt', 'shaft', 'stone']) assert.ok(buildEngineModel({ id, up: true }).positions.length > 0, id); assert.ok(buildWorksModel({ id: 'hall', level: 1 }).positions.length > 500);
  const r = { x0: 0, x1: 10, z0: 0, z1: 20 }; for (let i = 0; i < 60; i++) { const [x, z] = edgeAt(r, i / 60, 5); assert.ok(x < 0 || x > 10 || z < 0 || z > 20, `${x} ${z}`); }
  for (const [x, z] of [[1, 0], [0, 1], [-1, -1]]) { const y = yawTo(x, z) * Math.PI / 180, a = Math.sin(y), b = Math.cos(y); assert.ok((a * x + b * z) / Math.hypot(x, z) > 0.99); }
});
test('ESSENTIAL: a townsperson beaten to the last yields and goes back to their day, whatever struck them', async () => {
  assert.equal(essentialOn(), true); const e = lastBreath({ health: 20 }); e.health -= 500; assert.equal(e.health, 1); e.health = 0; assert.equal(e.health, 1);
  const pool = [], out = { killed: 0, back: 0, said: [] }, res = { id: 'r1', name: 'Ann' }, person = { living: { res, town: { lend() {}, back() { out.back++; } } } };
  const T = createTownFight({ stand: async () => { const f = { entity: { items: [], health: 30 }, ai: { feet: [1, 0, 1] }, dead: false }; pool.push(f); return f; }, take() {}, remove: (f) => pool.splice(pool.indexOf(f), 1), foes: () => pool, killed: () => out.killed++, say: (x) => out.said.push(x), playerLevel: () => 5 });
  const f = await T.provoke({ person, pos: [0, 0, 0] }); T.step([0, 0, 0]); assert.equal(T.standing().length, 1); f.entity.health -= 9999; T.step([0, 0, 0]); assert.deepEqual([out.killed, out.back, pool.length], [0, 1, 0]); assert.match(out.said[0], /yields/);
});
test('ESSENTIAL: the settings row is whole', () => { checkFeature(FEATURES.find((f) => f.id === 'dff-essential')); });
test.after(() => { setPlayerDoor(null); setTownGround(null); });
