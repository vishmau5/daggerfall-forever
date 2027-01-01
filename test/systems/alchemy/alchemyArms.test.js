// ALCHEMY ARMS: flasks, bombs, the Alchemy tree, and what the wild stands.
import test from 'node:test';
import assert from 'node:assert/strict';
import { playerEntity as me } from '../../../src/characters/playerEntity.js';
import * as A from '../../../src/systems/alchemy/alchemyArms.js';
import { evaluateSkyrimMix, getAlchemySkillContext, mintAlchemyBottle } from '../../../src/systems/alchemy/alchemyEngine.js';
import { alchemyBottleLines } from '../../../src/systems/item/itemInfo.js';
import { ALCHEMY_SKILL, registerBuiltinAlchemy } from '../../../src/systems/skills/builtinAlchemy.js';
import { resetAlchemyKnowledge, isEffectKnown } from '../../../src/systems/alchemy/alchemyStore.js';
import { createAlchemyBursts } from '../../../src/scenes/alchemyBurst.js';
import { createThrownItemsHost } from '../../../src/scenes/thrownItemsHost.js';
import { classifyThrownBottle, computeThrowProfile } from '../../../src/combat/thrownItems.js';
import { takeReadyThrow } from '../../../src/combat/throwReady.js';
import { useItem } from '../../../src/systems/useItem.js';
import { potionMakerHooks } from '../../../src/scenes/potionMakerHost.js';
import { splitStack } from '../../../src/systems/inventory.js';
import { validAlchemyBottle } from '../../../src/systems/item/itemFields.js';
import { perksChanged } from '../../../src/systems/perks/perkPowers.js';
import { PERK, treeById, treeSkill } from '../../../src/systems/perks/perkTrees.js';
import { nodeSlots, setWildPlenty, herbPatches } from '../../../src/net/nodeLaw.js';
import { plentyOf } from '../../../src/systems/wildPlenty.js';
import { setPref } from '../../../src/systems/uiPrefs.js';
import { CLIMATES } from '../../../src/formats/mapsTables.js';

const SULPHUR = 69, MERCURY = 65, IRON = 71, REDFLOWER = 10, PINE = 14, PEARL = 77, BAMBOO = 28, CLOVER = 18;
const clean = (skill = 50) => { registerBuiltinAlchemy(); resetAlchemyKnowledge(); Object.assign(me, { isPlayer: true, peer: false, level: 20, health: 100, maxHealth: 100, unlockedPerks: [], items: [], wagonItems: [], bagItems: [] });
  if (!Array.isArray(me.skills)) me.skills = new Array(35).fill(20);
  me.customSkills = { ...(me.customSkills ?? {}), [ALCHEMY_SKILL]: { value: skill, uses: 0 } }; perksChanged(me); };
const perk = (...ids) => { me.unlockedPerks = ids.map((x) => `${PERK}alchemy.${x}`); perksChanged(me); };
const foe = (x, z, o = {}) => ({ entity: { health: 400, maxHealth: 400, level: 1, magicka: 50, careerIndex: 0, stats: {}, activeEffects: [], ...o }, ai: { feet: [x, 0, z], height: 1.8, isHostile: true }, dead: false });
const rig = (foes, feet = [0, 0, -50]) => { const mine = [], lit = [];
  const b = createAlchemyBursts({ entity: me, audio: null, fx: () => null, collider: () => null, camera: () => ({ feet }), rolls: () => 0.99, say() {}, provoke() {}, shake() {}, igniteFoe: (f) => lit.push(f), hurtMe: (n) => mine.push(n),
    inReach: (p, r, d) => foes.filter((f) => !f.dead && (f === d || Math.hypot(f.ai.feet[0] - p[0], f.ai.feet[2] - p[2]) <= r + 0.45)),
    sinksOf: (f) => ({ hurt: (n) => { f.entity.health -= n; }, heal() {}, drainMagicka: (n) => { f.entity.magicka -= n; }, restoreMagicka() {}, drainFatigue() {}, restoreFatigue() {} }) });
  return { b, mine, lit }; };

test('a bomb wants a reagent that bursts, a flask something that burns; the rest is said in words', () => {
  clean();
  assert.equal(A.evaluateArms([IRON, PEARL], 'bomb').reason, 'noVolatile'); assert.equal(A.evaluateArms([SULPHUR], 'bomb').reason, 'needTwo'); assert.equal(A.evaluateArms([SULPHUR, SULPHUR], 'bomb').reason, 'duplicate');
  assert.equal(A.evaluateArms([BAMBOO, CLOVER], 'flask').reason, 'noElement');
  for (const r of ['noVolatile', 'noElement', 'needTwo']) assert.ok(A.armsWhy(r).length > 10);
  const b = A.evaluateArms([SULPHUR, REDFLOWER], 'bomb'), f = A.evaluateArms([SULPHUR, REDFLOWER], 'flask');
  assert.equal(b.el, 'fire'); assert.equal(f.el, 'fire'); assert.ok(b.dmg > f.dmg && b.r > f.r && f.pool > 0, `${b.dmg} ${f.dmg}`);
  assert.equal(A.evaluateArms([PINE, PEARL], 'bomb').el, 'frost'); assert.ok(A.evaluateArms([SULPHUR, IRON], 'bomb').shards === 1);
});
test('skill and the tools make them worse to stand in; each number whole', () => {
  let last = 0; for (const s of [5, 50, 100]) { clean(s); const d = A.evaluateArms([SULPHUR, REDFLOWER], 'bomb', { playerEntity: me }).dmg; assert.ok(Number.isInteger(d) && d > last, `${s} ${d}`); last = d; }
});
test('mixed, it stacks, tells its card, is readied and not drunk; what was learned is kept', () => {
  clean(); for (const [i, g] of [[SULPHUR, 'MetalIngredients'], [REDFLOWER, 'PlantIngredients1']]) me.items.push({ group: g, templateIndex: i, stackCount: 5 });
  const h = potionMakerHooks({ player: me, icons: null, door: () => null }), bad = h.mixSkyrim([{ templateIndex: IRON }, { templateIndex: PEARL }], null, 'bomb');
  assert.equal(bad.ok, false); assert.ok(bad.text && !bad.failed, 'nothing spent');
  const r = h.mixSkyrim([{ templateIndex: SULPHUR }, { templateIndex: REDFLOWER }], null, 'bomb'); assert.ok(r.ok, JSON.stringify(r));
  const bomb = me.items.find((x) => x.alch?.form === 'bomb'); assert.equal(bomb.stackCount, r.result.count); assert.equal(bomb.alch.dmg, r.result.dmg);
  assert.ok(alchemyBottleLines(bomb).join(' ').includes(String(bomb.alch.dmg))); assert.ok(isEffectKnown(SULPHUR, 0) || isEffectKnown(SULPHUR, 1) || isEffectKnown(SULPHUR, 2) || isEffectKnown(SULPHUR, 3));
  const used = useItem(bomb, me.items, { entity: me, drinkPotion() { assert.fail('drunk'); } }); assert.ok(/ready/i.test(used.text)); assert.equal(takeReadyThrow(), bomb); assert.equal(takeReadyThrow(), null);
  assert.equal(classifyThrownBottle(bomb).splashRadius, bomb.alch.r); assert.equal(computeThrowProfile(bomb, me).arms, 'bomb'); assert.ok(computeThrowProfile(bomb, me).fragile);
});
test('a bomb catches all in reach, less at the rim, throws them back, and hurts its thrower close by', () => {
  clean(); const a = foe(0.5, 0), b = foe(4, 0), c = foe(12, 0), { b: k, mine, lit } = rig([a, b, c]), alch = { form: 'bomb', el: 'fire', dmg: 100, r: 4.5, pool: 0, effects: [] };
  assert.equal(k.burst(alch, [0, 0, 0]), 2); const da = 400 - a.entity.health, db = 400 - b.entity.health;
  assert.ok(da > db && db > 0, `${da} ${db}`); assert.equal(c.entity.health, 400); assert.equal(lit.length, 2); assert.ok(a.ai.feet[0] > 0.5); assert.equal(mine.length, 0);
  const near = rig([], [1, 0, 0]); near.b.burst(alch, [0, 0, 0]); assert.equal(near.mine.length, 1); assert.ok(near.mine[0] > 0 && near.mine[0] <= 35);
  perk('j'); const safe = rig([], [1, 0, 0]); safe.b.burst(alch, [0, 0, 0]); assert.ok(safe.mine[0] < near.mine[0]);
});
test('a flask lies on the ground and bites each second; frost puts fire out; fire sends gas up; sparks leap', () => {
  clean(); const a = foe(1, 0), { b } = rig([a]); b.burst({ form: 'flask', el: 'fire', dmg: 30, r: 2.8, pool: 3, effects: [] }, [0, 0, 0]);
  const h = a.entity.health; for (let i = 0; i < 40; i++) b.tick(0.1); assert.ok(a.entity.health < h); assert.equal(b.pools.length, 0, 'three seconds and gone');
  const two = rig([]); two.b.burst({ form: 'flask', el: 'fire', dmg: 30, r: 2.8, pool: 6, effects: [] }, [0, 0, 0]); two.b.burst({ form: 'flask', el: 'frost', dmg: 30, r: 2.8, pool: 6, effects: [] }, [1, 0, 0]); assert.deepEqual(two.b.pools.map((p) => p.el), ['frost']);
  const far = foe(2.5, 0), three = rig([far]); three.b.burst({ form: 'flask', el: 'poison', dmg: 40, r: 2.8, pool: 6, effects: [] }, [0, 0, 0]); const was = far.entity.health; three.b.burst({ form: 'flask', el: 'fire', dmg: 1, r: 1, pool: 0, effects: [] }, [0, 0, 0]);
  assert.ok(far.entity.health < was - 10, 'the gas went up'); assert.equal(three.b.pools.length, 0);
  const n = foe(0, 0), m = foe(4.5, 0), four = rig([n, m]); four.b.burst({ form: 'flask', el: 'shock', dmg: 40, r: 2.8, pool: 0, effects: [] }, [0, 0, 0]); assert.ok(m.entity.health < 400 && n.entity.magicka < 50);
});
test('thrown through the real host it breaks where it lands', () => {
  clean(); const f = foe(0, 6), host = createThrownItemsHost({ collider: () => ({ heightAt: () => 0 }), foes: () => [f], entity: me, camera: () => ({ feet: [0, 0, -30] }), rolls: () => 0.99 });
  const item = mintAlchemyBottle(A.evaluateArms([SULPHUR, REDFLOWER], 'flask')); host.spawnThrownItem(item, { origin: [0, 1.5, 3], vel: [0, 0, 12], profile: computeThrowProfile(item, me) });
  for (let i = 0; i < 40; i++) host.tick(0.05); assert.ok(f.entity.health < 400); assert.equal(host.projectiles.length, 0); host.destroyAll();
});
test('the Alchemy tree: read by the Alchemy skill, and each perk does what it says', () => {
  clean(60); const tree = treeById('alchemy'); assert.ok(tree.perks.length >= 15); assert.equal(treeSkill(tree, (id) => (id === ALCHEMY_SKILL ? 60 : 0)), 60);
  const ids = [SULPHUR, REDFLOWER], base = A.evaluateArms(ids, 'bomb'), poison = evaluateSkyrimMix([SULPHUR, MERCURY], { playerEntity: me });
  const at = (o) => A.evaluateArms(ids, 'bomb', { playerEntity: me, ...o }), plain = at(); assert.equal(plain.el, base.el);
  perk('f', 'f'); assert.ok(at().dmg > plain.dmg); perk('k'); assert.equal(at().count, plain.count + 1); perk('l'); assert.ok(at().r > plain.r);
  perk('g', 'g'); const p2 = evaluateSkyrimMix([SULPHUR, MERCURY], { playerEntity: me }); const m = (x) => x.effects.find((e) => e.id === 'damageHealth').mag; assert.ok(m(p2) > m(poison) && p2.durationS > poison.durationS);
  const c0 = (perk(), getAlchemySkillContext(me)); perk('b', 'd', 'e'); const c1 = getAlchemySkillContext(me); assert.ok(c1.inspectSlots > c0.inspectSlots && c1.reagentSaveChance > c0.reagentSaveChance && c1.perkPotent > 0);
});
test('switched off, no arms are made and the poisons are the game\'s own', () => {
  clean(); const on = evaluateSkyrimMix([SULPHUR, MERCURY], { playerEntity: me }).effects.find((e) => e.id === 'damageHealth').mag;
  setPref('alchemyArms', false); try { assert.equal(A.armsOn(), false); assert.ok(evaluateSkyrimMix([SULPHUR, MERCURY], { playerEntity: me }).effects.find((e) => e.id === 'damageHealth').mag < on); } finally { setPref('alchemyArms', true); }
});
test('the wild stands more where it is the player\'s own to count, and the law\'s count where it is not', () => {
  const p = { x: 200, y: 200, day: 20000, climate: CLIMATES.Woodlands, region: 17, confirmed: true }, was = nodeSlots('herb', p), first = herbPatches(p);
  try { setWildPlenty(plentyOf); const more = herbPatches(p); assert.ok(nodeSlots('herb', p) >= was * 3 && nodeSlots('boulder', p) >= 2 && nodeSlots('herb', p) <= 99); assert.deepEqual(more.slice(0, first.length), first, 'those of before stand where they stood');
    setPref('wildGathering', 'normal'); assert.equal(nodeSlots('herb', p), was); } finally { setWildPlenty(null); setPref('wildGathering', 'plenty'); }
  assert.equal(nodeSlots('herb', p), was);
});
test('split off its stack, a bottle holds what the stack held, and the save rules know it', () => {
  clean(); for (const mix of [A.evaluateArms([SULPHUR, REDFLOWER], 'bomb'), evaluateSkyrimMix([SULPHUR, MERCURY], { playerEntity: me })]) {
    const all = { ...mintAlchemyBottle(mix), stackCount: 3 }, list = [all], one = splitStack(list, all, 1);
    assert.deepEqual(one.alch, all.alch); assert.notEqual(one.alch, all.alch); assert.equal(one.worldTextureArchive, all.worldTextureArchive); assert.equal(all.stackCount, 2); assert.ok(validAlchemyBottle(one.alch)); }
  const b = mintAlchemyBottle(A.evaluateArms([SULPHUR, REDFLOWER], 'bomb')).alch; assert.ok(!validAlchemyBottle({ ...b, dmg: 99999 }) && !validAlchemyBottle({ ...b, el: 'x' }));
});
