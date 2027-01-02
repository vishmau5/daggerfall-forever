// @ts-check
// Kenshi-style NPC Survival & Limb Wounds unit tests + Settings Contract (npc-life Part 3)
import test from 'node:test';
import assert from 'node:assert/strict';
import { FEATURES, checkFeature } from '../../../src/systems/features.js';
import { whereIs } from '../../../src/ui/settings/settingsMap.js';
import { setPref } from '../../../src/systems/uiPrefs.js';
import {
  resetKenshiNpcs,
  isKenshiNpcsOn,
  knockdownNpc,
  stepKenshiStates,
  carryWoundedNpc,
  deliverToHealer,
  applyLimbInjury,
  kenshiSpeedMultOf,
  kenshiAttackMultOf,
  healLimbsDaily,
  resolvePostFightOutcome,
  planAllyRescue,
  simulateAutonomousClash,
  tickDistantClashesDay,
  recordSkillUse,
  combatBonusOf,
  canRecruitDesperateNpc,
  recruitDesperateIntoSquad,
  kenshiStateOf,
  snapshotKenshiNpcs,
  restoreKenshiNpcs,
} from '../../../src/systems/livingWorld/kenshiNpcs.js';
import { resetDfMinds, pushThought } from '../../../src/systems/livingWorld/dfNpcMind.js';

test('Settings Contract: feat:dff-kenshi-npcs is registered in Town > Towns & lords and toggles live', () => {
  const entry = FEATURES.find((f) => f.id === 'dff-kenshi-npcs');
  assert.ok(entry, 'dff-kenshi-npcs must exist in FEATURES');
  assert.deepEqual(checkFeature(entry), []);
  const loc = whereIs('feat:dff-kenshi-npcs');
  assert.ok(loc, 'feat:dff-kenshi-npcs must be placed in settingsMap.js');
  assert.equal(loc.tab.id, 'town');
  assert.equal(loc.section.id, 'rule');

  setPref('kenshiNpcs', false);
  assert.equal(isKenshiNpcsOn(), false);
  setPref('kenshiNpcs', true);
  assert.equal(isKenshiNpcsOn(), true);
  setPref('kenshiNpcs', false);
});

test('1) Unconscious knockdown, bleedout, essential safety, wake-up & ally carrying to healer', () => {
  setPref('kenshiNpcs', true);
  resetKenshiNpcs();

  // Essential NPC falls unconscious, never bleeds to death, wakes up later
  const ess = knockdownNpc('ess-1', { name: 'Lord', essential: true, damage: 50, day: 1 });
  assert.equal(ess?.conscious, 'unconscious');
  assert.equal(ess?.bleedRate, 0);
  const res1 = stepKenshiStates(200, 1);
  assert.ok(res1.woke.includes('ess-1'));
  assert.equal(kenshiStateOf('ess-1')?.conscious, 'awake');

  // Non-essential NPC bleeds out if ignored
  knockdownNpc('bandit-1', { name: 'Raider', role: 'bandit', essential: false, damage: 45, day: 1 });
  const res2 = stepKenshiStates(120, 1);
  assert.ok(res2.died.includes('bandit-1'));
  assert.equal(kenshiStateOf('bandit-1')?.conscious, 'dead');

  // Carrying stabilizes bleeding and delivering to healer wakes & treats them
  knockdownNpc('ally-1', { name: 'Bram', role: 'townsfolk', essential: false, damage: 35, day: 1 });
  assert.equal(carryWoundedNpc('rescuer-1', 'ally-1'), true);
  assert.equal(kenshiStateOf('ally-1')?.bleedRate, 0);
  assert.equal(deliverToHealer('ally-1', 1), true);
  assert.equal(kenshiStateOf('ally-1')?.conscious, 'awake');
  setPref('kenshiNpcs', false);
});

test('2) Per-limb injuries slow legs, weaken arms, heal over days, and leave permanent severe wounds', () => {
  setPref('kenshiNpcs', true);
  resetKenshiNpcs();

  // Townsfolk leg injury slows movement; guard arm injury weakens attacks; severe wound permanent
  applyLimbInjury('leg-npc', { limb: 'leftLeg', severity: 60, role: 'townsfolk', day: 1 });
  assert.ok(kenshiSpeedMultOf('leg-npc') < 0.9, 'leg injury slows movement');

  applyLimbInjury('arm-guard', { limb: 'rightArm', severity: 85, role: 'guard', day: 1 });
  assert.ok(kenshiAttackMultOf('arm-guard') < 0.85, 'arm injury weakens attack');
  assert.equal(kenshiStateOf('arm-guard')?.limbs.rightArm.permanent, true, 'severe wound is permanent');

  // Multi-day healing recovers non-permanent limbs fully, permanent capped at 65
  healLimbsDaily(15);
  assert.equal(kenshiStateOf('leg-npc')?.limbs.leftLeg.hp, 100);
  assert.equal(kenshiStateOf('arm-guard')?.limbs.rightArm.hp, 65, 'permanent wound caps recovery at 65');

  // Toggling setting OFF restores 1.0 multipliers immediately
  setPref('kenshiNpcs', false);
  assert.equal(kenshiSpeedMultOf('leg-npc'), 1);
  assert.equal(kenshiAttackMultOf('arm-guard'), 1);
});

test('3) Post-fight winner AI chooses by faction/personality + ally rescue plans carry to healer', () => {
  setPref('kenshiNpcs', true);
  resetKenshiNpcs();

  const guardOutcome = resolvePostFightOutcome({ id: 'g1', faction: 'guards' }, { id: 'b1', name: 'Cutthroat', faction: 'bandits' }, 5);
  assert.equal(guardOutcome.action, 'jail');
  assert.equal(kenshiStateOf('b1')?.jailedUntilDay, 8);

  const banditOutcome = resolvePostFightOutcome({ id: 'b2', faction: 'bandits' }, { id: 'm1', name: 'Merchant', faction: 'caravan', wealthy: true }, 5);
  assert.ok(['ransom', 'loot', 'capture'].includes(banditOutcome.action));

  knockdownNpc('wounded-ally', { name: 'Talen', faction: 'townsfolk', damage: 30, day: 5 });
  const rescue = planAllyRescue('wounded-ally', [{ id: 'helper-1', pos: [1, 0, 1] }], { x: 20, z: 20 });
  assert.equal(rescue?.rescuerId, 'helper-1');
  assert.equal(kenshiStateOf('wounded-ally')?.carriedBy, 'helper-1');
  setPref('kenshiNpcs', false);
});

test('4) Autonomous faction clashes (nearby full + distant cheap daily) with lasting town effects', () => {
  setPref('kenshiNpcs', true);
  resetKenshiNpcs();

  const nearbyRes = simulateAutonomousClash({
    townKey: '109,158',
    townName: 'Daggerfall',
    attackerFaction: 'bandits',
    defenderFaction: 'caravan',
    attackerPower: 40,
    defenderPower: 10,
    nearby: true,
    day: 12,
    fighters: [
      { id: 'raider-a', name: 'Varek', faction: 'bandits' },
      { id: 'caravan-a', name: 'Sera', faction: 'caravan' },
    ],
  });
  assert.equal(nearbyRes.winner, 'bandits');
  assert.ok(nearbyRes.priceDelta > 0 && nearbyRes.safetyDelta < 0 && nearbyRes.controlDelta < 0);
  assert.equal(kenshiStateOf('caravan-a')?.conscious, 'unconscious');

  // Cheap distant daily clashes
  const towns = Array.from({ length: 10 }, (_, i) => ({
    key: `${100 + i},${150 + i}`,
    name: `Town ${i}`,
    underSiege: true,
    guards: 2,
  }));
  const distant = tickDistantClashesDay(towns, 14);
  assert.ok(distant.length > 0, 'distant siege towns resolve autonomous daily clashes');
  setPref('kenshiNpcs', false);
});

test('5) Skill-by-doing progression & survivors returning stronger remembering nemesis + 6) Squad recruitment', () => {
  setPref('kenshiNpcs', true);
  resetKenshiNpcs();
  resetDfMinds();

  // Survivor beaten by player, bandaged/wakes up, gains toughness + melee and remembers nemesis
  knockdownNpc('surv-1', { name: 'Rolf', faction: 'bandits', damage: 22, attackerId: 'player', attackerName: 'Hero', day: 2 });
  deliverToHealer('surv-1', 2);
  recordSkillUse('surv-1', 'melee', 20);
  const bonus = combatBonusOf('surv-1', 'player');
  assert.ok(bonus.hpBonus > 0 && bonus.damageMult > 1 && bonus.nemesis === true);

  // Recruit beaten NPC into existing squadDesk
  const squad = [];
  const check = canRecruitDesperateNpc('surv-1', { day: 3, gold: 200, personality: 60 });
  assert.equal(check.ok, true);
  const rec = recruitDesperateIntoSquad({ id: 'surv-1', name: 'Rolf' }, { squadDesk: { recruit: (e) => { squad.push(e); return true; } }, gold: 200, day: 3 });
  assert.equal(rec.ok, true);
  assert.equal(squad.length, 1);
  assert.equal(squad[0].id, 'surv-1');

  // Desperate high-stress civilian is also recruitable
  pushThought({ id: 'desp-1', name: 'Maren' }, { tag: 'ruined', label: 'lost everything', delta: 70, day: 3 });
  assert.equal(canRecruitDesperateNpc('desp-1', { day: 3, gold: 200 }).ok, true);

  // Save/restore round-trip
  const snap = snapshotKenshiNpcs();
  resetKenshiNpcs();
  assert.equal(kenshiStateOf('surv-1'), null);
  restoreKenshiNpcs(snap);
  assert.equal(kenshiStateOf('surv-1')?.role, 'companion');
  setPref('kenshiNpcs', false);
});
