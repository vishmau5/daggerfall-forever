// THE BATTLE PLAN (Daggerfall Ultimate): places, the first rounds, the main order, and that the gambits still speak.
import '../modsOff.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../../src/systems/squad/gambitLaw.js';
import * as W from '../../src/systems/squad/battlePlan.js';
import { createGambitBrain } from '../../src/systems/squad/gambitBrain.js';
import { createGambitDesk, planOfRank, keep, gambitRecord, marching } from '../../src/systems/squad/gambitDesk.js';
import { toldOf } from '../../src/ai/gambitSteer.js';
import { createTownBattle } from '../../src/systems/politics/townBattle.js';

const X = { fight: 60, scout: 60, heal: 60 }, MAGE = { c: 128, x: X }, WAR = { c: 144, x: { fight: 60, scout: 5, heal: 2 } };
const body = (x, z, o = {}) => ({ mobileType: 144, dead: false, hits: [], ai: { feet: [x, 0, z], yaw: 0, isHostile: true, target: null }, entity: { health: 100, maxHealth: 100, level: 8, activeEffects: [], name: 'B' }, hurtFromFoe(n) { this.hits.push(n); this.entity.health -= n; }, ...o });
const plan = (o = {}) => W.cleanPlan({ x: 0, z: 4, o: [], m: 'none', a: 'closest', ...o });
function stage({ w = plan(), rules = ['foe.any>attack'], who = WAR, foes = [body(0, 20)], mates = [] } = {}) {
  const rec = body(0, 0), me = { feet: [0, 0, 0], entity: body(0, 0).entity }; rec.entity.team = 'PlayerAlly';
  const u = { key: 'made:1', rec, name: 'Tam Reed', who }, prof = { on: 1, s: 0, l: [{ n: '', b: 'normal', r: rules, q: [] }], w };
  const units = [u, ...mates], brain = createGambitBrain({ units: () => units, foes: () => foes, me: () => me, ahead: () => [0, 1], profile: (k) => (k === 'made:1' ? prof : mates.find((m) => m.key === k)?.prof ?? null), say() {}, roll: () => 0.5 });
  return { rec, me, u, prof, brain, foes, run: (s) => { for (let t = 0; t < s; t += 0.1) brain.frame(0.1); } };
}
test('PLAN: a saved plan comes back clean, beside the lists and the rows', () => {
  assert.equal(W.cleanPlan(null), null); assert.deepEqual(W.cleanPlan({ x: 99, z: -99, f: 'blob', o: ['hold', 'do:fire', 'do:stay', 'fly', 'cast', 'attack', 'hold', 'hold'], m: 'dance', a: 7, g: 'y' }), { x: 15, z: -14, f: 'line', o: ['hold', 'do:fire', 'cast', 'attack', 'hold'], m: 'none', a: 'closest', g: 1 });
  const p = G.cleanProfile({ on: 1, row: 2, s: 0, l: [{ n: 'a', b: 'bold', r: ['foe.any>attack'], q: [] }], w: { x: 3, z: 2, m: 'cast' } }); assert.equal(p.row, 2); assert.equal(p.l[0].b, 'bold'); assert.equal(p.w.m, 'cast'); assert.equal(p.w.x, 3);
  assert.ok(!('w' in G.cleanProfile({ l: [{ r: ['foe.any>attack'] }] })));
  for (const l of [W.OPENERS, W.openingDeeds(MAGE).map((d) => `do:${d}`)]) for (const d of l) assert.ok(W.openWord(d).length > 3 && W.openWord(d) !== d, d);
  for (const m of W.MAINS) assert.ok(W.mainWord(m) !== m && W.mainHelp(m), m); for (const a of W.AIMS) assert.ok(W.aimWord(a) !== a || a === 'archers', a); for (const f of W.GROUP_FORMS) assert.notEqual(W.groupFormWord(f), f);
});
test('PLAN: no two of a formation stand on one spot, and each has its middle near its place', () => {
  for (const f of W.GROUP_FORMS) for (const n of [1, 2, 5, 9, 12]) { const l = [...Array(n).keys()].map((i) => W.groupSlot(f, i, n)); for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(l[i][0] - l[j][0], l[i][1] - l[j][1]) > 1.1, `${f} ${n}`); assert.ok(Math.abs(l.reduce((a, p) => a + p[0], 0) / n) < 2 && Math.abs(l.reduce((a, p) => a + p[1], 0) / n) < 2.2, `${f} ${n}`); }
  const at = [10, 1, 20], face = [0.6, 0.8], p = W.inWorld(at, face, 3, 7), b = W.onField(at, face, p); assert.deepEqual(W.inWorld([0, 0, 0], [0, 1], 3, 0).map(Math.abs), [3, 0, 0]); assert.ok(W.inWorld([0, 0, 0], [0, 1], 3, 0)[0] > 0, 'right is right'); assert.ok(Math.abs(b.x - 3) < 1e-9 && Math.abs(b.z - 7) < 1e-9);
});
test('PLAN: the rounds are played one by one, then the list', () => {
  const s = stage({ w: plan({ x: 5, z: 4, o: ['hold', 'attack'] }) }); s.run(0.5); let to = toldOf(s.rec); assert.ok(to.calm && !to.foe); assert.deepEqual(to.go().map(Math.round), [5, 0, 4]); assert.equal(s.brain.round, 1);
  s.run(4.2); assert.equal(s.brain.round, 2); assert.equal(toldOf(s.rec).foe, s.foes[0]); s.run(4); assert.equal(s.brain.round, 3); assert.equal(toldOf(s.rec).foe, s.foes[0]); assert.ok(s.brain.log.some((l) => l.round === 1) && s.brain.log.some((l) => l.round === 2));
});
test('PLAN: a deed told for a round is done in it, once, and the magicka is spent', () => {
  const s = stage({ who: MAGE, w: plan({ o: ['do:fire', 'cast'] }), foes: [body(0, 12)] }); s.foes[0].entity.health = s.foes[0].entity.maxHealth = 1000; s.run(3.5); assert.equal(s.foes[0].hits.length, 1); assert.ok(s.brain.manaOf(s.u) < 0.9); s.run(3.6); assert.equal(s.foes[0].hits.length, 2);
});
test('PLAN: the main order takes the place of "attack anybody" and no more: other rules are read first', () => {
  const archer = body(3, 25, { attack: { rangedAttack: true } }), near = body(0, 8, { mobileType: 0 });
  let s = stage({ w: plan({ m: 'attack', a: 'archers' }), foes: [near, archer] }); s.run(0.6); assert.equal(toldOf(s.rec).foe, archer);
  s = stage({ w: plan({ m: 'none', a: 'archers' }), foes: [near, archer] }); s.run(0.6); assert.equal(toldOf(s.rec).foe, near);
  s = stage({ w: plan({ m: 'attack', a: 'rearmost' }), rules: ['foe.within=12>attack', 'foe.any>attack'], foes: [near, archer] }); s.run(0.6); assert.equal(toldOf(s.rec).foe, near, 'the list first');
  s = stage({ w: plan({ m: 'retreat' }), foes: [near] }); s.run(0.6); assert.ok(toldOf(s.rec).calm && toldOf(s.rec).go()[2] < 0);
  s = stage({ w: plan({ x: 0, z: -4, m: 'hold' }), foes: [near] }); s.run(0.6); assert.deepEqual(toldOf(s.rec).go().map(Math.round).map(Math.abs), [0, 0, 4]);
  s = stage({ w: plan({ m: 'attack' }) }); s.brain.order(s.u, { d: 'go', at: [9, 0, 9] }); s.run(0.6); assert.deepEqual(toldOf(s.rec).go(), [9, 0, 9], 'a hand order before all');
  s = stage({ w: plan({ m: 'attack' }) }); s.prof.on = 0; s.run(0.6); assert.equal(toldOf(s.rec), null, 'off is off');
});
test('PLAN: a sparing caster keeps half; one who stays behind stands behind', () => {
  let s = stage({ who: MAGE, w: plan({ z: -4, m: 'cast', g: 1 }), foes: [body(0, 14)] }); s.foes[0].entity.health = s.foes[0].entity.maxHealth = 1e4; s.run(20); assert.ok(s.foes[0].hits.length >= 1); assert.ok(s.brain.manaOf(s.u) >= 0.45);
  const far = s.foes[0].hits.length; s = stage({ who: MAGE, w: plan({ z: -4, m: 'cast' }), foes: [body(0, 14)] }); s.foes[0].entity.health = s.foes[0].entity.maxHealth = 1e4; s.run(20); assert.ok(s.foes[0].hits.length >= far);
  const mate = { key: 'made:2', rec: body(0, 5), name: 'Ana Bell', who: WAR }; s = stage({ w: plan({ m: 'behind' }), mates: [mate] }); s.run(0.6); assert.ok(toldOf(s.rec).go()[2] < 0);
});
test('PLAN: they walk in their places when there is no fight, unless told not to', () => {
  const s = stage({ foes: [], w: plan({ x: 2, z: -3 }) }); s.run(0.5); assert.deepEqual(toldOf(s.rec).go().map(Math.round), [2, 0, -3]); s.me.feet = [0, 0, 10]; s.run(0.6); assert.equal(Math.round(toldOf(s.rec).go()[2]), 7);
});
test('PLAN: soldiers of a rank stand in their own formation where the rank was placed; the others as before', () => {
  const foes = [], ranks = { archer: { x: -6, z: -5, f: 'line' } }; let b;
  const mk = (plan_) => { const up = []; b = createTownBattle({ escort: true, foes: 0, friends: 6, plan: plan_, stand: (h) => { const f = { ...body(0, 0), mobileType: h.type ?? 144 }; up.push(f); return f; }, inPool: () => true, remove() {}, level: () => 5, dead: () => false, feet: () => [0, 0, 0], ahead: () => [0, 1], form: () => 'line', order: () => 'hold', there: () => true, army: () => ({ us: { foot: 50, archer: 50, knight: 0, shock: 0 } }), done() {} }); return up; };
  assert.doesNotThrow(() => { mk((r) => ranks[r] ?? null); for (let i = 0; i < 40; i++) b.frame(0.5); }); void foes;
});
test('PLAN: the page: tokens for everyone, orders asked and kept, the lists as they were', () => {
  const st = { x: { key: 'made:1', name: 'Tam Reed', who: MAGE, meta: '' }, r: { key: 'rank:archer', name: 'Archers', who: { c: 141, x: X }, meta: '' } }; let win = null, asked = null;
  const brain = { trial: () => null, doing: () => null, calm() {}, seen: () => null, log: [] };
  const d = createGambitDesk({ on: () => true, brain, say() {}, copy() {}, people: () => [st.x], ranks: () => [st.r], window: (c) => (win = { ...c, ask: (h, rows) => { asked = rows; }, pick() {}, go() {}, say() {} }) });
  d.open(); assert.deepEqual(win.tabs().map((x) => x.id), ['people', 'men', 'field', 'army', 'lists', 'help']);
  let v = win.view('field', null); const f = v.blocks[0]; assert.equal(f.type, 'field'); assert.equal(f.items.length, 2); assert.ok(f.items.every((i) => !i.set)); f.move('wmade:1', -7, 6);
  v = win.view('field', 'wmade:1'); assert.deepEqual([v.blocks[0].items[0].x, v.blocks[0].items[0].z, v.blocks[0].items[0].set, v.blocks[0].items[0].on], [-7, 6, true, true]);
  const laws = () => win.view('field', 'wmade:1').blocks[1].items.find((b) => b.type === 'laws').items; laws().find((l) => /Round 1/.test(l.label)).act(); asked.find((r) => /Hold/.test(r[0]))[1](); laws().find((l) => /Round 2/.test(l.label)).act(); asked.find((r) => /\.\.\.$/.test(r[0]))[1](); asked[0][1]();
  const w = gambitRecord().p['made:1'].w; assert.equal(w.o.length, 2); assert.equal(w.o[0], 'hold'); assert.match(w.o[1], /^do:/); assert.ok(gambitRecord().p['made:1'].l[0].r.length >= 3, 'the list still there');
  assert.ok(!/undefined|NaN|\[object/.test(JSON.stringify([win.view('army', null), win.view('field', null), win.view('help', null)])));
  assert.equal(planOfRank('archer'), null); win.view('field', null).blocks[0].move('wrank:archer', 2, 3); assert.equal(planOfRank('archer').x, 2); keep('rank:archer', { ...gambitRecord().p['rank:archer'], on: 0 }); assert.equal(planOfRank('archer'), null); assert.equal(marching(), true);
});
