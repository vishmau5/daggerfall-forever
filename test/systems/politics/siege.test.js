// SIEGES (Daggerfall Ultimate): walls built of what the lord likes, an army that plans round them, and what it learns.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../../../src/systems/politics/siegeLaw.js';
import { crosses, endsOf, planSiege, secondsOf, sidestep } from '../../../src/systems/politics/siegePlan.js';
import { createSiege } from '../../../src/systems/politics/siegePlay.js';
import { buildFortModel } from '../../../src/world/townWorksModel.js';
import { createSiegeHost } from '../../../src/scenes/siegeHost.js';
import { setTownGround } from '../../../src/systems/politics/townWorks.js';
import { setPlayerDoor } from '../../../src/systems/playerDoor.js';

let N = 0; const piece = (e, x, z, yaw = 0, o = {}) => ({ key: `p${++N}`, i: N, e, m: 0, at: [x, 0, z], yaw, ...o }), hpOf = (p) => ({ ...p, hp: p.hp ?? (S.isFort(p.e) ? S.fortHp(p) : S.ENGINE_HP) });
/** A closed ring of walls, 16 m across, its gate to the north (+z). */
const ring = (m = 2, gate = 'gate') => [-6, -2, 2, 6].flatMap((d) => [piece(d === 2 ? gate : 'wall', d, 8, 0, { m }), piece('wall', d, -8, 180, { m }), piece('wall', 8, d, 90, { m }), piece('wall', -8, d, 270, { m })]).map(hpOf);
const flat = (l) => l.map((p) => ({ ...p, at: [p.at[0], p.at[2]] })), R = S.RULES, plan = (l, o = {}) => planSiege({ posts: flat(l), heart: [0, 0], rules: { ...R, ...(o.rules ?? {}) }, ...o, ...(o.rules ? { rules: { ...R, ...o.rules } } : {}) });

test('SIEGE LAW: what is written comes back, materials and harm with it, and the counts are kept apart', () => {
  const tr = [{ e: 'wall', n: [1, 2, 3], yaw: 15, i: 1, m: 3, h: 40 }, { e: 'gate', n: [1, 2, 3], yaw: 0, i: 2, m: 9 }, { e: 'ballista', n: [0, 0, 0], yaw: 0, i: 3 }, { e: 'moat', n: [0, 0, 0], yaw: 0, i: 4 }];
  assert.deepEqual(S.cleanEngines(tr), [{ e: 'wall', n: [1, 2, 3], yaw: 15, i: 1, m: 3, h: 40 }, { e: 'gate', n: [1, 2, 3], yaw: 0, i: 2, m: 0 }, { e: 'ballista', n: [0, 0, 0], yaw: 0, i: 3 }]);
  const many = [...Array(200).keys()].map((i) => ({ e: i % 2 ? 'wall' : 'spikes', n: [0, 0, 0], yaw: 0, i })); assert.equal(S.cleanEngines(many).filter((x) => x.e === 'spikes').length, 16);
  assert.deepEqual(S.cleanRules({ wits: 9, ram: 0, junk: 4 }), { ...R, ram: 0 }); assert.equal(S.cleanLore({ t: ['x'], w: { fly: [1, 1] } }), null); assert.deepEqual(S.cleanLore({ t: [3, 3, 4], w: { ram: [2, 1] } }), { t: [3, 4], w: { ram: [2, 1] } });
  for (let m = 1; m < S.MATS.length; m++) assert.ok(S.fortHp({ e: 'wall', m }) > S.fortHp({ e: 'wall', m: m - 1 }) && S.fortCost('wall', m).gold > S.fortCost('wall', m - 1).gold);
});
test('SIEGE PLAN: walls lie where they are drawn; a gap is found, a ring must be broken', () => {
  const w = { e: 'wall', at: [0, 5], yaw: 0 }; assert.deepEqual(endsOf(w).map((p) => p.map(Math.round)), [[-2, 5], [2, 5]]); assert.equal(crosses(w, [0, 10], [0, 0]), 0.5); assert.equal(crosses(w, [9, 10], [9, 0]), null);
  const open = ring().filter((p) => !(p.at[0] === -8 && Math.abs(p.at[2]) < 3)), p = plan(open); assert.equal(p.way, 'open'); assert.ok(p.camp[0] < -20, JSON.stringify(p.camp)); assert.ok(p.why.includes('gap'));
  const q = plan(ring()); assert.notEqual(q.way, 'open'); assert.ok(q.wall && q.why.includes('ring'));
});
test('SIEGE PLAN: it goes round what shoots, digs what is soft, never where water stands, and brings only what the rules let it', () => {
  const guns = [piece('ballista', 0, 14), piece('launcher', 4, 14), piece('catapult', -4, 13)].map(hpOf), p = plan(guns, { men: 12 }); assert.ok(p.camp[1] < 0, 'the far side');
  assert.equal(plan(ring(3), { rules: { ladder: 0 }, soil: { dig: 0.7 } }).way === 'dig' || plan(ring(3), { rules: { ladder: 0 }, soil: { dig: 0.7 } }).way === 'ram', true); assert.equal(secondsOf('dig', { e: 'wall', m: 2 }, R, { wet: true }), Infinity); assert.ok(secondsOf('dig', { e: 'wall', m: 2 }, R, { dig: 0.7 }) < secondsOf('dig', { e: 'wall', m: 2 }, R, { dig: 2 }));
  assert.equal(secondsOf('burn', { e: 'wall', m: 0 }, R), 16); assert.equal(secondsOf('burn', { e: 'wall', m: 2 }, R), Infinity);
  for (const only of ['ram', 'dig', 'ladder', 'fire']) { const rules = { ram: 0, dig: 0, ladder: 0, fire: 0, [only]: 1 }, way = plan(ring(0), { rules }).way; assert.ok([only === 'fire' ? 'burn' : only, 'storm'].includes(way), `${only} ${way}`); }
  assert.equal(plan(ring(), { rules: { ram: 0, dig: 0, ladder: 0, fire: 0 } }).way, 'storm');
});
test('SIEGE PLAN: a trap is walked round only by those who know of it; what failed is not tried first again', () => {
  const trap = hpOf(piece('spikes', 0, 20)), l = [trap, hpOf(piece('ballista', 0, 0))]; assert.deepEqual(plan(l).shy, []); assert.deepEqual(plan(l, { lore: { t: [trap.i], w: {} } }).shy, [trap.i]); assert.deepEqual(plan(l, { lore: { t: [trap.i], w: {} }, rules: { learn: 0 } }).shy, []);
  const s = sidestep([0, 30], [0, 0], [{ at: [0, 20] }]); assert.ok(Math.abs(s[0]) >= 3); assert.equal(sidestep([10, 30], [10, 0], [{ at: [0, 20] }]), null);
  const first = plan(ring(2)), again = plan(ring(2), { lore: { t: [], w: { [first.way]: [4, 0] } } }); assert.notEqual(again.way, first.way); const n = plan(ring(2), { not: [{ side: first.side, way: first.way }] }); assert.ok(n.side !== first.side || n.way !== first.way);
});
/** An army of bodies that walk where they are led. */
function field(l, { rules = {}, men = 9, soil = null, lore = null } = {}) {
  const g = { said: [], learnt: [], posts: l, foes: [], feet: [0, 0, 0], left: men };
  g.siege = createSiege({ posts: () => l, foes: () => g.foes.filter((f) => !f.dead), men: () => g.left, heart: () => [0, 0, 0], feet: () => g.feet, floor: () => 0, hit: (k, n) => { const p = l.find((x) => x.key === k); p.hp = Math.max(0, p.hp - n); }, rules: () => ({ ...R, ...rules }), lore: () => lore, soil: () => soil, night: () => false, learn: (x) => g.learnt.push(x), say: (x) => g.said.push(x), seed: 3 });
  g.run = (s) => { for (let i = 0; i < s * 20; i++) { g.siege.frame(0.05); while (g.foes.filter((f) => !f.dead).length < Math.min(5, g.left) && g.siege.camp()) { const c = g.siege.camp(); g.foes.push({ dead: false, entity: { health: 50 }, ai: { feet: [c[0] + Math.random() * 3, 0, c[2] + Math.random() * 3], follow: null } }); }
    for (const f of g.foes) { const to = f.ai.follow?.feet?.(); if (f.dead || !to) continue; const dx = to[0] - f.ai.feet[0], dz = to[2] - f.ai.feet[2], d = Math.hypot(dx, dz); if (d > f.ai.follow.stop) { f.ai.feet[0] += dx / d * 0.2; f.ai.feet[2] += dz / d * 0.2; } } } };
  return g;
}
test('SIEGE: they gather out of bowshot, then come, and each way in does what it says', () => {
  for (const [only, way, say] of [['ram', 'ram', /ram has broken/], ['dig', 'dig', /dug under/], ['fire', 'burn', /burning wall/], ['none', 'storm', /hacked/]]) {
    const g = field(ring(0), { rules: { ram: 0, dig: 0, ladder: 0, fire: 0, ...(only === 'none' ? {} : { [only]: 1 }) } }); g.run(1); assert.equal(g.siege.phase, 'camp'); assert.match(g.said[0], /gather \d+ metres/); g.run(150);
    if (g.siege.plan.way !== way && way !== 'storm') continue; assert.equal(g.siege.phase, 'in', `${way} ${g.said}`); assert.ok(g.said.some((x) => say.test(x)), `${way}: ${g.said}`); assert.ok(g.posts.some((p) => p.hp <= 0)); assert.ok(g.learnt.some((x) => x.w?.[0] === way && x.w[1])); assert.ok(g.foes.some((f) => f._siegeIn));
  }
});
test('SIEGE: over a ladder one by one, the wall whole; pushed down, they think again', () => {
  const g = field(ring(2), { rules: { ram: 0, dig: 0, fire: 0 } }); g.run(12); for (let i = 0; i < 100 && !g.siege.hands().length; i++) g.run(1); assert.equal(g.siege.hands()[0]?.id, 'ladder', g.said.join()); assert.equal(g.siege.touch('ladder'), true); assert.equal(g.siege.changes, 1); assert.ok(g.said.some((x) => /over backwards/.test(x)) && g.said.some((x) => /pull back/.test(x)));
  g.run(120); assert.ok(g.foes.filter((f) => f._siegeIn).length >= 3, g.said.join('|')); assert.ok(g.posts.every((p) => p.hp > 0) || g.siege.plan.way !== 'ladder');
});
test('SIEGE: beaten back before the wall is down they go round; a sprung trap is known; the end lets everybody go', () => {
  const g = field(ring(3), { men: 40 }); g.run(16); const was = g.siege.plan; for (let i = 0; i < 40 && !g.siege.changes; i++) { for (const f of g.foes) f.dead = true; g.left -= 1; g.run(1.5); } assert.ok(g.siege.changes >= 1); assert.ok(g.siege.plan.side !== was.side || g.siege.plan.way !== was.way); assert.ok(g.learnt.some((x) => x.w && !x.w[1]));
  g.siege.sprung(77); assert.ok(g.learnt.some((x) => x.t === 77) && g.siege.plan.shy.includes(77)); g.siege.end(); assert.ok(g.foes.filter((f) => !f.dead).every((f) => f.ai.follow == null));
});
test('SIEGE: with no plan of their own they walk straight in', () => { const p = plan(ring(2), { rules: { wits: 0 } }); assert.ok(['open', 'storm'].includes(p.way)); assert.deepEqual(p.shy, []); });
test('SIEGE HOST: a wall stands, takes harm, falls to rubble and is told of; the gate opens for its lord; a siege begins and ends with the battle', () => {
  const told = [], foes = [], set = [{ e: 'wall', n: [0, 0, 12], yaw: 0, i: 1, m: 0 }, { e: 'gate', n: [4, 0, 12], yaw: 0, i: 2, m: 0 }, { e: 'tower', n: [-5, 0, 12], yaw: 0, i: 3, m: 2 }], g = { k: 'z', own: true, war: false, seed: 4, set, theirs: [], siege: null }, f = { feet: [0, 0, 0] };
  setTownGround({ ground: () => g, rect: () => ({ x0: -200, x1: -100, z0: -60, z1: 60 }), say() {}, harm: (k, i, h) => { told.push([i, h]); const x = set.find((y) => y.i === i); x.h = h; } }); setPlayerDoor({ foes: () => foes, feet: () => f.feet, hurtFoe: (x, n) => { x.entity.health -= n; if (x.entity.health <= 0) x.dead = true; }, isPuppet: () => false });
  const host = createSiegeHost({ camera: () => ({ feet: f.feet, yaw: 0 }), renderer: null, picture: () => null, posOf: (w) => w.n, taken: () => [], span: () => ({ lo: 0, hi: 0.2 }), rand: () => 0.5, host: { collider: () => ({ heightAt: () => 0, raycast: () => Infinity, addMesh() {}, removeBucket() {} }), toNatives: (p) => p, landOk: () => true, meshes: { getGpuMesh: async () => null } } });
  let ms = 1000; const run = (s) => { for (let i = 0; i < s * 30; i++) host.tick((ms += 1000 / 30)); }; run(1); assert.equal(host.standing(), 3); assert.equal(host.posts().find((x) => x.e === 'gate').open, false); f.feet = [4, 0, 10]; run(0.5); assert.equal(host.posts().find((x) => x.e === 'gate').open, true); f.feet = [0, 0, 0];
  const e = { entity: { health: 5000, maxHealth: 5000 }, ai: { feet: [-5, 0, 30], isHostile: true }, dead: false }; foes.push(e); run(6); assert.ok(e.entity.health < 5000, 'the tower shoots'); foes.length = 0;
  const run_ = {}; g.siege = { of: run_, foes: () => foes, men: () => 5, rules: () => ({ ...R, wits: 1 }), lore: () => null, learn() {}, soil: () => null, night: () => false }; run(1); assert.ok(host.siege); host.siege.strike([0, 0, 0], 1, 1); const wall = host.posts()[0]; set[0].h = 30; run(0.3); assert.equal(Math.round(wall.hp), Math.round(wall.max * 0.7), 'the book is followed'); delete set[0].h; run(0.3); assert.equal(wall.hp, wall.max); g.siege = null; run(0.5); assert.equal(host.siege, null);
  const w = host.targets(); f.feet = [0, 0, 10]; assert.ok(host.targets().length >= 2 && w); assert.match(host.hoverName(host.targets()[0].key).title, /%/);
  for (const m of [0, 1, 2, 3]) for (const id of ['wall', 'gate', 'tower']) for (const o of [{}, { broken: true }]) assert.ok(buildFortModel({ id, m, ...o }).positions.length > 100); for (const id of ['ram', 'ladder', 'mound']) assert.ok(buildFortModel({ id }).positions.length > 100); setTownGround(null); setPlayerDoor(null);
});
