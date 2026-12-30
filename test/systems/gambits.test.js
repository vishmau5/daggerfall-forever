// GAMBITS (Daggerfall Ultimate): the rules a follower fights by, what they do in the field, and the orders that come before them.
import '../modsOff.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../../src/systems/squad/gambitLaw.js';
import { createGambitBrain } from '../../src/systems/squad/gambitBrain.js';
import { createGambitDesk, profileOf, gambitRecord } from '../../src/systems/squad/gambitDesk.js';
import { toldOf, steerFollow, steerTarget } from '../../src/ai/gambitSteer.js';
import { createTacticsHud } from '../../src/ui/tacticsHud.js';

const X = { fight: 60, scout: 60, heal: 60 }, MAGE = { c: 128, x: X }, WAR = { c: 144, x: { fight: 60, scout: 5, heal: 2 } };
const unit = (o = {}) => ({ id: {}, e: { health: 100, maxHealth: 100, level: 5 }, at: [0, 0, 0], d: 0, mana: 1, stamina: 1, ...o });
const sees = (o = {}) => { const self = unit(), me = unit({ at: [2, 0, 0], d: 2 }), c = { self, me, friends: [me, self], foes: [], marked: null, lasted: 0, ...o }; return c; };
const read = (rules, c, who = MAGE, o = {}) => G.decide(rules, c, { who, ready: () => true, roll: () => 0, ...o });

test('GAMBITS: every ready list is made of rules that read; every test and deed has its words', () => {
  for (const id of G.PRESETS) { const p = G.preset(id, MAGE); assert.ok(p.r.length >= 3, id); for (const r of p.r) { assert.ok(G.parse(r), r); assert.equal(G.write(G.parse(r)), r); assert.ok(!/undefined|\u2026/.test(G.ruleWord(G.parse(r))), G.ruleWord(G.parse(r))); } }
  for (const [q, T] of Object.entries(G.TESTS)) { if (!['farthest', 'silenced', 'always'].includes(q)) assert.notEqual(G.testWord(q), q); for (const n of T.n ?? [0]) for (const w of T.w) assert.ok(G.cond(`${w}.${q}${T.n ? `=${n}` : ''}`), `${w}.${q}`); assert.equal([T.is, T.whole, T.pick].filter(Boolean).length, 1, q); }
  for (const [d, D] of Object.entries(G.DEEDS)) { assert.notEqual(G.deedWord(d), d); assert.ok(G.SHELVES.includes(D.g)); }
  for (const bad of ['', 'foe.any', 'foe.any>fly', 'foe.hpunder=33>attack', 'fight.any>attack', 'foe.any&foe.any&foe.any&foe.any>attack', '__proto__.x>attack']) assert.equal(G.parse(bad), null, bad);
  assert.equal(G.write(G.parse('!foe.type=3&-foe.silenced>hush~5%50+')), '!foe.type=3&-foe.silenced>hush~5%50+');
});

test('GAMBITS: conditions together, turned round, and the choice among many', () => {
  const a = unit({ d: 4, type: 'caster', e: { health: 90, maxHealth: 100, level: 5 } }), b = unit({ d: 9, type: 'caster', silent: true, e: { health: 20, maxHealth: 100, level: 5 } }), m = unit({ d: 2, type: 'melee', e: { health: 50, maxHealth: 100, level: 5 } });
  const c = sees({ foes: [a, b, m] });
  assert.equal(read(['foe.type=3>shock'], c).acts[0].to, a); assert.equal(read(['foe.type=3&foe.weakest>shock'], c).acts[0].to, b); assert.equal(read(['foe.type=3&foe.weakest&-foe.silenced>hush'], c).acts[0].to, a);
  assert.equal(read(['foe.any>shock'], c).acts[0].to, m); assert.equal(read(['fight.foes=5>shock', 'foe.farthest>shock'], c).why[0], 'if0'); assert.equal(read(['foe.type=2>shock'], c).acts.length, 0);
});

test('GAMBITS: the first that fits ends the reading; free deeds and "read on" do not; a jump goes forward alone', () => {
  const f = unit({ d: 2 }), c = sees({ foes: [f] }); c.self.e.health = 20;
  let r = read(['self.hpunder=25>potion', 'foe.any>attack'], c); assert.deepEqual(r.acts.map((x) => x.d), ['potion']); assert.deepEqual(r.why, ['done', 'unread']);
  r = read(['self.hpunder=25>potion+', 'fight.always>behave=3', 'foe.any>attack'], c); assert.deepEqual(r.acts.map((x) => x.d), ['potion', 'behave', 'attack']);
  r = read(['fight.always>jump=3', 'foe.any>run', 'foe.any>attack', 'fight.always>jump=2'], c); assert.deepEqual(r.acts.map((x) => x.d), ['attack']);
  assert.equal(read(['fight.always>jump=2', 'fight.always>jump=2'], c).acts.length, 0, 'never in a ring');
  assert.equal(read(['foe.any>fire'], c, WAR).why[0], 'cannot'); assert.equal(read(['!foe.any>attack'], c).why[0], 'off'); assert.equal(read(['foe.any>attack%10'], c, WAR, { roll: () => 0.5 }).why[0], 'chance');
  c.self.mana = 0.05; assert.equal(read(['foe.any>fire'], c).why[0], 'magicka');
});

test('GAMBITS: a deed goes to whom it helps, and is left out where it would do nothing', () => {
  const f = unit({ d: 6 }), c = sees({ foes: [f] }), al = unit({ at: [4, 0, 0], d: 4, e: { health: 30, maxHealth: 100 } }); c.friends.push(al); f.on = c.me;
  assert.equal(read(['ally.hpunder=50>heal'], c).acts[0].to, al); assert.equal(read(['me.hpunder=50>heal'], c).acts.length, 0); assert.equal(read(['me.beset=1>taunt'], c, WAR).acts[0].to, f);
  f.on = c.self; assert.equal(read(['self.beset=1>taunt'], c, WAR).why[0], 'nobody'); assert.equal(read(['fight.always>cure'], c).why[0], 'nobody');
  al.at = [40, 0, 0]; assert.equal(read(['ally.hpunder=50>heal'], c).why[0], 'nobody', 'out of reach');
});

test('GAMBITS: a saved list comes back clean; a code goes to a friend and back', () => {
  const p = G.cleanProfile({ on: 1, s: 9, l: [{ n: '<b>x', b: 'bold', r: ['foe.any>attack', 'nonsense', 7] }, { b: 'nope', r: 'x' }] });
  assert.deepEqual(p, { on: 1, s: 0, l: [{ n: 'b x', b: 'bold', r: ['foe.any>attack'], q: [] }, { n: '', b: 'normal', r: [], q: [] }] }); assert.equal(G.cleanProfile({}), null);
  const l = { n: 'Épée', b: 'range', r: ['foe.any>attack'], q: ['me|foe.any>taunt'] }; assert.deepEqual(G.fromCode(`take this: ${G.toCode(l)}`), l); assert.equal(G.fromCode('DU1.zzzz'), null);
  assert.equal(G.slotsOf({ fight: 100 }), 16); assert.equal(G.slotsOf({ fight: 5 }), 6);
});

const body = (x, z, o = {}) => ({ mobileType: 144, dead: false, hits: [], ai: { feet: [x, 0, z], yaw: 0, isHostile: true, target: null }, entity: { health: 100, maxHealth: 100, level: 8, activeEffects: [], name: 'B' }, hurtFromFoe(n) { this.hits.push(n); this.entity.health -= n; }, ...o });
function field(rules, { foes = [body(0, 6)], who = WAR, b = 'normal', q = [], leader = null } = {}) {
  const rec = body(0, 0); rec.entity.team = 'PlayerAlly'; const me = body(1, 0), u = { key: 'made:1', rec, name: 'Tam Reed', who }, prof = { on: 1, s: 0, l: [{ n: '', b, r: rules, q }, { n: '', b: 'bold', r: [] }] };
  const brain = createGambitBrain({ units: () => [u], foes: () => foes, me: () => ({ feet: me.ai.feet, entity: me.entity }), profile: () => prof, say() {}, leader: () => leader, roll: () => 0.5 });
  return { rec, me, u, prof, brain, foes, run: (s) => { for (let t = 0; t < s; t += 0.1) brain.frame(0.1); } };
}
test('THE BRAIN: told whom to fight; a heavy blow waits for its reach, is done once, and hurts the held far more', () => {
  const g = field(['foe.any>blow', 'foe.any>attack']); g.run(1); assert.equal(toldOf(g.rec).foe, g.foes[0]); assert.equal(g.foes[0].hits.length, 0, 'out of reach'); assert.equal(g.brain.doing(g.u).i, 0);
  g.foes[0].ai.feet[2] = 2; g.run(1); assert.equal(g.foes[0].hits.length, 1); g.run(5); assert.equal(g.foes[0].hits.length, 1, 'it waits'); assert.equal(g.brain.doing(g.u).i, 1);
  const h = field(['foe.any>blow'], { foes: [body(0, 2)] }); h.foes[0].entity.activeEffects.push({ kind: 'paralyze' }); h.run(1); assert.ok(h.foes[0].hits[0] > g.foes[0].hits[0] * 1.6);
  const ai = { target: null }; steerTarget(g.rec, ai); assert.equal(ai.target, g.foes[0]);
});
test('THE BRAIN: passive fights nobody, defensive only who fights us; a taunt turns the foe; an empty field lets them go', () => {
  const p = field([], { b: 'calm' }); p.run(1); assert.ok(toldOf(p.rec).calm);
  const s = field([], { b: 'shield' }); s.run(1); assert.ok(toldOf(s.rec).calm); s.foes[0].ai.target = { isPlayer: true }; s.run(1); assert.equal(toldOf(s.rec).foe, s.foes[0]);
  const m = field(['foe.onme>taunt']); m.foes[0].ai.target = { isPlayer: true }; m.run(1); assert.equal(m.foes[0].ai.target, m.rec); assert.equal(toldOf(m.foes[0]).foe, m.rec);
  m.foes.length = 0; m.run(1); assert.equal(toldOf(m.rec), null);
  const l = field(['fight.foes=1>list=2']); l.run(1); assert.equal(l.prof.s, 1);
});
test('THE BRAIN: an order by hand comes before the list, one after another, and then the list again', () => {
  const near = body(0, 3), other = body(8, 3), g = field(['foe.any>attack'], { foes: [near, other] });
  g.run(1); assert.equal(toldOf(g.rec).foe, near);
  g.brain.order(g.u, { d: 'go', at: [5, 0, 0], hold: true }); g.brain.order(g.u, { d: 'attack', to: other }, true); g.run(0.5);
  assert.deepEqual(toldOf(g.rec).go(), [5, 0, 0]); assert.ok(steerFollow(g.rec, { feet: () => [1, 0, 0], leash: 15 }).leash < 1); g.rec.ai.feet[0] = 5; g.run(0.5); assert.equal(toldOf(g.rec).foe, other); assert.ok(g.brain.doing(g.u).hand);
  other.dead = true; g.run(1); assert.equal(toldOf(g.rec).foe, near); assert.equal(g.brain.orders(g.u).length, 0);
  g.prof.on = 0; g.run(1); assert.equal(toldOf(g.rec), null, 'gambits off: as they always fought');
});
test('THE BRAIN: hand to hand or with the bow, by a rule, and the bow back in the hand when the gambits are off', () => {
  const g = field(['foe.within=8>melee', 'foe.beyond=8>shoot', 'foe.any>attack'], { b: 'range' }); g.rec.ai.hasBowAttack = true; g.rec.attack = { rangedAttack: true };
  g.run(1); assert.equal(g.rec.ai.hasBowAttack, false); assert.equal(g.rec.attack.rangedAttack, false); g.foes[0].ai.feet[2] = 15; g.run(1); assert.equal(g.rec.ai.hasBowAttack, true);
  g.foes[0].ai.feet[2] = 5; g.run(1); g.prof.on = 0; g.run(1); assert.equal(g.rec.ai.hasBowAttack, true); assert.equal(g.rec.attack.rangedAttack, true);
});
test('THE PAGE: a rule written by choices, moved, turned off, given to others; kept only once touched', () => {
  let sheet = null, ctrl = null; const people = [{ key: 'made:1', name: 'Tam', who: MAGE, meta: 'Mage' }, { key: 'made:2', name: 'Ann', who: WAR, meta: 'Warrior' }];
  const win = { ask: (l, rows) => { sheet = rows; }, say() {}, pick(k) { win.k = k; }, done: false };
  const d = createGambitDesk({ on: () => true, people: () => people, ranks: () => [], brain: { trial: () => null, doing: () => null, calm() {} }, say() {}, copy() {}, window: (c) => { ctrl = c; return win; } });
  d.open('made:1'); const press = (re) => { const s = sheet; sheet = null; const r = s.find((x) => re.test(x[0])); assert.ok(r, `${re} in ${s.map((x) => x[0]).join(' | ')}`); r[1](); };
  assert.equal(gambitRecord().p['made:1'], undefined); const rows = () => ctrl.view('people', win.k).blocks.find((b) => b.type === 'group').items[0];
  const p = profileOf('made:1', MAGE); p.l[0].r = ['foe.any>attack']; rows().items.at(-1).act(); press(/^Enemy/); press(/health under/); press(/25/); press(/Spells/); press(/^Fire .1$/u);
  assert.deepEqual(p.l[0].r, ['foe.any>attack', 'foe.hpunder=25>fire']); assert.equal(gambitRecord().p['made:1'], p);
  const side = () => ctrl.view('people', win.k).blocks.at(-1).items; side()[1].items[0].act(); assert.deepEqual(p.l[0].r, ['foe.hpunder=25>fire', 'foe.any>attack']);
  side()[1].items[2].act(); assert.match(p.l[0].r[0], /^!/); win.k = null; side()[1].items[1].act(); press(/Everyone/); assert.deepEqual(profileOf('made:2', WAR).l[0].r, p.l[0].r);
});
test('TACTICAL ORDERS: nobody chosen lets a tap go by; one chosen attacks, walks, or does the order picked', () => {
  const orders = [], g = field([]), brain = { ...g.brain, doing: () => null, orders: () => [], manaOf: () => 1, pointsOf: () => ({ ap: 2, pp: 1 }), answer: () => null, forecast: () => null, valor: 0, waitOf: () => 0, order: (u, x, add) => orders.push([u, x, add]) };
  const node = () => { const e = { style: {}, dataset: {}, className: '', textContent: '', hidden: false, kids: [], listeners: {}, append(...k) { e.kids.push(...k); }, replaceChildren(...k) { e.kids = k; }, addEventListener(n, f) { e.listeners[n] = f; }, querySelector: () => null, blur() {} }; return e; };
  const doc = { createElement: node, head: node(), body: node(), getElementById: () => null }, hud = createTacticsHud({ units: () => [g.u], brain, on: () => true, me: () => g.me.entity, profile: () => g.prof, open() {}, toggle() {}, doc });
  hud.draw(); const root = doc.body.kids[0], all = (e) => [e, ...e.kids.flatMap(all)], press = (re) => { const b = all(root).find((x) => x.listeners.click && re.test(all(x).map((y) => y.textContent).join(' '))); assert.ok(b, String(re)); b.listeners.click({ preventDefault() {}, stopPropagation() {} }); };
  assert.equal(hud.tap({ foe: g.foes[0], at: null }), false); press(/Tam/); assert.ok(hud.tap({ foe: g.foes[0], at: null })); assert.equal(orders[0][1].d, 'attack'); assert.ok(hud.tap({ foe: null, at: [3, 0, 3] })); assert.equal(orders[1][1].d, 'go');
  press(/Knock down/); assert.ok(hud.tap({ foe: g.foes[0], at: null })); assert.equal(orders[2][1].d, 'down');
});

test('UNICORN: "first" puts some before the others, and does without them; rows; a passive line reads and writes', () => {
  const a = unit({ d: 2, type: 'melee', row: 1 }), b = unit({ d: 9, type: 'archer', row: 2 }), c = sees({ foes: [a, b] });
  assert.equal(read(['?foe.type=2>attack'], c).acts[0].to, b); assert.equal(read(['?foe.type=3>attack'], c).acts[0].to, a); assert.equal(read(['foe.type=3>attack'], c).acts.length, 0); assert.equal(read(['foe.row=2>attack'], c).acts[0].to, b);
  const s = 'ally|?ally.hpunder=50&foe.any>heal~10'; assert.equal(G.write(G.parse(s)), s); assert.equal(G.parse('ally|foe.any>list=2'), null); assert.equal(G.parse('dawn|foe.any>attack'), null);
  for (const p of G.PRESETS) for (const r of G.preset(p, { c: 128, x: { fight: 99, scout: 99, heal: 99 } }).q) assert.ok(G.parse(r)?.ev, r);
});
test('UNICORN: action points are spent and come back; a passive answers at once, for passive points, without the turn', () => {
  const g = field(['foe.any>blow', 'foe.any>down', 'foe.any>guardbreak', 'foe.any>sweep', 'foe.any>attack'], { foes: [body(0, 2)] }); g.foes[0].entity.maxHealth = g.foes[0].entity.health = 9000; g.run(2.5);
  assert.ok(g.foes[0].hits.length >= 1 && g.foes[0].hits.length < 4, `${g.foes[0].hits.length}`); assert.ok(g.brain.pointsOf(g.u).ap < 2); g.run(30); assert.ok(g.foes[0].hits.length > 3);
  const p = field(['foe.any>attack'], { q: ['me|foe.any>taunt'] }); p.foes[0].ai.target = { isPlayer: true }; p.run(1); assert.notEqual(p.foes[0].ai.target, p.rec);
  p.me.entity.health -= 10; p.run(0.8); assert.equal(p.foes[0].ai.target, p.rec); assert.equal(p.brain.pointsOf(p.u).pp, 2); assert.equal(p.brain.answer(p.u).d, 'taunt'); assert.equal(p.brain.doing(p.u).i, 0, 'and the turn is still theirs');
});
test('UNICORN: the fight begins once; valor is won by the felled and spent; a leader lifts the rest and only while they lead; a forecast', () => {
  const g = field(['foe.any>attack'], { q: ['start|foe.any>taunt'], leader: 'made:1' }); g.run(1); assert.ok(Math.abs(g.rec.entity.damageScale - 1.12) < 1e-9); assert.equal(g.brain.pointsOf(g.u).pp, 2); g.run(4); assert.equal(g.brain.pointsOf(g.u).pp, 2, 'once');
  const f = g.brain.forecast(); assert.ok(f.us >= 0 && f.them > 0 && f.them <= 100, JSON.stringify(f)); assert.equal(g.brain.shout('charge'), false);
  g.foes[0].entity.health = 0; g.foes[0].dead = true; g.run(1); assert.equal(g.brain.valor, 1); g.brain.valor = 2; assert.ok(g.brain.shout('charge')); assert.equal(g.brain.valor, 0); assert.equal(g.brain.pointsOf(g.u).ap, 4); assert.equal(g.brain.forecast(), null);
  g.run(20); assert.ok(Math.abs(g.rec.entity.damageScale - 1.12) < 1e-6, 'the cry fades');
});

test('AN ORDER leaves them their skill: the foe named gets the heavy blow too, and no other; the ground given is held and fought from', () => {
  const near = body(0, 2), other = body(2, 2), g = field(['foe.any>blow', 'self.hpover=10>run', 'foe.any>attack'], { foes: [near, other] }); other.entity.health = other.entity.maxHealth = 500;
  g.brain.order(g.u, { d: 'attack', to: other }); g.run(2); assert.equal(near.hits.length, 0); assert.ok(other.hits.length >= 1); assert.equal(toldOf(g.rec).foe, other, 'and it does not run');
  g.brain.order(g.u, { d: 'go', at: [0, 0, 1], hold: true }); g.run(1); assert.ok(toldOf(g.rec).foe); assert.equal(g.brain.orders(g.u).length, 1); g.brain.release(g.u); assert.equal(g.brain.orders(g.u).length, 0);
});
