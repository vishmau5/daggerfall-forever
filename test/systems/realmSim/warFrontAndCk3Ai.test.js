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
import { create } from '../../../src/systems/realmSim/state.js';
import { resolveDilemma, triggerDilemma } from '../../../src/systems/realmSim/dilemmas.js';
import { collectDefensiveAlliesDetailed, consider } from '../../../src/systems/realmSim/wars.js';
import { formMarriageAlliance } from '../../../src/systems/realmSim/alliances.js';
import { remember } from '../../../src/systems/realmSim/opinions.js';
import { pack, unpack } from '../../../src/systems/realmSim/save.js';
import { isEmbargoed } from '../../../src/systems/realmSim/trade.js';
import { claim } from '../../../src/systems/realmSim/titles.js';

test('CK3 Personality & Enemy Strategic Brain: Vultures dogpile weakened targets; Schemers plot instead of suiciding', () => {
  const vulture = { traits: [3, 5], stress: 0, skills: { intrigue: 8 } }; // Greedy (3) + Deceitful (5)
  const vp = derivePersonality(vulture);
  assert.equal(vp.archetype, 'vulture');
  const vStrat = chooseEnemyStrategy({ attacker: vulture, ratio: 0.95, targetExhaustion: 45 });
  assert.equal(vStrat.action, 'dogpile');

  const schemer = { traits: [5, 9], stress: 10, skills: { intrigue: 16 } }; // Deceitful (5) + Wrathful (9)
  const sp = derivePersonality(schemer);
  assert.equal(sp.archetype, 'schemer');
  const sStrat = chooseEnemyStrategy({ attacker: schemer, ratio: 0.8, opinionScore: -50 });
  assert.equal(sStrat.action, 'scheme');
  assert.equal(sStrat.schemeKind, 'murder');

  const rational = { traits: [8, 11], stress: 0, skills: { intrigue: 8 } }; // Calm (8) + Content (11)
  assert.equal(shouldOfferWhitePeace(rational, 68, 0, -50), true);
});

test('CK3 Ally AI: Call-to-Arms acceptance, token vs full support, War Coordination stance, and Dragged-into-Wars fatigue', () => {
  /** @type {any} */
  const s = {
    day: 100,
    chars: {
      ally: { id: 'ally', dead: false, traits: [6, 0], gold: 200, dread: 0, region: 17, skills: {} }, // Just (6) + Brave (0)
      brokeAlly: { id: 'brokeAlly', dead: false, traits: [5, 3], gold: -200, dread: 0, region: 18, skills: {} }, // Deceitful (5) + Greedy (3)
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

// ---- Regressions 1-5 ----
test('Regression 1: derivePersonality uses canonical courtLaw.js TRAITS indices (0..15)', () => {
  // 2=generous reduces greed; 3=greedy raises greed; 4=honest raises honor; 5=deceitful lowers honor; 14=kind lowers vengefulness; 15=cruel raises vengefulness
  const generousHonest = derivePersonality({ traits: [2, 4, 14], stress: 0, skills: { intrigue: 6 } });
  assert.ok(generousHonest.greed < 0, 'generous (2) must lower greed');
  assert.ok(generousHonest.honor > 40, 'honest (4) + generous (2) + kind (14) must raise honor');
  assert.ok(generousHonest.vengefulness < 0, 'kind (14) + generous (2) must lower vengefulness');
  assert.equal(generousHonest.archetype, 'honorable');

  const greedyCruel = derivePersonality({ traits: [3, 5, 15], stress: 0, skills: { intrigue: 10 } });
  assert.ok(greedyCruel.greed > 40, 'greedy (3) must raise greed');
  assert.ok(greedyCruel.honor < -50, 'deceitful (5) + cruel (15) + greedy (3) must lower honor');
  assert.ok(greedyCruel.vengefulness > 30, 'cruel (15) + deceitful (5) must raise vengefulness');
});

test('Regression 2: resolveDilemma refuse passes event array (not string) to addStress and records mentalBreak', () => {
  const s = create({
    seed: 77,
    day: 10,
    lands: [{ r: 17, seat: '100,200', people: 0, at: [100, 200], towns: [{ k: '100,200', p: 11 }, { k: '101,200', p: 22 }] }],
  });
  const liegeId = /** @type {string} */ (s.titles['d.17'].holder);
  s.chars[liegeId].stress = 95; // +12 crosses 100 -> triggers mentalBreak(s, liege, 1, evOut)
  const d = triggerDilemma(s, 'council_demand', 17, [], 'P:0', null);
  assert.ok(d);
  const out = /** @type {any[]} */ ([]);
  const res = resolveDilemma(s, d.id, 'refuse', out, 'P:0');
  assert.equal(res.ok, true);
  assert.equal(s.chars[liegeId].stress, 72, '95 + 12 = 107 crossed 100 and triggered mentalBreak (-35 relief -> 72)');
  assert.ok(out.some((e) => e.t === 'stressBreak'), 'evOut received stressBreak event instead of string');
});

test('Regression 3: wars.consider() aiScheme actually starts Schemes.begin (murder/hook) or imposeEmbargo and emits aiScheme only when started', () => {
  const s = create({
    seed: 55,
    day: 20,
    lands: [
      { r: 17, seat: '100,200', people: 0, at: [100, 200], towns: [{ k: '100,200', p: 101 }] },
      { r: 23, seat: '140,210', people: 0, at: [140, 210], towns: [{ k: '140,210', p: 202 }] },
    ],
  });
  const aId = /** @type {string} */ (s.titles['d.17'].holder);
  const bId = /** @type {string} */ (s.titles['d.23'].holder);
  // Make A a schemer (Deceitful 5 + Wrathful 9, high intrigue) with a claim on B, outmatched in levies -> action === 'scheme', kind === 'murder'
  s.chars[aId].traits = [5, 9, 15];
  s.chars[aId].skills.intrigue = 18;
  claim(s.titles['d.23'], aId, 'forged', s.day);
  remember(s, aId, bId, 'rivalry', -60);
  s.rules = { aiAggression: 2.5 };

  const snap = /** @type {any} */ ({
    day: s.day,
    holders: {},
    men: { 'c.100,200': 100, 'c.140,210': 500 },
    beside: { 17: [23], 23: [17] },
    bound: [],
    busy: [],
    near: [],
    served: {},
    named: {},
  });

  // 3a: Murder scheme actually starts
  const out1 = /** @type {any[]} */ ([]);
  let fired = false;
  for (let d = 0; d < 25 && !fired; d++) {
    s.day += 1;
    snap.day = s.day;
    consider(s, snap, aId, out1);
    fired = out1.some((e) => e.t === 'aiScheme');
  }
  assert.equal(fired, true, 'aiScheme fired once scheme started');
  assert.ok(s.schemes.some((sc) => sc.by === aId && sc.on === bId && sc.kind === 'murder'), 'Schemes.begin created real murder scheme');

  // 3b: If scheme cannot start (attacker already has an active scheme), aiScheme is NOT emitted
  const out2 = /** @type {any[]} */ ([]);
  for (let d = 0; d < 20; d++) {
    s.day += 1;
    snap.day = s.day;
    consider(s, snap, aId, out2);
  }
  assert.equal(out2.some((e) => e.t === 'aiScheme'), false, 'aiScheme not emitted when Schemes.begin returns null');

  // 3c: Embargo scheme actually imposes embargo
  s.schemes = [];
  s.chars[aId].traits = [5, 10]; // Deceitful (5) + Ambitious (10) -> schemer with greed 20 >= 15, vengefulness 20 < 35 -> embargo
  s.opinions = {};
  const out3 = /** @type {any[]} */ ([]);
  let embFired = false;
  for (let d = 0; d < 25 && !embFired; d++) {
    s.day += 1;
    snap.day = s.day;
    consider(s, snap, aId, out3);
    embFired = out3.some((e) => e.t === 'aiScheme' && e.kind === 'embargo');
  }
  assert.equal(embFired, true, 'embargo aiScheme fired');
  assert.equal(isEmbargoed(s, 17, 23), true, 'imposeEmbargo recorded active embargo');
});

test('Regression 4: collectDefensiveAlliesDetailed is pure and does not mutate opinions or break alliances before war is declared', () => {
  const s = create({
    seed: 88,
    day: 30,
    lands: [
      { r: 17, seat: '100,200', people: 0, at: [100, 200], towns: [{ k: '100,200', p: 101 }] },
      { r: 23, seat: '140,210', people: 0, at: [140, 210], towns: [{ k: '140,210', p: 202 }] },
      { r: 20, seat: '160,230', people: 0, at: [160, 230], towns: [{ k: '160,230', p: 303 }] },
    ],
  });
  const atk = /** @type {string} */ (s.titles['d.17'].holder);
  const def = /** @type {string} */ (s.titles['d.23'].holder);
  const al = /** @type {string} */ (s.titles['d.20'].holder);
  formMarriageAlliance(s, def, al, [def, al], []);
  s.chars[al].traits = [5, 3]; // Deceitful + Greedy -> low honor, breaks alliance on refusal
  s.chars[al].gold = -300; // indebted -> refuses CTA

  const opinionsBefore = JSON.stringify(s.opinions);
  const alliancesBefore = s.alliances?.length ?? 0;

  // Pure evaluation must NOT mutate opinions or break the alliance
  const cta = collectDefensiveAlliesDetailed(s, atk, def, null);
  assert.deepEqual(cta.refused, [al]);
  assert.equal(JSON.stringify(s.opinions), opinionsBefore, 'opinions untouched during pure evaluation');
  assert.equal(s.alliances?.length ?? 0, alliancesBefore, 'alliances untouched during pure evaluation');

  // Even when consider() decides NOT to declare war (ratio too low), alliance & opinions stay intact
  claim(s.titles['d.23'], atk, 'forged', s.day);
  const snap = /** @type {any} */ ({
    day: s.day,
    holders: {},
    men: { 'c.100,200': 50, 'c.140,210': 1000, 'c.160,230': 200 },
    beside: { 17: [23], 23: [17] },
    bound: [],
    busy: [],
    near: [],
    served: {},
    named: {},
  });
  const out = /** @type {any[]} */ ([]);
  assert.equal(consider(s, snap, atk, out), false);
  assert.equal(JSON.stringify(s.opinions), opinionsBefore, 'opinions untouched when war not declared');
  assert.equal(s.alliances?.length ?? 0, alliancesBefore, 'alliance untouched when war not declared');
  assert.equal(out.some((e) => e.t === 'allyRefused'), false);
});

test('Regression 5: save.js unpack preserves opinion reason strings up to 40 characters', () => {
  const s = create({
    seed: 99,
    day: 40,
    lands: [
      { r: 17, seat: '100,200', people: 0, at: [100, 200], towns: [{ k: '100,200', p: 101 }] },
      { r: 23, seat: '140,210', people: 0, at: [140, 210], towns: [{ k: '140,210', p: 202 }] },
    ],
  });
  const a = /** @type {string} */ (s.titles['d.17'].holder);
  const b = /** @type {string} */ (s.titles['d.23'].holder);
  const longReason = 'dragged_into_wars_across_iliac_bay_36ch'; // 39 chars (> 16, <= 40)
  remember(s, a, b, longReason, -20);
  const restored = unpack(pack(s));
  assert.ok(restored);
  const mods = restored.opinions[`${a}>${b}`];
  assert.ok(Array.isArray(mods) && mods.length > 0);
  assert.equal(mods[0].why, longReason);
});
