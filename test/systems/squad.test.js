import test from 'node:test';
import assert from 'node:assert/strict';
import * as Q from '../../src/systems/squad/squadLaw.js';
import { createSquadDesk, squadRecord, wayTo } from '../../src/systems/squad/squadDesk.js';
import { cleanFollower, cleanWorld } from '../../src/systems/creator/creatorLaw.js';

const rig = (over = {}) => {
  const g = { crew: [], day: 10, gold: 5000, said: [], pack: [{ templateIndex: 120, group: 'Weapons', material: 2, name: 'Longsword' }], next: 1, meat: 0, mended: 0, bodies: [], foes: [], roads: [], me: { feet: [0, 0, 0], entity: { health: 20, maxHealth: 100 } }, worn: null, town: { k: '5,6', name: 'Aford', size: 900 } };
  const desk = { crew: () => g.crew, call: (c) => { if (g.crew.filter((x) => x.st === 'with').length >= Q.SQUAD_SLOTS) return false; c.st = 'with'; return true; }, changed() {}, restand() {}, className: (c) => `class ${c}`, drop: (i) => { g.crew = g.crew.filter((x) => x.i !== i); }, add: (p) => { const c = cleanFollower({ ...p, i: g.next++ }); g.crew.push(c); return c; } };
  g.s = createSquadDesk({ on: () => true, desk: () => desk, day: () => g.day, level: () => 5, town: () => g.town, person: (s, f) => `${f ? 'Ana' : 'Bo'} ${s % 1000}`, gold: () => g.gold, pay: (n) => { if (g.gold < n) return false; g.gold -= n; return true; }, give: (n) => { g.gold += n; },
    gear: { list: () => g.pack, take: (it) => { const i = g.pack.indexOf(it); return i < 0 ? null : g.pack.splice(i, 1)[0]; }, give: (it) => g.pack.push(it), name: (it) => it.name ?? 'thing' }, meat: (n) => { g.meat += n; }, mend: (n) => { g.mended += n; }, bodies: () => g.bodies, me: () => g.me, foes: () => g.foes,
    roads: () => ({ list: g.roads, track: null }), track() {}, wear: (r, w, a) => { g.worn = [w, a]; }, window: (ctrl) => (g.win = { ctrl, done: false, say: (x) => g.said.push(x), ask() {} }), say: (x) => g.said.push(x), roll: () => 0.5, ...over });
  return g;
};
const walk = (g, n) => { for (let i = 0; i < n; i++) g.s.frame(0.5); };

test('WHO IS FOR HIRE: the same people all week, others the next; each with five skills, a trait and a wage', () => {
  const a = Q.forHire('5,6', 3, 900, 5); assert.deepEqual(a, Q.forHire('5,6', 3, 900, 5)); assert.notDeepEqual(a, Q.forHire('5,6', 4, 900, 5)); assert.ok(a.length >= 1 && a.length <= 5);
  for (const x of a) { assert.deepEqual(Object.keys(x.x), [...Q.SKILLS]); assert.ok(Object.values(x.x).every((v) => v >= 1 && v <= 100)); assert.ok(x.w > 0 && x.price === Q.priceOf(x.w)); }
  assert.ok(Q.skillsOf(132, 7).heal > Q.skillsOf(143, 7).heal); assert.equal(Q.jobFor(Q.skillsOf(132, 7)), 'heal');
});
test('HIRED: paid for, called, gone from the list; five walk with the player and the sixth waits at home', () => {
  const g = rig(), n = g.s.offers().length, x = g.s.offers()[0], had = g.gold; assert.ok(g.s.hire(x)); assert.equal(g.gold, had - x.price); assert.equal(g.s.offers().length, n - 1); assert.equal(g.crew[0].st, 'with'); assert.equal(g.crew[0].from, 'Aford');
  for (let i = 0; i < 5; i++) g.crew.push(cleanFollower({ i: 50 + i, name: 'X', c: 144, st: 'home' })); g.gold = 0; assert.equal(g.s.hire({ ...x, id: 'z', price: 5 }), false, 'no gold');
});
test('A DAY: wages are paid, work brings gold and meat and teaches, the unpaid leave after three days with your arms given back - the loyal stay', () => {
  const g = rig(); g.crew = [cleanFollower({ i: 1, name: 'Tam Reed', c: 138, st: 'home', j: 'trade', tr: 'brave', w: 5, x: { fight: 5, scout: 5, heal: 5, craft: 5, trade: 40 } }), cleanFollower({ i: 2, name: 'Una Vey', c: 142, st: 'home', j: 'hunt', tr: 'loyal', w: 5, x: { fight: 5, scout: 60, heal: 5, craft: 5, trade: 5 } })];
  g.crew[0].gw = { templateIndex: 5, name: 'Sword' }; squadRecord().day = -1; squadRecord().gold = squadRecord().meat = 0; g.s.turn(10); g.gold = 10; g.s.turn(11); assert.equal(g.gold, 0); assert.ok(squadRecord().gold > 20); assert.ok(squadRecord().meat >= 2); assert.ok(g.crew[0].x.trade > 40); assert.match(g.said.join(), /brought home/);
  g.s.turn(12); g.s.turn(13); assert.equal(g.crew.length, 2); g.s.turn(14); assert.deepEqual(g.crew.map((c) => c.name), ['Una Vey']); assert.ok(g.pack.some((x) => x.name === 'Sword'), 'the sword came back'); assert.match(g.said.join(), /has not been paid/);
  g.s.open('squad'); const v = g.win.ctrl.view('squad', null); const take = v.blocks[0].items[1].items[0]; take.act(); assert.ok(g.gold > 20 && g.meat >= 2); assert.equal(squadRecord().gold, 0);
});
test('BESIDE YOU: a healer mends the player, the hurt drink once, a scout names a gang and which way, fights teach', () => {
  const g = rig(), c = cleanFollower({ i: 1, name: 'Una Vey', c: 132, st: 'with', x: { fight: 5, scout: 30, heal: 70, craft: 5, trade: 5 }, tr: 'brave' }), rec = { ai: { feet: [2, 0, 0] }, entity: { health: 10, maxHealth: 100 } };
  g.crew = [c]; g.bodies = [{ c, rec }]; g.s.frame(0.5); assert.ok(g.me.entity.health > 20 || rec.entity.health > 10);
  const foe = { ai: { feet: [5, 0, 0], isHostile: true }, entity: {}, dead: false }; g.foes = [foe]; rec.entity.health = 10; walk(g, 1); assert.ok(rec.entity.health > 40); assert.match(g.said.join(), /potion/); rec.entity.health = 10; walk(g, 2); assert.ok(rec.entity.health < 40, 'once');
  foe.dead = true; const f0 = c.x.fight; walk(g, 1); assert.ok(c.x.fight > f0); assert.equal(c.k, 1);
  g.roads = [{ id: 'g', label: 'The Black Hand', mine: 'foe', east: 0, north: 120, n: 4 }]; walk(g, 1); assert.match(g.said.join(), /Una: "The Black Hand to the north\. 4 of them\."/); const n = g.said.length; walk(g, 4); assert.equal(g.said.filter((x) => /Black Hand/.test(x)).length, 1); assert.ok(n);
});
test('ARMED: the player\'s own sword given and taken back, worn when they stand; and all of it saved', () => {
  const g = rig(), c = cleanFollower({ i: 1, name: 'Tam Reed', c: 144, st: 'with' }); g.crew = [c]; const sword = g.pack[0]; g.s.arm(c, sword); assert.equal(c.gw, sword); assert.equal(g.pack.length, 0);
  const rec = { entity: { health: 50, maxHealth: 50 } }; g.s.stood(c, rec, true); assert.equal(g.worn[0], sword); assert.ok(rec.entity.damageScale > 0.8); assert.notEqual(rec.entity.maxHealth, 0);
  const w = cleanWorld(JSON.parse(JSON.stringify({ crew: [{ ...c, j: 'guard', w: 7, k: 3 }] }))).crew[0]; assert.deepEqual(w.gw, sword); assert.equal(w.j, 'guard'); assert.equal(w.w, 7); assert.equal(w.k, 3); assert.deepEqual(w.x, c.x); g.s.strip(c); assert.equal(c.gw, undefined); assert.equal(g.pack.length, 1);
  assert.ok(Q.guardEdge([{ ...c, st: 'home', j: 'guard' }]) > 0); assert.ok(Q.healPace([{ ...c, st: 'home', j: 'heal' }]) > 1);
});
test('THE PAGES: every tab draws with and without somebody picked', () => {
  const g = rig(); g.crew = [cleanFollower({ i: 1, name: 'Tam Reed', c: 144, st: 'home', w: 4 })]; g.roads = [{ id: 'g1', label: 'A caravan', kind: 'merchant', mine: '', east: 500, north: 0, n: 4 }, { id: 'g2', label: 'The Red Wolves', kind: 'gang', mine: 'foe', east: 0, north: -2000, n: 3 }]; g.s.open();
  const v = (tab, at = null) => JSON.stringify(g.win.ctrl.view(tab, at).blocks); assert.match(v('squad'), /Tam Reed/); assert.match(v('squad', 's1'), /Give a weapon/); assert.match(v('hire'), /For hire in Aford/); assert.match(v('hire', `h${g.s.offers()[0].id}`), /gold now, then/); assert.match(v('road'), /500 m, east/); assert.match(v('road', 'rg2'), /toll/); assert.match(v('road', 'rg2'), /2\.0 km to the south/);
  g.town = null; assert.match(v('hire'), /Stand in a village/); assert.equal(wayTo(-1, 1), 'north-west');
});
