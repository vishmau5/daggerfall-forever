// @ts-check
// PHYSICALLY REACTIVE WAR WORLD & CK3-STYLE AI TESTS

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  derivePersonality,
  chooseEnemyStrategy,
  evaluateCallToArms,
  setAllyWarOrder,
  recordAllyCall,
  recordAllyContribution,
  shouldOfferWhitePeace,
} from '../../../src/systems/realmSim/ck3Ai.js';
import {
  resetWarFront,
  recordPostWarScar,
  postWarScarOf,
  warFrontTownProfile,
  rollWarRoadEncounter,
} from '../../../src/systems/politics/warFront.js';

test('CK3 Personality & Enemy Strategic Brain: Vultures dogpile weakened targets; Schemers plot instead of suiciding', () => {
  const vulture = { traits: [4, 7], stress: 0, skills: { intrigue: 8 } }; // Greedy + Deceitful
  const vp = derivePersonality(vulture);
  assert.equal(vp.archetype, 'vulture');
  const vStrat = chooseEnemyStrategy({ attacker: vulture, ratio: 0.95, targetExhaustion: 45 });
  assert.equal(vStrat.action, 'dogpile');

  const schemer = { traits: [7, 9], stress: 10, skills: { intrigue: 16 } }; // Deceitful + Vengeful
  const sp = derivePersonality(schemer);
  assert.equal(sp.archetype, 'schemer');
  const sStrat = chooseEnemyStrategy({ attacker: schemer, ratio: 0.8, opinionScore: -50 });
  assert.equal(sStrat.action, 'scheme');
  assert.equal(sStrat.schemeKind, 'murder');

  const rational = { traits: [8, 11], stress: 0, skills: { intrigue: 8 } };
  assert.equal(shouldOfferWhitePeace(rational, 68, 0, -50), true);
});

test('CK3 Ally AI: Call-to-Arms acceptance, token vs full support, War Coordination stance, and Dragged-into-Wars fatigue', () => {
  /** @type {any} */
  const s = {
    day: 100,
    chars: {
      ally: { id: 'ally', dead: false, traits: [6, 0], gold: 200, dread: 0, region: 17, skills: {} },
      brokeAlly: { id: 'brokeAlly', dead: false, traits: [7, 4], gold: -200, dread: 0, region: 18, skills: {} },
      caller: { id: 'caller', dead: false, traits: [], gold: 100, dread: 20, region: 17, skills: {} },
      enemy: { id: 'enemy', dead: false, traits: [], gold: 100, dread: 0, region: 19, skills: {} },
    },
    titles: {},
    wars: [],
    opinions: {},
    byHolder: {},
  };

  const good = evaluateCallToArms(s, 'ally', 'caller', 'enemy');
  assert.equal(good.accept, true);
  assert.equal(good.commitment, 0.7);

  setAllyWarOrder(s, 'ally', 'siege');
  const ordered = evaluateCallToArms(s, 'ally', 'caller', 'enemy');
  assert.equal(ordered.stance, 'siege');

  const bad = evaluateCallToArms(s, 'brokeAlly', 'caller', 'enemy');
  assert.equal(bad.accept, false);
  assert.equal(bad.breakAlliance, true);

  recordAllyCall(s, 'ally', 'caller');
  const f2 = recordAllyCall(s, 'ally', 'caller');
  assert.equal(f2.calls, 2);
  assert.equal(recordAllyContribution(s, 'ally', 'caller', 25), 25);
});

test('Physically Reactive War World: frontline town drain/prices, wartime road encounters, and 30-day post-war scars', () => {
  resetWarFront();
  const front = warFrontTownProfile(17, { atWar: true, exhaustion: 60 }, 200);
  assert.equal(front.frontline, true);
  assert.equal(front.guardPatrolMult, 2);
  assert.equal(front.nightBraziers, true);
  assert.equal(front.tavernMercs, true);
  assert.ok(front.civilianDrainMult < 0.8);
  assert.ok(front.shortagePriceMult > 1.15);
  assert.ok(front.shortageNotice?.includes('War Shortages'));

  const cp = rollWarRoadEncounter({ regionA: 17, regionB: 18, exhaustion: 40, playerEnemyAligned: true, rnd: () => 0.1 });
  assert.equal(cp.kind, 'wartime_checkpoint');
  assert.equal(cp.hostileArrest, true);

  const convoy = rollWarRoadEncounter({ regionA: 17, regionB: 18, exhaustion: 40, rnd: () => 0.65 });
  assert.equal(convoy.kind, 'supply_convoy');
  assert.ok(convoy.warScoreSwing > 0);

  recordPostWarScar(17, { day: 200, outcome: 'enforced', victorRegion: 18 });
  const day5 = postWarScarOf(17, 205);
  assert.ok(day5);
  assert.equal(day5.bannerShifted, true);
  assert.equal(day5.daysLeft, 25);
  assert.ok(day5.activeProsperityMod < 0);
  assert.equal(postWarScarOf(17, 231), null);
});
