// @ts-check
// MYSTIC-ARTS unit tests: Meridian Touch & Celestial Seize mechanics, settings contract,
// keybind registration, loot pull, combat disarm, covert pickpocket, and boss/safety guards.

import { MYSTIC_POWERS } from '../../src/combat/mysticPowers.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MYSTIC_ARTS,
  MERIDIAN_ACUPOINTS,
  mysticArtsEnabled,
  computeMeridianProfile,
  computeSeizeProfile,
  pickMysticTarget,
  executeMeridianTouch,
  executeCelestialSeize,
} from '../../src/combat/mysticArts.js';
import { MYSTIC_FORMS } from '../../src/combat/mysticForms.js';
import '../../src/combat/mysticArtsRig.js';
import { MENU_ARTS, TOOL_ARTS, mysticEntryById } from '../../src/ui/mysticArtsUi.js';
import { FEATURES, checkFeature } from '../../src/systems/features.js';
import { whereIs } from '../../src/ui/settings/settingsMap.js';
import { setPref, _resetForTests as resetPrefs } from '../../src/systems/uiPrefs.js';
import { ACTIONS, PORT_ACTIONS, DEFAULT_BINDINGS, ACTION_GROUPS } from '../../src/systems/inputActions.js';
import { SKILLS } from '../../src/systems/skills.js';
import { EQUIP_SLOTS, equipTableOf } from '../../src/systems/equip.js';
import { FATIGUE_MULTIPLIER } from '../../src/systems/statMods.js';

function makePlayer(overrides = {}) {
  const skills = new Array(35).fill(40);
  skills[SKILLS.Mysticism] = 65;
  skills[SKILLS.HandToHand] = 60;
  skills[SKILLS.Pickpocket] = 70;
  skills[SKILLS.Stealth] = 65;
  return {
    isPlayer: true,
    level: 10,
    health: 120,
    maxHealth: 120,
    magicka: 100,
    maxMagicka: 100,
    fatigue: 120 * FATIGUE_MULTIPLIER,
    goldPieces: 50,
    skills,
    stats: { strength: 55, intelligence: 60, willpower: 65, agility: 60, endurance: 55, personality: 50, speed: 55, luck: 50 },
    items: [],
    activeEffects: [],
    ...overrides,
  };
}

function makeFoe(overrides = {}) {
  const sword = {
    uid: 101,
    group: 'Weapons',
    templateIndex: 118,
    name: 'Steel Longsword',
    shortName: 'Steel Longsword',
    weightInKg: 4.5,
    value: 120,
    currentCondition: 100,
    equipSlot: EQUIP_SLOTS.RightHand,
  };
  const entity = {
    name: 'Bandit',
    level: 6,
    health: 80,
    maxHealth: 80,
    fatigue: 80 * FATIGUE_MULTIPLIER,
    isClass: true,
    items: [sword],
    activeEffects: [],
    ...(overrides.entity ?? {}),
  };
  const slots = equipTableOf(entity);
  if (overrides.equippedWeapon !== null) {
    slots[EQUIP_SLOTS.RightHand] = overrides.equippedWeapon ?? sword;
  }
  const staggers = [];
  const foe = {
    dead: false,
    height: 1.8,
    entity,
    ai: {
      feet: new Float32Array([0, 0, 5]),
      isHostile: overrides.hostile ?? true,
      makeEnemyHostileToAttacker() { this.isHostile = true; },
      stagger(s) { staggers.push(s); },
    },
    staggers,
    ...(overrides.foe ?? {}),
  };
  return { foe, sword };
}

test('Settings & KB1 contract: feat:dff-mystic-arts and MysticArt/MysticWheel actions are cleanly registered', () => {
  resetPrefs();
  try {
    const entry = FEATURES.find((f) => f.id === 'dff-mystic-arts');
    assert.ok(entry, 'feat:dff-mystic-arts exists in FEATURES');
    assert.deepEqual(checkFeature(entry), []);
    const loc = whereIs('feat:dff-mystic-arts');
    assert.equal(loc?.tab.id, 'combat');
    assert.equal(loc?.section.id, 'rules');

    assert.equal(mysticArtsEnabled(), true);
    setPref('dffMysticArts', false);
    assert.equal(mysticArtsEnabled(), false);
    setPref('dffMysticArts', true);
    assert.equal(mysticArtsEnabled(), true);

    assert.ok(ACTIONS.includes('MysticArt'));
    assert.ok(ACTIONS.includes('MysticWheel'));
    assert.ok(PORT_ACTIONS.includes('MysticArt'));
    assert.ok(PORT_ACTIONS.includes('MysticWheel'));
    assert.ok(DEFAULT_BINDINGS.some(([c, a]) => c === 'F8' && a === 'MysticArt'));
    assert.ok(DEFAULT_BINDINGS.some(([c, a]) => c === 'ControlRight' && a === 'MysticWheel'));
    const combatRows = ACTION_GROUPS.find((g) => g.title === 'Combat')?.rows.map((r) => r.action) ?? [];
    assert.ok(combatRows.includes('MysticArt'));
    assert.ok(combatRows.includes('MysticWheel'));
    assert.equal(MYSTIC_ARTS.length, 2);
    // PIN MOVED (MYSTIC-FORMS): the three forms - Tai Chi, Serene Breeze and Blinding Mist - beside the four touches
    assert.deepEqual(MERIDIAN_ACUPOINTS.slice(0, 4).map((a) => a.id), ['immobilize', 'vital-break', 'calm-seal', 'grapple']);
    assert.deepEqual(MERIDIAN_ACUPOINTS.slice(4), [...MYSTIC_FORMS, ...MYSTIC_POWERS]);   // PIN MOVED (MYSTIC-POWERS): and the eleven powers after them
    assert.equal(MYSTIC_FORMS.length, 3);
    for (const a of MERIDIAN_ACUPOINTS) assert.ok(a.name && a.tag && a.desc, `${a.id} has its words`);
    const grappleProf = computeMeridianProfile(makePlayer(), 'grapple', null);
    assert.equal(grappleProf.acupoint.id, 'grapple');
    assert.equal(grappleProf.damage, 0);
    assert.equal(grappleProf.magickaCost, 0);

    // Grappling Hook moved into Mystic Arts menu alongside Tai Chi, Meridian Touch, and Celestial Seize; Glider/Explosive Leap/Crow Wings removed from tool row
    assert.deepEqual(TOOL_ARTS.map((x) => x.id), ['celestial-seize']);
    assert.deepEqual(MENU_ARTS.map((x) => x.id), ['tai-chi', 'immobilize', 'celestial-seize', 'grapple']);
    const api = globalThis.__dffMysticArts;
    assert.deepEqual(api.arts().map((x) => x.name), ['Tai Chi', 'Meridian Touch', 'Celestial Seize', 'Grappling Hook']);
    for (const id of ['serene-breeze', 'blinding-mist', 'ambush', 'stab', 'force-palm', 'vital-break', 'calm-seal', 'focus']) { api.selectArt('meridian-touch', id); assert.equal(api.acupoint(), 'tai-chi', `${id} cannot be taken in hand`); }
    api.selectArt('meridian-touch', 'immobilize'); assert.equal(api.acupoint(), 'immobilize');
    assert.equal(mysticEntryById('celestial-seize').artId, 'celestial-seize');
  } finally {
    resetPrefs();
  }
});

test('Meridian Touch: immobilizes normal foes with Paralyze, staggers bosses without freeze, and Vital Break deals heavy damage', () => {
  const player = makePlayer();
  const { foe } = makeFoe({ hostile: true });
  const target = pickMysticTarget({
    artId: 'meridian-touch',
    camera: { pos: new Float32Array([0, 1.6, 0]), yaw: 0, pitch: 0 },
    foes: [foe],
  });
  assert.ok(target && target.foe === foe);

  // Stillpoint immobilizes normal foe (a light blow; PIN MOVED, LEVEL-BALANCE: grown with the player's level, ten here)
  const freezeRes = executeMeridianTouch({ entity: player, target, acupointId: 'immobilize', roll: () => 0.1 });
  assert.equal(freezeRes.ok, true);
  assert.equal(freezeRes.outcome, 'immobilized');
  assert.equal(freezeRes.damage, 4);
  assert.ok(foe.staggers.length >= 1);

  // Vital Break shatters stance & drains fatigue (10% damage scaled by Strength & Intelligence)
  const fatBefore = foe.entity.fatigue;
  const vitalRes = executeMeridianTouch({ entity: player, target, acupointId: 'vital-break', roll: () => 0.1 });
  assert.equal(vitalRes.ok, true);
  assert.equal(vitalRes.outcome, 'vital-break');
  assert.equal(vitalRes.damage, 9);
  const at = (level) => computeMeridianProfile(makePlayer({ level }), 'vital-break', null).damage;
  assert.ok(at(1) < at(10) && at(10) < at(30), `a level tells: ${at(1)}, ${at(10)}, ${at(30)}`);
  assert.ok(vitalRes.damage > freezeRes.damage);
  assert.ok(foe.entity.fatigue < fatBefore);

  // Strength & Intelligence scaling on Meridian Touch damage (independent of Luck)
  const lowStats = makePlayer({ stats: { strength: 30, intelligence: 30, willpower: 90, agility: 60, endurance: 55, personality: 50, speed: 55, luck: 50 } });
  const highStr = makePlayer({ stats: { strength: 100, intelligence: 30, willpower: 30, agility: 60, endurance: 55, personality: 50, speed: 55, luck: 50 } });
  const highInt = makePlayer({ stats: { strength: 30, intelligence: 100, willpower: 30, agility: 60, endurance: 55, personality: 50, speed: 55, luck: 50 } });
  const highStrInt = makePlayer({ stats: { strength: 100, intelligence: 100, willpower: 30, agility: 60, endurance: 55, personality: 50, speed: 55, luck: 50 } });
  assert.ok(computeMeridianProfile(highStr, 'immobilize', foe).damage > computeMeridianProfile(lowStats, 'immobilize', foe).damage, 'Higher Strength increases Stillpoint damage');
  assert.ok(computeMeridianProfile(highInt, 'immobilize', foe).damage > computeMeridianProfile(lowStats, 'immobilize', foe).damage, 'Higher Intelligence increases Stillpoint damage');
  assert.ok(computeMeridianProfile(highStrInt, 'vital-break', foe).damage > computeMeridianProfile(lowStats, 'vital-break', foe).damage, 'Higher Strength & Intelligence increase Vital Break damage');

  // Luck scaling on Mystic Arts abilities (chance, duration, stagger, fatigue drain)
  const lowLuck = makePlayer({ stats: { strength: 55, intelligence: 60, willpower: 65, agility: 60, endurance: 55, personality: 50, speed: 55, luck: 20 } });
  const highLuck = makePlayer({ stats: { strength: 55, intelligence: 60, willpower: 65, agility: 60, endurance: 55, personality: 50, speed: 55, luck: 100 } });
  const lowLuckStill = computeMeridianProfile(lowLuck, 'immobilize', foe);
  const highLuckStill = computeMeridianProfile(highLuck, 'immobilize', foe);
  assert.equal(highLuckStill.damage, lowLuckStill.damage, 'Luck does not alter Meridian Touch damage');
  assert.ok(highLuckStill.successChance > lowLuckStill.successChance, 'Higher Luck increases Stillpoint chance');
  assert.ok(highLuckStill.durationRounds > lowLuckStill.durationRounds, 'Higher Luck extends Stillpoint duration');
  assert.ok(highLuckStill.staggerS > lowLuckStill.staggerS, 'Higher Luck extends Stillpoint stagger');

  const lowLuckVital = computeMeridianProfile(lowLuck, 'vital-break', foe);
  const highLuckVital = computeMeridianProfile(highLuck, 'vital-break', foe);
  assert.ok(highLuckVital.successChance > lowLuckVital.successChance, 'Higher Luck increases Vital Break chance');
  assert.ok(highLuckVital.staggerS > lowLuckVital.staggerS, 'Higher Luck extends Vital Break stagger');
  assert.ok(highLuckVital.fatigueDrain > lowLuckVital.fatigueDrain, 'Higher Luck increases Vital Break fatigue drain');

  const lowLuckSeal = computeMeridianProfile(lowLuck, 'calm-seal', foe);
  const highLuckSeal = computeMeridianProfile(highLuck, 'calm-seal', foe);
  assert.ok(highLuckSeal.successChance > lowLuckSeal.successChance, 'Higher Luck increases Qi Seal chance');
  assert.ok(highLuckSeal.durationRounds > lowLuckSeal.durationRounds, 'Higher Luck extends Qi Seal duration');

  const disarmTarget = { kind: 'disarm', foe, name: 'Bandit', pos: [0, 1, 5], feet: [0, 0, 5], distance: 5 };
  assert.ok(
    computeSeizeProfile(highLuck, disarmTarget).successChance > computeSeizeProfile(lowLuck, disarmTarget).successChance,
    'Higher Luck increases Celestial Seize disarm chance',
  );
  const pickTargetLuck = { kind: 'pickpocket', foe, name: 'Traveler', pos: [0, 1, 5], feet: [0, 0, 5], distance: 5 };
  assert.ok(
    computeSeizeProfile(highLuck, pickTargetLuck).successChance > computeSeizeProfile(lowLuck, pickTargetLuck).successChance,
    'Higher Luck increases Celestial Seize pickpocket chance',
  );

  // Boss resists freeze, receives boss-stagger instead
  const { foe: boss } = makeFoe({ hostile: true, entity: { bossTraits: ['colossus'] } });
  const bossTarget = { ...target, foe: boss };
  const bossProfile = computeMeridianProfile(player, 'immobilize', boss);
  assert.equal(bossProfile.boss, true);
  const bossRes = executeMeridianTouch({ entity: player, target: bossTarget, acupointId: 'immobilize', roll: () => 0.05 });
  assert.equal(bossRes.ok, true);
  assert.equal(bossRes.outcome, 'boss-stagger');
});

test('Celestial Seize: pulls distant ground loot cleanly and strips stale equipSlot', () => {
  const player = makePlayer();
  const lootItem = { uid: 202, group: 'MiscItems', templateIndex: 250, name: 'Ruby Gem', equipSlot: EQUIP_SLOTS.RightHand };
  const pile = { id: 1, pos: [0, 0, 8], items: [lootItem], dead: false, inactive: false };
  let released = false;
  const lootPool = {
    releaseEmptied() { released = true; },
  };
  const target = pickMysticTarget({
    artId: 'celestial-seize',
    camera: { pos: new Float32Array([0, 1.5, 0]), yaw: 0, pitch: -0.14 },
    lootPiles: [pile],
  });
  assert.ok(target && target.kind === 'loot' && target.pile === pile);

  const res = executeCelestialSeize({ entity: player, target, lootPool, roll: () => 0.2 });
  assert.equal(res.ok, true);
  assert.equal(res.outcome, 'loot-pulled');
  assert.equal(pile.items.length, 0);
  assert.equal(player.items.includes(lootItem), true);
  assert.equal('equipSlot' in lootItem, false, 'stale equipSlot stripped on transfer');
  assert.equal(released, true);
});

test('Celestial Seize: disarms hostile enemy weapon in both equipTableOf and items, and covertly pickpockets non-hostiles', () => {
  const player = makePlayer();
  const { foe, sword } = makeFoe({ hostile: true });
  const dropped = [];
  const lootPool = {
    dropPile(items, pos) {
      const p = { items, pos };
      dropped.push(p);
      return p;
    },
  };
  const target = pickMysticTarget({
    artId: 'celestial-seize',
    camera: { pos: new Float32Array([0, 1.6, 0]), yaw: 0, pitch: 0 },
    foes: [foe],
  });
  assert.equal(target?.kind, 'disarm');

  const disarmRes = executeCelestialSeize({ entity: player, target, lootPool, roll: () => 0.1 });
  assert.equal(disarmRes.ok, true);
  assert.equal(disarmRes.outcome, 'disarmed');
  assert.equal(disarmRes.disarmedWeapon, sword);
  assert.equal(equipTableOf(foe.entity)[EQUIP_SLOTS.RightHand], null);
  assert.equal(foe.entity.items.includes(sword), false);
  assert.equal('equipSlot' in sword, false);
  assert.equal(dropped.length, 1);

  // Non-hostile covert pickpocket yields gold via canonical goldPieces counter
  const { foe: npc } = makeFoe({ hostile: false, equippedWeapon: null, entity: { items: [] } });
  const pickTarget = { kind: 'pickpocket', foe: npc, name: 'Traveler', pos: [0, 1, 5], feet: [0, 0, 5], distance: 5 };
  const pickProf = computeSeizeProfile(player, pickTarget, { witnessed: false });
  assert.equal(pickProf.mode, 'pickpocket');
  const goldBefore = player.goldPieces;
  const stealRes = executeCelestialSeize({ entity: player, target: pickTarget, roll: () => 0.1 });
  assert.equal(stealRes.ok, true);
  assert.equal(stealRes.outcome, 'stolen-gold');
  assert.ok(player.goldPieces > goldBefore);
});
test('TOOL ROW: the arrows hold only Dwemer tools (no Grapple/Glider/Explosive Leap/Crow Wings/Celestial Seize); Grapple is in Mystic Arts', async () => {
  const { TOOLS, createToolBelt } = await import('../../src/systems/tools/toolBelt.js');
  for (const removed of ['grapple', 'glider', 'explosive-leap', 'crow-wings', 'celestial-seize']) {
    assert.ok(!TOOLS.includes(removed), `${removed} should not be in held-arrow TOOLS`);
  }
  assert.equal(TOOLS.length, 6);
  assert.ok(MENU_ARTS.some((x) => x.id === 'grapple') && MENU_ARTS.some((x) => x.id === 'celestial-seize'));
  const b = createToolBelt({ desk: () => null, arts: () => true, artWait: () => 0, grappleWait: () => 0, gliding: () => false, wings: () => false });
  for (let i = 0; i < TOOLS.length; i++) { const v = b.view(); assert.equal(v.tools.length, 6); assert.ok(v.name && v.says); b.step(1); }
});
