// DAGGERFALL ULTIMATE'S BLOWS (Bunnyfall's combat and the port's own, brought into Daggerfall Ultimate): what a weapon's family
// does, what a dodge, a guard, a race and a breaking Shield keep off, what a swing and a sprint cost, where an arrow goes when
// it misses, and who may be struck. The original's laws under them are held with the switches off (test/lawAsWritten.js); here
// they are on, as the game ships - and each switch, off, puts the original's rule back.
import '../modsOff.js';
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { setPref } from '../../src/systems/uiPrefs.js';
import { SKILLS } from '../../src/systems/skills.js';
import { EQUIP_SLOTS } from '../../src/systems/equip.js';
import { createEquipTable } from '../../src/characters/equipTable.js';
import { damageShieldPool } from '../../src/characters/playerEntity.js';
import { MOBILE_TYPES as M } from '../../src/characters/mobile/mobileTypes.js';
import { weaponBlowMods, weaponDamageMods } from '../../src/systems/entityMods.js';
import { blowTakenScale } from '../../src/systems/blowTaken.js';
import { maxFatigue } from '../../src/systems/statMods.js';
import { setPlayerDoor } from '../../src/systems/playerDoor.js';
import { sparedByPlayer } from '../../src/combat/friendlyFire.js';
import { swingFatigueCost } from '../../src/scenes/hostCombat.js';
import { Collider } from '../../src/player/collider.js';
import { EnemyAI } from '../../src/characters/enemy/enemyMotor.js';
import { setTacticsClock, resetTactics, noteLocalPlayer } from '../../src/ai/tactics.js';
import { resetBlows } from '../../src/ai/foeBlows.js';
import { GLANCE, GLANCE_MOST, glanceChance, glanceBlow } from '../../src/combat/bunnyfall/glance.js';
import { STRENGTH, WEAPON_POWER, weaponPower, shieldBlockShare, resetFlow } from '../../src/combat/bunnyfall/meleeRework.js';
import { armorPierceShare } from '../../src/combat/bunnyfall/armorPierce.js';
import { shieldGateTakes, shieldGateLeft, setShieldGateClock, SHIELD_GATE_ROUNDS } from '../../src/combat/bunnyfall/shieldGate.js';
import { AB, abGuardKind, abReduction, abOutsideArc, abArcOn, abFatigueMult, abProfile, abRulesOn } from '../../src/combat/bunnyfall/activeBlockRules.js';
import { BLOCK_PROFILES } from '../../src/combat/activeBlock.js';
import { swingPoints, swingStaminaCost } from '../../src/combat/bunnyfall/swingStamina.js';
import { staminaTick, staminaRun, REFILL_DELAY_S, REFILL_FULL_S, RUN_POINTS_PER_S } from '../../src/combat/bunnyfall/dodgeCost.js';
import { AF, afImpact, afTumble } from '../../src/combat/bunnyfall/arrowfall.js';
import { startCastTell, castTellState, castTells, CAST_TELL } from '../../src/combat/bunnyfall/renaissance/castTell.js';
import { bfKitStrike, stepBfKits, clearBfKits } from '../../src/combat/bunnyfall/kits/bfKits.js';
import { edgeHeld } from '../../src/combat/bunnyfall/kits/longBlade.js';
import { sealsHeld } from '../../src/combat/bunnyfall/kits/seals.js';
import { setKitClock } from '../../src/combat/bunnyfall/kits/kitCore.js';
import { bfAbilityHand, bfAbilityRefusalText, bfAbilitiesForTemplate, BF_ABILITY_RANKS } from '../../src/combat/bunnyfall/abilities/bfAbilities.js';
import { BF_ABILITY_TECHNIQUES } from '../../src/combat/bunnyfall/abilities/bfAbilityTechniques.js';
import { bindBfRaceView, BF_RACIAL_TRAITS } from '../../src/combat/bunnyfall/abilities/bfRacial.js';
import { RACE_TEMPLATES } from '../../src/systems/races.js';

const SWITCHES = ['bfGlance', 'bfMeleeRework', 'bfShieldGate', 'bfActiveBlockRules', 'bfBlockArc', 'bfSwingStamina', 'bfRunStamina', 'bfStaminaRefill',
  'bfArrowfall', 'bfSpellTells', 'bfKits', 'bfAbilities', 'bfRacialTraits', 'bfStrikeAnyone'];
beforeEach(() => { for (const k of SWITCHES) setPref(k, true); resetFlow(); });

const W = { dagger: 113, broadsword: 118, saber: 119, longsword: 120, katana: 121, mace: 124, flail: 125, warhammer: 126, battleAxe: 127, staff: 115, longBow: 130 };
const weapon = (t, extra = {}) => ({ group: 'Weapons', templateIndex: t, material: 1, currentCondition: 100, maxCondition: 100, nativeMaterialValue: 0, ...extra });
const shield = (t) => ({ group: 'Armor', templateIndex: t, currentCondition: 100, maxCondition: 100, isShield: true, nativeMaterialValue: 0 });
function man(extra = {}) {
  const e = { isPlayer: true, level: 5, health: 100, maxHealth: 100, fatigue: 6400, stats: { strength: 50, agility: 50, endurance: 50 }, skills: new Array(35).fill(30), items: [], activeEffects: [], equip: createEquipTable(), ...extra };
  return e;
}
const beast = (extra = {}) => ({ mobileType: M.Orc, level: 5, health: 60, maxHealth: 60, activeEffects: [], items: [], ...extra });

// ─── what is kept off ────────────────────────────────────────────────────────────────────────────

test('BF-COMBAT1 GLANCE: Dodging and Agility turn a landed blow into a quarter of it, armour weighs against it, and none past the most there is; off, a blow is a blow and no roll is drawn', () => {
  assert.equal(glanceChance(0, 50, 0), 0, 'no reflex, no glance');
  assert.ok(glanceChance(60, 60, 0) > glanceChance(30, 50, 0), 'practice counts');
  assert.ok(glanceChance(60, 60, 10) < glanceChance(60, 60, 0), 'armour weighs');
  assert.equal(glanceChance(100, 100, GLANCE.weightKg), 0, 'and enough of it stops it');
  for (const d of [100, 200, 1000]) assert.ok(glanceChance(d, 100, 0) <= GLANCE_MOST, 'never past the most');
  const me = man({ skills: Object.assign(new Array(35).fill(30), { [SKILLS.Dodging]: 100 }), stats: { strength: 50, agility: 100, endurance: 50 } }), said = [];
  assert.equal(glanceBlow(beast(), me, 40, () => 0, (t) => said.push(t)), 10, 'a quarter');
  assert.equal(glanceBlow(beast(), me, 2, () => 0), 1, 'never under one');
  assert.equal(said.length, 1, 'and it is said');
  assert.equal(glanceBlow(beast(), me, 40, () => 0.99), 40, 'the roll missed');
  assert.equal(glanceBlow(me, beast(), 40, () => 0), 40, 'the player\'s own blow never glances off a foe');
  setPref('bfGlance', false);
  let drawn = 0;
  assert.equal(glanceBlow(beast(), me, 40, () => { drawn++; return 0; }), 40);
  assert.equal(drawn, 0);
});

test('BF-COMBAT2 SPELL SHIELD GATE: the last Shield breaking takes twice its start with it, once in two rounds; off, all that is left over lands', () => {
  let minute = 100;
  setShieldGateClock(() => minute);
  try {
    assert.equal(shieldGateLeft(30, 10), 10);
    assert.equal(shieldGateLeft(15, 10), 0);
    const e = man();
    assert.equal(shieldGateTakes(e, 5), true);
    assert.equal(shieldGateTakes(e, 5), false, 'resting');
    minute += SHIELD_GATE_ROUNDS + 0.01;
    assert.equal(shieldGateTakes(e, 5), true, 'ready again');
    assert.equal(shieldGateTakes(man(), 0), false, 'nothing left over, nothing to take');
    // at the damage door's own pool
    const pool = (n) => ({ kind: 'shield', shieldRemaining: n, startingShield: n, roundsRemaining: 9 });
    const left = (on, dmg, ...pools) => { setPref('bfShieldGate', on); return damageShieldPool(man({ activeEffects: pools }), dmg); };
    assert.deepEqual([left(true, 25, pool(10)), left(false, 25, pool(10))], [0, 15], 'fifteen past a Shield of ten: taken, or passed on');
    assert.equal(left(true, 40, pool(10)), 10, 'twice its start, no more');
    assert.equal(left(true, 25, pool(10), pool(50)), 15, 'and only the last one\'s breaking');
  } finally { setShieldGateClock(null); }
});

test('BF-AB1 ACTIVE BLOCK: the gear and the body behind the guard, never past 55%; the 160 degrees in front of me; Endurance pays the blow\'s stamina; off, the original\'s', () => {
  assert.equal(abRulesOn(), true);
  const me = man();
  assert.equal(abGuardKind(me, weapon(W.longsword), null, false), 'oneHanded');
  assert.equal(abGuardKind(me, weapon(W.warhammer), null, true), 'twoHanded');
  assert.equal(abGuardKind(me, weapon(W.longsword), shield(111), false), 'shield');
  assert.equal(abGuardKind(me, null, null, false), 'unarmed');
  const [buckler, tower] = [109, 112].map((t) => abReduction(me, 'shield', weapon(W.longsword), shield(t)));
  assert.ok(buckler > 0 && tower > buckler, `a tower shield keeps off more than a buckler (${tower} over ${buckler})`);
  assert.ok(abReduction(me, 'oneHanded', weapon(W.longsword), null) < buckler, 'a bare blade the least');
  const hero = man({ stats: { strength: 100, agility: 100, endurance: 100 }, skills: new Array(35).fill(100) });
  assert.equal(abReduction(hero, 'shield', null, { ...shield(112), nativeMaterialValue: 9 }), AB.cap, 'the best there is: 55%');
  assert.equal(abFatigueMult(hero), 0);
  assert.equal(abFatigueMult(me), 0.5);
  assert.equal(abProfile('shield', shield(111), BLOCK_PROFILES).parryWindow, AB.parryS);
  // facing +z: 79 degrees to a side is in front, 81 is not
  const at = (deg) => [Math.sin(deg * Math.PI / 180) * 2, 0, Math.cos(deg * Math.PI / 180) * 2];
  assert.deepEqual([0, 79, -79, 81, -81, 180].map((d) => abOutsideArc(at(d), [0, 0, 0], 0)), [false, false, false, true, true, true]);
  setPref('bfActiveBlockRules', false);
  assert.deepEqual([abRulesOn(), abArcOn()], [false, false]);
});

test('BF-RACE1 RACES: each of the eight has its trait; a Redguard takes a tenth less from a blade while at half fatigue or more, a Dark Elf 15% less under half health; no spell, no other player\'s blow; off, none', () => {
  assert.deepEqual(Object.keys(BF_RACIAL_TRAITS).sort(), ['Argonian', 'Breton', 'DarkElf', 'HighElf', 'Khajiit', 'Nord', 'Redguard', 'WoodElf']);
  const idOf = (key) => { const r = RACE_TEMPLATES.find((x) => x.key === key); assert.ok(r, key); return r.id ?? r.ID; };
  const scale = (me, kind = 'melee', by = beast()) => blowTakenScale(by, me, weapon(W.longsword), { kind });
  const red = man({ raceId: idOf('Redguard') });
  bindBfRaceView(red, null, () => null, () => null);
  red.fatigue = maxFatigue(red);
  assert.ok(Math.abs(scale(red) - 0.9) < 1e-9, `${scale(red)}`);
  assert.equal(scale(red, 'spell'), 1);
  assert.equal(scale(red, 'melee', man()), 1, 'another player\'s blow is the duel\'s');
  red.fatigue = maxFatigue(red) * 0.4;
  assert.equal(scale(red), 1, 'tired');
  const elf = man({ raceId: idOf('DarkElf'), health: 40 });
  bindBfRaceView(elf, null, () => null, () => null);
  assert.ok(Math.abs(scale(elf) - 0.85) < 1e-9);
  elf.health = 60;
  assert.equal(scale(elf), 1, 'above half health');
  elf.health = 40;
  setPref('bfRacialTraits', false);
  assert.equal(scale(elf), 1);
});

// ─── what a weapon's family does ─────────────────────────────────────────────────────────────────

test('BF-COMBAT2 WEAPONS: each weapon has its power and each family its quality - the opener, the finisher, the run of cuts, the steady roll, the guard and the pierce; off, a blow is its dice', () => {
  const me = man(), blow = (t, target = beast(), info = {}, n = 100) => weaponBlowMods(weapon(t), n, me, target, info);
  const near = (a, b, why) => assert.ok(Math.abs(a - b) <= 1, `${why}: ${a}, not ${b}`);
  const hurt = beast({ health: 20 });
  near(blow(W.longsword), 100 * WEAPON_POWER[120][0], 'the longsword is the measure');
  near(blow(W.dagger), 133, 'a dagger');
  near(blow(W.dagger, beast(), { backstab: true }), 133 * STRENGTH.OPPORTUNIST, 'and in the back');
  near(blow(W.katana), 101 * STRENGTH.DRAW_CUT, 'a katana\'s first cut at full health');
  near(blow(W.katana, hurt), 101, 'and not its second');
  near(blow(W.battleAxe, hurt), 109 * STRENGTH.FINISHER, 'an axe under half health');
  near(blow(W.battleAxe), 109, 'and above it');
  near(blow(W.broadsword), 100 * STRENGTH.HEWER, 'a broadsword where no armour is worn');
  const one = beast();
  const run = [1, 2, 3, 4, 5, 6, 7].map(() => blow(W.saber, one));
  assert.ok(run[1] > run[0] && run[5] > run[4], 'a saber\'s run of cuts on one foe');
  near(run[6], 110 * (1 + STRENGTH.FLOW_MOST), 'to its most');
  near(blow(W.flail, beast(), { rolls: () => 0.01 }), 206, 'a flail\'s whip');
  near(blow(W.flail, beast(), { rolls: () => 0.9 }), 103, 'one in seven');
  assert.equal(weaponDamageMods(weapon(W.longsword), 2, me) > 2, true, 'a longsword never rolls its least');
  assert.equal(armorPierceShare(me, beast(), weapon(W.mace)) >= STRENGTH.BREAKER, true, 'a mace through armour');
  assert.equal(armorPierceShare(me, beast(), weapon(W.longsword)), 0);
  const guard = man(); guard.equip.slots[EQUIP_SLOTS.LeftHand] = shield(112);
  assert.equal(shieldBlockShare(guard), 0.18, 'a tower shield takes 18% of every blow, raised or not');
  assert.ok(Math.abs(blowTakenScale(beast(), guard, null, { kind: 'melee' }) - 0.82) < 1e-9);
  // a foe's blow, and a peer's, are never the player's family
  assert.equal(weaponBlowMods(weapon(W.dagger), 100, beast(), me, {}), 100);
  setPref('bfMeleeRework', false);
  setPref('bfKits', false);
  assert.deepEqual([blow(W.dagger), blow(W.katana), blow(W.battleAxe, hurt), weaponDamageMods(weapon(W.longsword), 2, me), weaponPower(weapon(W.dagger)), shieldBlockShare(guard)], [100, 100, 100, 2, 1, 0]);
});

test('BF-KIT1 KITS: a long blade\'s change of direction and a short blade\'s blows gather what its ability spends, and it fades; one of my own feeds nothing; off, nothing is gathered', () => {
  let t = 50;
  setKitClock(() => t);
  const me = man(), foe = { entity: beast(), ai: { feet: [0, 0, 1.5], isHostile: true } };
  setPlayerDoor({ foes: () => [foe], feet: () => [0, 0, 0], hurtFoe: () => {}, castOnPlayer: () => {}, player: () => me, say: () => {} });
  const swing = (w, strike) => { stepBfKits(me, { weapon: w, sheathed: false, machine: { state: strike } }, 1 / 60, [0, 0, 0], 0, () => null); bfKitStrike(me, foe.entity, 5, w, {}); };
  try {
    clearBfKits(me);
    const sword = weapon(W.broadsword), ways = ['StrikeLeft', 'StrikeRight'];
    for (let i = 0; i < 5; i++) swing(sword, ways[i % 2]);
    assert.equal(edgeHeld(me), 1, 'four changes of direction: an edge');
    clearBfKits(me);
    for (let i = 0; i < 8; i++) swing(sword, 'StrikeLeft');
    assert.equal(edgeHeld(me), 0, 'one blow over and over: none');
    swing(weapon(W.katana), 'StrikeLeft');
    assert.equal(edgeHeld(me), 1, 'a katana on a foe at full health: one at once');
    t += 11;
    assert.equal(edgeHeld(me), 0, 'ten seconds, and it is gone');
    clearBfKits(me);
    for (let i = 0; i < 4; i++) swing(weapon(W.dagger), 'StrikeLeft');
    assert.equal(sealsHeld(me), 2, 'two short blade blows a seal');
    clearBfKits(me);
    foe.shipmate = true;   // my own crew
    for (let i = 0; i < 5; i++) swing(sword, ways[i % 2]);
    assert.equal(edgeHeld(me), 0, 'nothing off one of my own');
    delete foe.shipmate;
    setPref('bfKits', false);
    for (let i = 0; i < 5; i++) swing(sword, ways[i % 2]);
    assert.equal(edgeHeld(me), 0);
  } finally { setKitClock(null); clearBfKits(me); setPlayerDoor(null); }
});

test('BF-ABIL1 ABILITIES: a weapon\'s four are learned at 25, 50, 75 and 100 of its skill, each a technique of its own with a wait and a cost; a hand not yet trained is told what it needs; off, none', () => {
  const novice = man({ skills: new Array(35).fill(24) }), adept = man({ skills: new Array(35).fill(50) }), hand = { weapon: weapon(W.dagger), sheathed: false };
  assert.deepEqual([...BF_ABILITY_RANKS], [25, 50, 75, 100]);
  assert.deepEqual(bfAbilitiesForTemplate(W.dagger, adept).map((a) => [a.slot, a.learned]), [[1, true], [2, true], [3, false], [4, false]]);
  assert.equal(bfAbilityHand(1, novice, hand), null);
  assert.match(bfAbilityRefusalText(1, novice, hand), /needs Short Blade 25/);
  const got = bfAbilityHand(1, adept, hand);
  assert.ok(got && BF_ABILITY_TECHNIQUES[got.id] === got.tech, 'the first, in the hand');
  for (const [id, t] of Object.entries(BF_ABILITY_TECHNIQUES)) assert.ok(t.name && t.cooldown > 0 && t.fatigue >= 0 && (t.bf?.rank > 0 || t.bf?.race), id);
  for (const t of [113, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 'bare']) assert.equal(bfAbilitiesForTemplate(t, adept).length, 4, `${t}: four`);
  assert.deepEqual(bfAbilitiesForTemplate(114, adept).map((a) => a.slot), [1, 4], 'the tanto\'s two blessings between them were not brought over');
  setPref('bfAbilities', false);
  assert.equal(bfAbilityHand(1, adept, hand), null);
});

// ─── what it costs ───────────────────────────────────────────────────────────────────────────────

test('KIT85, KIT112 STAMINA: a swing costs half a point to five by its weapon, a sprint half a point a second, and neither the last one; three seconds after the last of it, it climbs back in three minutes; off, a swing is the original\'s eleven', () => {
  setPref('fatigueMode', 'classicPlus');   // PIN MOVED (v0.9.2): the port's own stamina is the Classic+ mode's
  assert.deepEqual([W.dagger, W.longsword, W.battleAxe, W.longBow].map((t) => swingPoints(weapon(t))), [0.5, 1, 0.76, 5]);
  const me = man();
  const [dagger, sword, bow] = [W.dagger, W.longsword, W.longBow].map((t) => swingStaminaCost(weapon(t), me));
  assert.deepEqual([dagger, sword, bow], [32, 64, 320]);
  assert.equal(swingFatigueCost(weapon(W.longsword), me), 64, 'and the hosts\' swing pays it');
  assert.equal(swingStaminaCost(weapon(W.longBow), man({ fatigue: 100 })), 36, 'never the last point');
  assert.equal(swingStaminaCost(weapon(W.longBow), man({ fatigue: 40 })), 0);
  const runner = man();
  for (let i = 0; i < 600; i++) staminaRun(runner, 3, 1 / 60);
  assert.ok(Math.abs((6400 - runner.fatigue) - RUN_POINTS_PER_S * 64 * 10) <= 1, `ten seconds of a sprint: ${6400 - runner.fatigue}`);
  for (let i = 0; i < 600; i++) staminaRun(runner, 2, 1 / 60);
  const kept = runner.fatigue;
  staminaRun(runner, 0, 1 / 60);
  assert.equal(runner.fatigue, kept, 'a run and a walk cost nothing');
  // the refill
  const max = maxFatigue(runner), tick = (s) => { for (let i = 0; i < Math.round(s * 60); i++) staminaTick(runner, 1 / 60); };
  runner.fatigue = max / 2;
  tick(REFILL_DELAY_S - 0.5);
  assert.equal(runner.fatigue, max / 2, 'not yet');
  tick(0.5 + REFILL_FULL_S / 4);
  assert.ok(Math.abs(runner.fatigue - max * 0.75) < max * 0.01, `a quarter of the bar in a quarter of three minutes: ${runner.fatigue} of ${max}`);
  tick(REFILL_FULL_S);
  assert.equal(runner.fatigue, max, 'and full, no more');
  runner.health = 0; runner.fatigue = 100; tick(30);
  assert.equal(runner.fatigue, 100, 'not for the dead');
  setPref('bfSwingStamina', false);
  assert.equal(swingFatigueCost(weapon(W.longsword), me), swingFatigueCost(weapon(W.longBow), me), 'off: every weapon the same');
  assert.ok(swingFatigueCost(weapon(W.longsword), me) < 64);
});

// ─── where it lands ──────────────────────────────────────────────────────────────────────────────

test('KIT100 ARROWFALL: my shaft skips off a wall it grazes and tumbles down, and may shatter straight on; a foe\'s, a conjured one and a tumbling one do not; off, it sticks', () => {
  // a wall at z = 5 facing me, met at an angle from straight on (90) to along it (0)
  const wall = { raycast: (o, d, max) => { const t = (5 - o[2]) / d[2]; return t > 0 && t <= max ? t : Infinity; } };
  const shot = (deg, extra = {}) => {
    const a = deg * Math.PI / 180, unit = [Math.cos(a), 0, Math.sin(a)];
    return { m: { fromPlayer: true, pos: [0, 1.5, 4], dir: [...unit], ...extra }, unit, stop: 1 / unit[2] };
  };
  const go = (deg, rolls, extra) => { const s = shot(deg, extra); return { was: afImpact(s.m, wall, s.unit, s.stop, rolls), m: s.m }; };
  const skip = go(15, () => 0.5);
  assert.equal(skip.was, 'bounce');
  assert.ok(skip.m.tumble && skip.m.dir[2] < 0 && skip.m.dir[1] > 0, 'back off the wall with a hop');
  assert.ok(Math.hypot(skip.m.dir[0], skip.m.dir[2]) < 0.4, 'most of its speed gone');
  const up = skip.m.dir[1];
  afTumble(skip.m, 0.5);
  assert.ok(skip.m.dir[1] < up, 'and it falls');
  assert.equal(go(85, () => 0.01).was, 'break');
  assert.equal(go(85, () => 0.5).was, null, 'most strike home and stay');
  assert.equal(go(15, () => AF.shallowChance + 0.01).was, null);
  for (const extra of [{ fromPlayer: false }, { summoned: true }, { orb: true }, { tumble: true }]) assert.equal(go(15, () => 0, extra).was, null, JSON.stringify(extra));
  setPref('bfArrowfall', false);
  assert.equal(go(15, () => 0).was, null);
});

test('KIT84 STRIKE ANYONE: a town\'s defender takes the player\'s blows, arrows and spells; my own crew never; off, the defender is spared', () => {
  const guard = { defender: true, entity: beast() }, mate = { shipmate: true, entity: beast({ team: 'PlayerAlly' }) };
  assert.deepEqual([sparedByPlayer(guard), sparedByPlayer(mate), sparedByPlayer(null)].map(Boolean), [false, true, false]);
  setPref('bfStrikeAnyone', false);
  assert.deepEqual([sparedByPlayer(guard), sparedByPlayer(mate)], [true, true]);
});

test('BF-REN1 SPELL WIND-UPS: a foe\'s spell at a body is wound up on the ground first, a touch quicker, one on itself never; it is loosed when it lands and lost if it breaks; off, loosed at once', () => {
  let T = 0;
  setTacticsClock(() => T);
  resetTactics(); resetBlows(); setPref('enhancedAI', true);
  const ent = { health: 60, maxHealth: 60, mobileType: M.Mage ?? M.Sorcerer, level: 12 };
  const ai = new EnemyAI(new Collider(() => 0), [0, 0, 10], Math.PI, { vitals: () => ent });
  const me = [0, 0, 0];
  for (let i = 0; i < 120 && !['wait', 'engage', 'recover'].includes(ai._tac?.state); i++) { T += 1 / 60; noteLocalPlayer(me, [0, 0, 1]); ai.update(1 / 60, me); }
  assert.ok(['wait', 'engage', 'recover'].includes(ai._tac?.state), `ready: ${ai._tac?.state}`);
  assert.deepEqual([castTells({ rangeType: 0 }), castTells({ rangeType: 2 }), castTells(null)], [false, true, false]);
  const state = ai._tac.state;
  assert.equal(startCastTell(ai, { spell: { rangeType: 0 }, touch: false }, me), null, 'on itself: at once');
  const b = startCastTell(ai, { spell: { rangeType: 2 }, touch: false }, me);
  assert.ok(b && b.bfCast && ai._tac.state === 'windup' && ai._tac.blow === b);
  assert.equal(castTellState(ai, { blow: b, touch: false }, 2), 'hold');
  b.castAt = T;
  assert.equal(castTellState(ai, { blow: b, touch: false }, 2), 'cast');
  b.castAt = null; ai._tac.blow = null;
  assert.equal(castTellState(ai, { blow: b, touch: false }, 2), 'drop', 'broken: lost');
  assert.ok(CAST_TELL.touch < CAST_TELL.windup);
  ai._tac.state = state;
  setPref('bfSpellTells', false);
  assert.equal(startCastTell(ai, { spell: { rangeType: 2 }, touch: false }, me), null);
  resetTactics(); resetBlows();
});
