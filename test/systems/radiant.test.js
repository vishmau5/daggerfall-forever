import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../../src/systems/radiant/radiantLaw.js';
import { createRadiantStreet, offLine } from '../../src/systems/radiant/radiantStreet.js';
import { radiantTopics } from '../../src/systems/radiant/radiantTopics.js';
import * as L from '../../src/systems/kit/kitLaw.js';

const person = (id, x, z, more = {}) => ({ active: true, res: { id, ...more }, person: { pos: [x, 0, z], yaw: 0 } });
const find = (want) => { for (let i = 0; i < 4000; i++) { const res = { id: `L1.${i}` }; if (want(R.traitsOf(res))) return res.id; } throw new Error('none'); };
const street = (d = {}) => { const log = { shots: [], marks: [], fed: 0, drew: 0, crimes: 0 }, s = createRadiantStreet({ on: () => true, hour: () => 10, lane: () => true, shoot: (_t, a, b) => log.shots.push([a, b]), marks: (_t, l) => log.marks.push(l.length), purse: () => null, fed: () => log.fed++, food: () => [], liking: () => 0, provoke: () => { log.drew++; return true; }, crimes: () => log.crimes, topics: () => [], ...d }); return { s, log }; };
const run = (s, rows, secs, { said = [], town = { _lastPlayer: [0, 0, 0], _now: 600 } } = {}) => { const m = { now: 0, want: new Map() }; for (m.now = 0; m.now < secs; m.now += 0.5) { m.want.clear(); s.think(town, m, rows, rows, (r, text) => said.push([r.res.id, text])); for (const r of rows) { const w = m.want.get(r.res.id); if (w) { const d = Math.hypot(w.x - r.person.pos[0], w.z - r.person.pos[2]), k = Math.min(1, 1.5 / (d || 1)); r.person.pos[0] += (w.x - r.person.pos[0]) * k; r.person.pos[2] += (w.z - r.person.pos[2]) * k; } } } return said; };

test('traits are the same each time, guards are upright, most folk are peaceful and a few are crooked', () => {
  assert.deepEqual(R.traitsOf({ id: 'L1.7' }), R.traitsOf({ id: 'L1.7' }));
  const all = Array.from({ length: 2000 }, (_, i) => R.traitsOf({ id: `L9.${i}` })), share = (f) => all.filter(f).length / all.length;
  assert.ok(share((a) => a.ag === 0) > 0.7); assert.ok(share((a) => a.mo < R.CROOKED) > 0.08 && share((a) => a.mo < R.CROOKED) < 0.35);
  const g = R.traitsOf({ id: 'g', guard: true }); assert.ok(g.mo >= 75 && g.co === 4); assert.equal(R.traitsOf({ id: 'c', child: true }).co, 0); assert.ok(R.traitsOf({ id: 'x' }, { thief: true }).mo <= 15);
});
test('temper, courage and scruple decide', () => {
  assert.equal(R.draws({ ag: 0 }, -100), false); assert.equal(R.draws({ ag: 1 }, -60), true); assert.equal(R.draws({ ag: 3 }, 0), true); assert.equal(R.draws({ ag: 2 }, 0), false);
  assert.equal(R.runs({ co: 0 }, 1), true); assert.equal(R.runs({ co: 2 }, 0.5), false); assert.equal(R.runs({ co: 2 }, 0.2), true); assert.equal(R.runs({ co: 4 }, 0.01), false);
  assert.equal(R.steals({ mo: 10 }, { coin: 0, hunger: 1 }), true); assert.equal(R.steals({ mo: 50 }, { coin: 0, hunger: 1 }), false); assert.equal(R.steals({ mo: 10 }, { coin: 9, hunger: 1 }), false);
});
test('a stack of packages: the first whose hour and questions hold, round midnight', () => {
  const s = [{ k: 'sleep', h: [22, 6] }, { k: 'eat', h: [12, 13], if: [1] }, { k: 'sandbox', h: [0, 0] }];
  assert.equal(R.packageNow(s, 23).k, 'sleep'); assert.equal(R.packageNow(s, 5.9).k, 'sleep'); assert.equal(R.packageNow(s, 12.5).k, 'eat'); assert.equal(R.packageNow(s, 12.5, (l) => !l.length).k, 'sandbox'); assert.equal(R.packageNow([], 3), null);
});
test('one with time and a bow sets up a mark, looses at it, and packs up', () => {
  const ids = []; for (let i = 0; ids.length < 12; i++) if (R.traitsOf({ id: `M.${i}`, cls: 141 }).en > 35) ids.push(`M.${i}`);
  const rows = ids.map((id, i) => person(id, 6 + i * 4, 30, { cls: 141, level: 9 })), { s, log } = street(); run(s, rows, 120);
  assert.ok(log.shots.length >= 9); assert.ok(log.marks.includes(1)); assert.ok(log.marks.every((n) => n <= 2));
  const dark = street({ hour: () => 23 }); run(dark.s, rows, 60); assert.equal(dark.log.shots.length, 0);
  assert.equal(offLine([0, 0], [0, 10], [3, 5]), 3);
});
test('the hungry and crooked take bread, and an honest neighbour shouts', () => {
  const thief = find((a) => a.mo < 20), good = find((a) => a.mo > 60), o = { purse: (res) => (res.id === thief ? { coin: 0, food: 0, hunger: 2 } : { coin: 50, hunger: 0 }), food: () => [{ x: 10, z: 10, yaw: 0 }] };
  const a = street(o), said = run(a.s, [person(thief, 4, 4), person(good, 12, 14)], 90); assert.equal(a.log.fed, 1); assert.ok(said.some(([id, x]) => id === good && /loaf|paid/.test(x)));
  const b = street(o); run(b.s, [person(good, 4, 4)], 90); assert.equal(b.log.fed, 0);
});
test('who saw the crime tells, or looks away; who cannot abide the player draws', () => {
  const good = find((a) => a.mo > 60 && a.ag === 0), bad = find((a) => a.mo < 20), fierce = find((a) => a.ag >= 1 && a.co > 0), x = street(), rows = [person(good, 5, 5), person(bad, 6, 9), person('G', 20, 5, { guard: true })], m = { now: 0, want: new Map() }, said = [], town = { _lastPlayer: [0, 0, 0], _now: 600 };
  for (; m.now < 20; m.now += 0.5) { if (m.now === 3) x.log.crimes = 1; m.want.clear(); x.s.think(town, m, rows, rows, (r, t) => said.push([r.res.id, t])); const w = m.want.get(good); if (w) { rows[0].person.pos[0] += Math.sign(w.x - rows[0].person.pos[0]); } }
  assert.ok(said.some(([id, t]) => id === good && /saw|watch|face/i.test(t))); assert.ok(said.some(([id, t]) => id === bad && /nothing|business/.test(t))); assert.ok(said.some(([, t]) => /swear/.test(t)));
  const y = street({ liking: () => -80 }); run(y.s, [person(fierce, 3, 3), person(good, 4, 4)], 5); assert.ok(y.log.drew >= 1);
});
test('two who stand together talk by themselves, turn about', () => {
  const o = street({ topics: () => [['one', 'two', 'three']] }), said = run(o.s, [person('A.1', 2, 2), person('A.2', 3, 4)], 30).filter(([, x]) => /^(one|two|three)$/.test(x));
  assert.deepEqual(said.slice(0, 3).map((x) => x[1]), ['one', 'two', 'three']); assert.notEqual(said[0][0], said[1][0]); assert.equal(said[0][0], said[2][0]);
  assert.ok(radiantTopics({ weather: 'rain', hour: 22, made: [['mine', 'yours']], lord: 'Lady Ash', liked: 50, level: 12 }).every((l) => l.length > 1 && l.every((s) => s && !/[{}]/.test(s))));
});
test('the kit keeps a person\u2019s character and day, and an old mod gets plain ones', () => {
  const m = L.emptyMod(), p = L.newThing('people', 'Ann', { look: 'walker', ai: { ag: 9, co: -2, mo: 20 }, packs: [{ k: 'sleep', h: [22, 30] }, { k: 'nope' }, { k: 'use', use: 'bow', h: [8, 9], at: { k: 'any' } }, { k: 'find', who: '<x>' }] });
  assert.deepEqual(p.ai, { ag: 3, co: 0, mo: 20, en: 50 }); assert.deepEqual(p.packs.map((x) => x.k), ['sleep', 'use', 'find']); assert.deepEqual(p.packs[0].h, [22, 23]);
  m.people.push(p); const c = L.cleanMod(JSON.parse(JSON.stringify(m))); assert.deepEqual(c.people[0], p); delete m.people[0].ai; delete m.people[0].packs; delete m.chatter; const old = L.cleanMod(m); assert.deepEqual(old.people[0].packs, []); assert.equal(old.people[0].ai.co, 2); assert.deepEqual(old.chatter, []);
  assert.ok(L.checkMod(c).some((f) => f.k === 'missing'));
});
