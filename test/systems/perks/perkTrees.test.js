// PERK TREES: the trees themselves, the points, the page - and that every perk does what it says.
import test from 'node:test';
import assert from 'node:assert/strict';
import { playerEntity } from '../../../src/characters/playerEntity.js';
import * as P from '../../../src/systems/perks/perkTrees.js';
import * as E from '../../../src/systems/perks/perkPowers.js';
import { createPerkDesk } from '../../../src/systems/perks/perkDesk.js';
import { computeEntityMods, weaponBlowMods } from '../../../src/systems/entityMods.js';
import { blowTakenScale } from '../../../src/systems/blowTaken.js';
import { castSpeedModsPct } from '../../../src/systems/castSpeed.js';
import { spellPowerMult, spellPierce, tellSpellLanded } from '../../../src/systems/spell/spellPower.js';
import { swingPacePct } from '../../../src/characters/weaponStates.js';
import { reportPlayerKill } from '../../../src/systems/playerKills.js';
import { setPlayerDoor } from '../../../src/systems/playerDoor.js';
import { getPerkGoldModifier, getPerkHealthBonus } from '../../../src/systems/perks/perkRegistry.js';
import { calculateTradePrice } from '../../../src/systems/shopStock.js';
import { skillValue, SKILLS } from '../../../src/systems/skills.js';
import { FEATURES, checkFeature } from '../../../src/systems/features.js';
import { equipTableOf, EQUIP_SLOTS } from '../../../src/systems/equip.js';
import { perkSparesWear } from '../../../src/systems/perks/perkRegistry.js';
import { setPref } from '../../../src/systems/uiPrefs.js';

const all = P.TREES.flatMap((x) => x.perks), me = playerEntity;
const has = (...ids) => { me.unlockedPerks = ids.map((x) => P.PERK + x); E.perksChanged(me); };
const LONG = { templateIndex: 118 }, foe = (o = {}) => ({ entity: { health: 100, maxHealth: 100, careerIndex: 0, ...o }, ai: { feet: [0, 0, 2], detected: true }, dead: false });
let now, rand, foes, hurts;
const stage = (list = [foe()]) => {
  now = 100; rand = 0.999; foes = list; hurts = []; E._resetPerks({ now: () => now, rand: () => rand });
  Object.assign(me, { isPlayer: true, peer: false, level: 10, health: 50, unlockedPerks: [] }); if (!Array.isArray(me.skills)) me.skills = new Array(35).fill(20);
  setPlayerDoor({ foes: () => foes, feet: () => [0, 0, 0], hurtFoe: (f, n) => { hurts.push(n); f.entity.health -= n; }, player: () => me, castOnPlayer() {}, say() {}, isPuppet: () => false });
};
test('PERKS: every tree stands: one root, ways that reach every perk, none on another, ids of their own', () => {
  assert.ok(P.TREES.length >= 30 && all.length >= 430, `${P.TREES.length} ${all.length}`); assert.equal(new Set(all.map((p) => p.id)).size, all.length); assert.equal(new Set(all.map((p) => p.name)).size, all.length, 'no two perks of one name');
  for (const tree of P.TREES) {
    assert.equal(tree.perks.filter((p) => !p.needs.length).length, 1); assert.equal(new Set(tree.perks.map((p) => `${p.col},${p.row}`)).size, tree.perks.length);
    for (const p of tree.perks) { assert.ok(p.col >= P.COLS[0] && p.col <= P.COLS[1] && p.row >= 0 && p.row < P.ROW_SKILL.length); for (const k of p.needs) { const q = P.perkById(k); assert.ok(q && q.tree === p.tree && q.row < p.row, p.id); } assert.ok(P.asksFor(p, p.ranks - 1) <= 100); }
  }
});
test('PERKS: each says something whole, of a state and a doing the engine knows', () => {
  for (const p of all) for (let r = 1; r <= p.ranks; r++) for (const s of P.says(p, r)) assert.ok(s.length > 6 && !/undefined|NaN|\{\w+\}|\[object/.test(s), `${p.id} ${s}`);
  for (const x of P.usedStates()) { assert.equal(typeof E.STATES[x], 'function', x); assert.ok(P._wordOfState(x), x); }
});
test('PERKS: points: one at first and two a level; a perk asks its skill, its way and a point', () => {
  stage(); me.level = 1; assert.equal(P.pointsLeft(me), 3); me.level = 10; assert.equal(P.pointsLeft(me), 21);
  const said = []; let gold = 100; const d = createPerkDesk({ me: () => me, on: () => true, changed: E.perksChanged, pay: (n) => gold >= n && ((gold -= n), true), say: (x) => said.push(x), tell() {}, window: () => null });
  const was = [...me.skills]; me.skills[SKILLS.LongBlade] = 34;
  assert.equal(d.take('pt.long.b'), false, 'the way first'); assert.equal(d.take('pt.long.a'), true); assert.equal(d.take('pt.long.a'), false, 'the second rank asks 35'); me.skills[SKILLS.LongBlade] = 100;
  assert.equal(d.take('pt.long.a'), true); assert.equal(d.take('pt.long.a'), true); assert.equal(d.take('pt.long.a'), false, 'three ranks'); assert.equal(d.take('pt.long.b'), true); assert.equal(P.spentOf(me), 4);
  me.level = 1; assert.equal(d.take('pt.long.c'), false, 'no point left'); me.level = 10; assert.equal(d.reset(), false, 'fifty a level'); gold = 500; me.unlockedPerks.push('mod_perk'); assert.equal(d.reset(), true); assert.deepEqual(me.unlockedPerks, ['mod_perk']); assert.equal(gold, 0);
  for (const x of d.tabs()) { const v = JSON.stringify(d.view(x.id, null)); assert.ok(!/undefined|NaN|\{\w+\}/.test(v), x.id); }
  me.skills = was;
});
test('PERKS: a blow is stronger with its own weapon alone, and only while its state holds', () => {
  stage(); const x = foes[0].entity, blow = (w, info) => weaponBlowMods(w, 100, me, x, info), base = blow(LONG);
  has('long.a'); assert.equal(blow(LONG), Math.round(base * 1.08)); assert.equal(blow(null), 100); assert.equal(weaponBlowMods(LONG, 100, foes[0].entity, me), 100, 'not a foe\'s');
  has('long.a', 'long.a', 'long.a'); assert.equal(blow(LONG), Math.round(base * 1.24));
  has('crit.d'); assert.equal(blow(LONG), base); x.health = 20; assert.equal(blow(LONG), Math.round(base * 1.25)); x.health = 100;
  has('shadow.b'); assert.equal(blow(LONG, { unaware: true }), Math.round(base * 1.25)); assert.equal(blow(LONG, { unaware: false }), base);
  has('long.h'); rand = 0; assert.equal(blow(LONG), base * 2); assert.ok(Math.abs(blow(LONG, { estimate: true }) - 110) < 1e-6); rand = 0.5; assert.equal(blow(LONG), base);
});
test('PERKS: a kill opens its six seconds and pays; guard, dodge and pace are counted', () => {
  stage(); has('axe.f', 'axe.h'); me.health = 5; const x = foes[0].entity;
  reportPlayerKill(x, {}); assert.ok(me.health >= 5); E.stepPerks(me, { weapon: { templateIndex: 127 } }, [0, 0, 0]);
  const axe = [...Array(400).keys()].map((i) => ({ templateIndex: i })).find((w) => { try { return E.familyOf(w) === 'axe'; } catch { return false; } }); E.stepPerks(me, { weapon: axe }, [0, 0, 0]);
  assert.equal(swingPacePct({ entity: me }), 25); assert.ok(Math.abs(blowTakenScale(x, me) - 0.8) < 1e-9); now += 7; assert.equal(swingPacePct({ entity: me }), 0); assert.equal(blowTakenScale(x, me), 1);
});
test('PERKS: what stands on the character: skill, magicka, health, gold, prices - gone when switched off', () => {
  stage(); const s = skillValue(me, SKILLS.CriticalStrike), hp = getPerkHealthBonus(me), buy = calculateTradePrice(1000, 10, { mercantile: 40, personality: 50, entity: me }, false), sell = calculateTradePrice(1000, 10, { mercantile: 40, personality: 50, entity: me }, true);
  has('crit.a', 'guard.b', 'soul.a', 'thief.c', 'trade.a', 'body.b', 'ward.b');
  assert.equal(skillValue(me, SKILLS.CriticalStrike), s + 5); assert.equal(getPerkHealthBonus(me), hp + 10); assert.equal(me._mods.magicka, 10); assert.ok(Math.abs(getPerkGoldModifier(me) - 1.15) < 1e-9); assert.equal(me._mods.armorParts[0], 4); assert.ok(me._mods.weightMult > 0.11);
  assert.ok(calculateTradePrice(1000, 10, { mercantile: 40, personality: 50, entity: me }, false) < buy && calculateTradePrice(1000, 10, { mercantile: 40, personality: 50, entity: me }, true) > sell);
  setPref('perkTrees', false); computeEntityMods(me); assert.equal(skillValue(me, SKILLS.CriticalStrike), s); assert.equal(getPerkHealthBonus(me), hp); setPref('perkTrees', true); computeEntityMods(me);
});
test('PERKS: spells: power, pierce, speed, and a cast that costs nothing once however many it lands on', () => {
  stage(); const x = foes[0].entity; me.magicka = 10; has('fire.a', 'fire.c', 'fire.h');
  assert.ok(Math.abs(spellPowerMult(me, x, { online: false }) - 1.08) < 1e-9); assert.equal(spellPierce(me, x), 6); assert.equal(castSpeedModsPct(me), 20);
  rand = 0; const cast = { cost: 5 }, m = me.magicka; tellSpellLanded({ caster: me, target: x, took: 10, cast }); tellSpellLanded({ caster: me, target: x, took: 10, cast }); assert.equal(me.magicka, m + 5); assert.ok(E.STATES.cast(me));
});
test('PERKS: a wound bleeds what it says, a second at a time, and stops', () => {
  stage(); has('med.f'); return import('../../../src/combat/formulas.js').then(async () => {
    const st = E._perkState(); st.bleeds.push({ foe: foes[0], each: 2.5, left: 4, next: now + 1, owed: 0 });
    for (let i = 0; i < 80; i++) { now += 0.1; E.stepPerks(me, null, [0, 0, 0]); } assert.equal(hurts.reduce((a, b) => a + b, 0), 10); assert.equal(E._perkState().bleeds.length, 0);
  });
});
test('PERKS: the later branches: what stands waits for worn things alone, and every perk says it once', () => {
  for (const p of all) for (const [what, , more] of p.does) if (P.FOLDED.includes(what) && more?.if) assert.ok(what !== 'health' && P.WORN_STATES.includes(more.if), `${p.id} ${what} ${more.if}`);
  for (const p of all) { const said = P.says(p, 1); assert.equal(new Set(said).size, said.length, p.id); }
  for (const tree of P.TREES) assert.ok(tree.perks.length >= 12, tree.id);
});
test('PERKS: a parry, a dodge, a rider, a stagger and a wound each open their own', () => {
  stage(); const x = foes[0], base = weaponBlowMods(LONG, 100, me, x.entity), blow = () => weaponBlowMods(LONG, 100, me, x.entity);
  has('long.o'); assert.equal(blow(), base); E._perkState().until.parried = now + 5; assert.equal(blow(), Math.round(base * 1.45)); now += 6; assert.equal(blow(), base);
  has('venom.f'); assert.equal(blow(), base); E._perkState().bleeds.push({ foe: x, each: 1, left: 4, next: now + 1, owed: 0 }); assert.equal(blow(), Math.round(base * 1.15));
  has('crit.q'); x.entity.level = 30; assert.equal(blow(), Math.round(base * 1.25)); x.entity.level = 2; assert.equal(blow(), base);
  has('ride.a', 'ride.f', 'ride.m'); assert.equal(blow(), base); E.setPerkWorld(() => ({ riding: true, speed: 9 })); assert.equal(blow(), Math.round(base * 1.48)); E.setPerkWorld(null); assert.equal(blow(), base);
});
test('PERKS: leadership reaches my own people alone, going out and coming in', () => {
  stage(); const mate = { team: 'PlayerAlly', health: 10, maxHealth: 10 }, x = foes[0].entity; has('lead.a', 'lead.a', 'lead.b');
  assert.ok(Math.abs(blowTakenScale(mate, x) - 1.12) < 1e-9); assert.ok(Math.abs(blowTakenScale(x, mate) - 0.94) < 1e-9); assert.equal(blowTakenScale(x, { team: 'Orcs' }), 1); assert.equal(blowTakenScale(mate, { ...mate }), 1);
});
test('PERKS: armour worn, wear spared, dents beaten out by the hour', () => {
  stage(); const plate = { group: 'Armor', templateIndex: 102, material: 0x0200, maxCondition: 200, currentCondition: 100 }, slots = equipTableOf(me), had = { ...slots };
  has('plate.a', 'smith.d', 'smith.b', 'smith.b'); assert.equal(me._mods.armorParts[0], 0); slots[EQUIP_SLOTS.ChestArmor] = plate; computeEntityMods(me); assert.equal(me._mods.armorParts[0], 3); assert.ok(E.STATES.plated(me) && !E.STATES.leather(me));
  assert.equal(perkSparesWear(me, () => 0.29), true); assert.equal(perkSparesWear(me, () => 0.31), false); assert.equal(perkSparesWear(foes[0].entity, () => 0), false);
  E.roundPerks(me, { nowMinutes: 59 }); E.roundPerks(me, { nowMinutes: 61 }); assert.equal(plate.currentCondition, 102); E.roundPerks(me, { nowMinutes: 62 }); assert.equal(plate.currentCondition, 102);
  for (const k of Object.keys(slots)) delete slots[k]; Object.assign(slots, had); computeEntityMods(me);
});
test('PERKS: the settings row is whole', () => { checkFeature(FEATURES.find((f) => f.id === 'dff-perks')); });
test.after(() => setPlayerDoor(null));
