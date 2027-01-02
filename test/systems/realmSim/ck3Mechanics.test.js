// @ts-check
// HEADLESS UNIT TESTS FOR THE 6 CK3 GRAND STRATEGY MECHANICS:
// 1) Lifestyle Skill Trees & Perks (Golden Obligations, Meritocracy, Truth is Relative)
// 2) Feudal Vassal Contracts & Crown Authority (sliders, clauses, Hook vs Tyranny)
// 3) Men-at-Arms Counters, Named Knights & 3D/Headless Duels
// 4) Activities & Travel (Feast, Hunt, Tournament, stress relief, opinion, intrigue events)
// 5) Dungeon & Prisoners (Ransom, Release for Hook, Recruit, Execute)
// 6) Dynasty Renown & Permanent Legacies + Event Bus Cascades + Save/Load Round-Trip
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { create } from '../../../src/systems/realmSim/state.js';
import { pack, unpack } from '../../../src/systems/realmSim/save.js';
import { processCrossSystemCascades } from '../../../src/systems/realmSim/eventBus.js';
import {
  chooseLifestyle,
  claimLiegeTitle,
  ensureLifestyle,
  fabricateHook,
  hasPerk,
  monthlyLifestyles,
  unlockPerk,
  useGoldenObligations,
} from '../../../src/systems/realmSim/lifestyles.js';
import {
  contractClausesOf,
  crownAuthorityOf,
  modifyVassalContract,
  setCrownAuthority,
  tyrannyOf,
} from '../../../src/systems/realmSim/contracts.js';
import {
  applyFirstPersonDuelResult,
  challengeKnightDuel,
  computeCounterMultiplier,
  ensureKnights,
  recruitMaa,
  resolveBattleMaaAndKnights,
} from '../../../src/systems/realmSim/maaKnights.js';
import { dailyActivities, startActivity } from '../../../src/systems/realmSim/activities.js';
import {
  executePrisoner,
  imprisonCharacter,
  listPrisoners,
  ransomPrisoner,
  recruitPrisoner,
  releaseForHook,
} from '../../../src/systems/realmSim/prisoners.js';
import {
  addHouseRenown,
  dynastyLegacyBonuses,
  ensureDynastyLegacy,
  monthlyDynastyRenown,
  unlockDynastyLegacy,
} from '../../../src/systems/realmSim/legacies.js';
import { getBaseGrandStrategyData } from '../../../src/systems/politics/grandStrategyData.js';

function makeRealm() {
  return create({
    seed: 1337,
    day: 100,
    lands: [
      { r: 17, seat: '100,200', people: 0, at: [100, 200], towns: [{ k: '100,200', p: 111 }, { k: '102,202', p: 222 }] },
      { r: 23, seat: '140,210', people: 0, at: [140, 210], towns: [{ k: '140,210', p: 333 }, { k: '144,212', p: 444 }] },
    ],
  });
}

test('CK3 Data-Driven JSONs load into Grand Strategy data registry', () => {
  const data = getBaseGrandStrategyData();
  assert.equal(data.lifestyles.length, 5);
  assert.equal(data.maaRegiments.length, 4);
  assert.equal(data.activities.length, 3);
  assert.equal(data.legacies.length, 4);
});

test('1) Lifestyles & Perks: monthly XP, Golden Obligations, Meritocracy, and Truth is Relative', () => {
  const s = makeRealm();
  const events = /** @type {any[]} */ ([]);
  const ruler = Object.values(s.chars).find((c) => !c.died && c.region === 17 && s.titles['d.17']?.holder === c.id);
  const vassal = Object.values(s.chars).find((c) => !c.died && c.id !== ruler?.id && s.titles['c.102,202']?.holder === c.id);
  assert.ok(ruler && vassal);

  chooseLifestyle(s, vassal.id, 'stewardship', events);
  for (let i = 0; i < 8; i++) monthlyLifestyles(s, events);
  assert.ok(ensureLifestyle(s, vassal.id).xp.stewardship >= 200);

  assert.equal(unlockPerk(s, vassal.id, 'golden_obligations', events).ok, true);
  assert.equal(unlockPerk(s, vassal.id, 'meritocracy', events).ok, true);
  assert.equal(hasPerk(s, vassal.id, 'meritocracy'), true);

  // Meritocracy claims liege's primary title
  const claimRes = claimLiegeTitle(s, vassal.id, events);
  assert.equal(claimRes.ok, true);
  assert.equal(claimRes.titleId, 'k.17');
  assert.ok(s.titles['k.17'].claims.some((c) => c.by === vassal.id));

  // Truth is Relative fabricates a Hook, then Golden Obligations cashes it in for Gold
  chooseLifestyle(s, vassal.id, 'intrigue', events);
  ensureLifestyle(s, vassal.id).xp.intrigue = 150;
  assert.equal(unlockPerk(s, vassal.id, 'truth_is_relative', events).ok, true);
  assert.equal(fabricateHook(s, vassal.id, ruler.id, events).ok, true);
  const goldBefore = vassal.gold;
  const cash = useGoldenObligations(s, vassal.id, ruler.id, events);
  assert.equal(cash.ok, true);
  assert.ok(cash.gold >= 40);
  assert.equal(vassal.gold, goldBefore + cash.gold);
});

test('2) Feudal Vassal Contracts & Crown Authority: Hook vs Tyranny, sliders, clauses, and Event Bus cascade', () => {
  const s = makeRealm();
  const events = /** @type {any[]} */ ([]);
  const liegeId = /** @type {string} */ (s.titles['d.17'].holder);
  const titleId = 'c.102,202';
  const vassalId = /** @type {string} */ (s.titles[titleId].holder);

  // Raise Crown Authority Lv.2 -> Lv.3
  const ca = setCrownAuthority(s, liegeId, 3, events);
  assert.equal(ca.ok, true);
  assert.equal(crownAuthorityOf(s, liegeId), 3);

  // Modify contract harsher WITHOUT a Hook -> incurs Tyranny
  const resTyr = modifyVassalContract(s, liegeId, titleId, { tax: 0.4, levy: 0.6, councilRights: false }, { useHook: false }, events);
  assert.equal(resTyr.ok, true);
  assert.ok(resTyr.tyrannyAdded > 0);
  assert.ok(tyrannyOf(s, liegeId) > 0);

  // Modify contract harsher WITH a Hook -> spends Hook, zero additional Tyranny
  s.hooks.push({ by: liegeId, on: vassalId, strong: false, since: s.day });
  const tyrBefore = tyrannyOf(s, liegeId);
  const resHook = modifyVassalContract(s, liegeId, titleId, { tax: 0.5, levy: 0.75 }, { useHook: true }, events);
  assert.equal(resHook.ok, true);
  assert.equal(resHook.spentHook, true);
  assert.equal(tyrannyOf(s, liegeId), tyrBefore);

  // Grant Title Protection clause (concession -> zero Tyranny, no Hook needed)
  const resClause = modifyVassalContract(s, liegeId, titleId, { titleProtection: true }, {}, events);
  assert.equal(resClause.ok, true);
  assert.equal(contractClausesOf(s.titles[titleId]).titleProtection, true);

  // Event bus cascade shifts control on crownAuthorityChanged
  s.control = { 17: 70 };
  processCrossSystemCascades(s, events);
  assert.ok(s.control[17] > 70);
});

test('3) Men-at-Arms Counters, Named Knights & 3D Duel handoff', () => {
  const s = makeRealm();
  const events = /** @type {any[]} */ ([]);
  const aId = /** @type {string} */ (s.titles['d.17'].holder);
  const bId = /** @type {string} */ (s.titles['d.23'].holder);

  assert.equal(recruitMaa(s, aId, 'pikemen', events).ok, true);
  assert.equal(recruitMaa(s, bId, 'heavy_cav', events).ok, true);

  // Pikemen counter Heavy Cav (>1x damage), Heavy Cav is countered by Pikemen (<1x damage)
  const pikeVsCav = computeCounterMultiplier(s.maa[aId], s.maa[bId]);
  const cavVsPike = computeCounterMultiplier(s.maa[bId], s.maa[aId]);
  assert.ok(pikeVsCav.damageMult > 1.2);
  assert.ok(cavVsPike.damageMult < 0.7);

  // Battle MaA & Knights
  const impact = resolveBattleMaaAndKnights(s, aId, bId, 17, events);
  assert.ok(impact.knightKills > 0);

  // Queue a 3D Duel and resolve it back into RealmState
  const foeKnight = ensureKnights(s, bId)[0];
  const duel = challengeKnightDuel(s, 'P:hero', bId, foeKnight.id, { region: 17, headless: false }, events);
  assert.equal(duel.ok, true);
  assert.equal(duel.mode, '3d');
  assert.ok(s.pendingDuel);

  const res = applyFirstPersonDuelResult(s, { challengerId: 'P:hero', targetOwnerId: bId, knightId: foeKnight.id, victory: true, region: 17 }, events);
  assert.equal(res.ok, true);
  assert.equal(res.victory, true);
  assert.ok(listPrisoners(s, 'P:hero').some((p) => p.charId === foeKnight.id));
});

test('4) Activities & Travel: Feast travel time, stress relief, opinion boost & intrigue event', () => {
  const s = makeRealm();
  const events = /** @type {any[]} */ ([]);
  const hostId = /** @type {string} */ (s.titles['d.17'].holder);
  const host = s.chars[hostId];
  host.stress = 60;

  const started = startActivity(s, hostId, 'feast', 23, { originRegion: 17, beside: { 17: [23], 23: [17] } }, events);
  assert.equal(started.ok, true);
  assert.equal(started.activity?.phase, 'travel');
  assert.equal(started.activity?.travelTotal, 3);

  for (let d = 0; d < 20; d++) {
    s.day += 1;
    dailyActivities(s, events);
  }
  assert.equal(started.activity?.phase, 'done');
  assert.ok(host.stress < 60, 'Feast relieved stress');
  assert.ok(events.some((e) => e.t === 'activityArrived'));
  assert.ok(events.some((e) => e.t === 'activityEvent'));
  assert.ok(events.some((e) => e.t === 'activityCompleted'));
});

test('5) Dungeon & Prisoners: Ransom, Release for Hook, Recruit, and Execute (Dread + Tyranny)', () => {
  const s = makeRealm();
  const events = /** @type {any[]} */ ([]);
  const captorId = /** @type {string} */ (s.titles['d.17'].holder);
  const others = Object.values(s.chars).filter((c) => !c.died && c.id !== captorId).slice(0, 4);
  assert.equal(others.length, 4);

  for (const ch of others) imprisonCharacter(s, captorId, ch.id, 17, events);
  assert.equal(listPrisoners(s, captorId).length, 4);

  // Ransom
  const r1 = ransomPrisoner(s, captorId, others[0].id, events);
  assert.equal(r1.ok, true);
  assert.ok(r1.gold > 0);

  // Release for Hook
  const r2 = releaseForHook(s, captorId, others[1].id, events);
  assert.equal(r2.ok, true);
  assert.ok(s.hooks.some((h) => h.by === captorId && h.on === others[1].id && h.strong));

  // Recruit as Knight
  const r3 = recruitPrisoner(s, captorId, others[2].id, events);
  assert.equal(r3.ok, true);
  assert.ok(ensureKnights(s, captorId).some((k) => k.id === `kn:rec:${others[2].id}`));

  // Execute -> Dread + Tyranny + Death
  const dread0 = s.chars[captorId].dread;
  const r4 = executePrisoner(s, captorId, others[3].id, events);
  assert.equal(r4.ok, true);
  assert.ok(s.chars[captorId].dread > dread0);
  assert.ok(tyrannyOf(s, captorId) > 0);
  assert.ok(s.chars[others[3].id].died);
});

test('6) Dynasty Renown, Permanent Legacies, Save/Load round-trip & 48px Android UI drawer contract', () => {
  const s = makeRealm();
  const events = /** @type {any[]} */ ([]);
  const houseId = Object.keys(s.houses ?? {})[0];
  assert.ok(houseId);

  monthlyDynastyRenown(s, events);
  assert.ok(ensureDynastyLegacy(s, houseId).renown > 0);
  addHouseRenown(s, houseId, 150, events);

  const u = unlockDynastyLegacy(s, houseId, 'warfare', events);
  assert.equal(u.ok, true);
  assert.equal(u.tier, 1);
  assert.ok(dynastyLegacyBonuses(s, houseId).maaDamageMult > 1);

  // Save & Load round-trip preserves all 6 CK3 systems
  chooseLifestyle(s, 'P:hero', 'martial', events);
  setCrownAuthority(s, 'P:hero', 4, events);
  recruitMaa(s, 'P:hero', 'archers', events);
  const packed = pack(s);
  const restored = unpack(packed);
  assert.ok(restored);
  assert.equal(restored.lifestyles?.['P:hero']?.focus, 'martial');
  assert.equal(restored.crownAuthority?.['P:hero'], 4);
  assert.equal(restored.maa?.['P:hero']?.[0]?.kind, 'archers');
  assert.equal(restored.dynastyLegacies?.[houseId]?.tracks.warfare, 1);

  // Android 48px touch target contract on collapsible drawer
  const uiSrc = readFileSync(new URL('../../../src/ui/ck3RealmDrawer.js', import.meta.url), 'utf8');
  assert.match(uiSrc, /min-height:\s*48px;\s*min-width:\s*48px/);
  assert.match(uiSrc, /collapsed/);
});

test('Connected RealmSim: MaA battle counters & upkeep, knight prisoner survival, lifestyle/legacy modifiers, CA/revocation, player goldPort & 3D pendingDuel', async () => {
  const { dailyArmiesAndSieges, monthlyArmies, raiseLevy } = await import('../../../src/systems/realmSim/armies.js');
  const { warStrength } = await import('../../../src/systems/realmSim/wars.js');
  const { revokeTitle } = await import('../../../src/systems/realmSim/contracts.js');
  const { odds, begin } = await import('../../../src/systems/realmSim/schemes.js');
  const { addStress } = await import('../../../src/systems/realmSim/stress.js');
  const { opinion } = await import('../../../src/systems/realmSim/opinions.js');
  const { monthlyDomainAndTech, ensureCultureTech } = await import('../../../src/systems/realmSim/domain.js');
  const { maxKnightsFor } = await import('../../../src/systems/realmSim/maaKnights.js');
  const { createPendingDuelController } = await import('../../../src/systems/politics/skirmishBridge.js');

  const s = makeRealm();
  const aId = /** @type {string} */ (s.titles['d.17'].holder);
  const bId = /** @type {string} */ (s.titles['d.23'].holder);
  const vId = /** @type {string} */ (s.titles['c.102,202'].holder);
  const snap = /** @type {any} */ ({ day: s.day, holders: {}, men: { 'c.100,200': 200, 'c.102,202': 100, 'c.140,210': 200 }, beside: { 17: [23], 23: [17] }, bound: [], busy: [], near: [], served: {}, named: {} });

  // 1) MaA increases warStrength, charges monthly upkeep, and captured knights survive dailyArmiesAndSieges cleanup
  const strBefore = warStrength(s, snap, 'd.17');
  recruitMaa(s, aId, 'pikemen', []);
  assert.ok(warStrength(s, snap, 'd.17') > strBefore, 'MaA regiments raise warStrength');
  const goldBeforeUpkeep = s.chars[aId].gold;
  monthlyArmies(s, snap, []);
  assert.ok(s.chars[aId].gold < goldBeforeUpkeep, 'monthlyArmies deducts MaA upkeep');

  s.prisoners = [{ charId: 'kn:captured:1', captorId: 'P:hero', since: s.day, region: 17, ransom: 90, name: 'Sir Captive', isKnight: true }];
  dailyArmiesAndSieges(s, snap, []);
  assert.equal(s.prisoners.length, 1, 'captured knight survives daily prisoner cleanup');

  // 2) Lifestyle & Dynasty Legacy modifiers change levies, scheme odds, stress gain, opinion, innovation speed & knight cap
  const baseLevy = raiseLevy(s, aId, 17, 200, [])?.men ?? 0;
  s.armies = [];
  const houseA = /** @type {string} */ (s.chars[aId].houseId);
  addHouseRenown(s, houseA, 400, []);
  const cap0 = maxKnightsFor(s, aId);
  unlockDynastyLegacy(s, houseA, 'warfare', []);
  unlockDynastyLegacy(s, houseA, 'warfare', []);
  assert.ok(maxKnightsFor(s, aId) > cap0, 'Warfare legacy raises knight cap');
  const boostedLevy = raiseLevy(s, aId, 17, 200, [])?.men ?? 0;
  assert.ok(boostedLevy > baseLevy, 'Warfare legacy raises levy size');

  const sch = begin(s, 'hook', aId, bId);
  assert.ok(sch);
  const odds0 = odds(s, sch);
  chooseLifestyle(s, aId, 'intrigue', []);
  assert.ok(odds(s, sch) > odds0, 'Intrigue lifestyle raises scheme odds');

  const op0 = opinion(s, vId, aId);
  chooseLifestyle(s, aId, 'diplomacy', []);
  assert.ok(opinion(s, vId, aId) > op0, 'Diplomacy lifestyle raises opinion');

  chooseLifestyle(s, aId, 'learning', []);
  const techBefore = { ...ensureCultureTech(s, 'breton').progress };
  monthlyDomainAndTech(s, []);
  assert.notDeepEqual(ensureCultureTech(s, 'breton').progress, techBefore, 'Learning lifestyle advances innovation progress');

  s.chars[bId].stress = 0;
  addStress(s, s.chars[bId], 20, []);
  const sPlain = s.chars[bId].stress;
  s.chars[bId].stress = 0;
  chooseLifestyle(s, bId, 'learning', []);
  addStress(s, s.chars[bId], 20, []);
  assert.ok((s.chars[bId].stress ?? 0) < (sPlain ?? 0), 'Learning lifestyle reduces stress gain');

  // 3) Crown Authority minTax & Title Revocation (canRevoke + titleProtection + tyranny)
  setCrownAuthority(s, aId, 1, []);
  assert.equal(revokeTitle(s, aId, 'c.102,202', []).ok, false, 'CA 1 blocks title revocation');
  setCrownAuthority(s, aId, 3, []);
  modifyVassalContract(s, aId, 'c.102,202', { tax: 0.05, titleProtection: true }, {}, []);
  assert.ok(s.titles['c.102,202'].contract.tax >= 0.2, 'CA 3 enforces minTax >= 0.20');
  assert.equal(revokeTitle(s, aId, 'c.102,202', []).ok, false, 'titleProtection blocks revocation');
  modifyVassalContract(s, aId, 'c.102,202', { titleProtection: false }, {}, []);
  const rev = revokeTitle(s, aId, 'c.102,202', []);
  assert.equal(rev.ok, true, 'revokeTitle succeeds once unprotected at CA >= 2');
  assert.equal(s.titles['c.102,202'].holder, aId);
  assert.ok(tyrannyOf(s, aId) > 0);

  // 4) Player Gold Port: refuses when too poor, charges for MaA & Activities, credits Ransom & Golden Obligations
  let playerGold = 50;
  const goldPort = { payGold: (n) => { if (playerGold < n) return false; playerGold -= n; return true; }, giveGold: (n) => { playerGold += n; } };
  assert.equal(recruitMaa(s, 'P:hero', 'pikemen', [], goldPort).ok, false, 'refuses MaA when player too poor');
  assert.equal(startActivity(s, 'P:hero', 'feast', 17, { goldPort }, []).ok, false, 'refuses Feast when player too poor');
  playerGold = 500;
  assert.equal(recruitMaa(s, 'P:hero', 'pikemen', [], goldPort).ok, true);
  assert.equal(playerGold, 360);
  assert.equal(startActivity(s, 'P:hero', 'feast', 17, { goldPort }, []).ok, true);
  assert.equal(playerGold, 240);
  const ran = ransomPrisoner(s, 'P:hero', 'kn:captured:1', [], goldPort);
  assert.equal(ran.ok, true);
  assert.ok(playerGold > 240, 'ransom credits player goldPort');

  // 5) pendingDuel spawns 3D opponent and resolves back via applyFirstPersonDuelResult
  const k = ensureKnights(s, bId)[0];
  challengeKnightDuel(s, 'P:hero', bId, k.id, { region: 17, headless: false }, []);
  assert.ok(s.pendingDuel);
  const duelCtrl = createPendingDuelController();
  const fakeFoe = { dead: false, entity: { name: '', health: 100 }, ai: { feet: [0, 0, 0] } };
  duelCtrl.start(s, { stand: () => Promise.resolve(fakeFoe), remove: () => {}, dead: () => false, feet: () => [0, 0, 0], level: () => 5, say: () => {} });
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(fakeFoe.entity.name, k.name);
  fakeFoe.dead = true;
  const duelRes = duelCtrl.tick();
  assert.equal(duelRes?.victory, true);
  assert.equal(s.pendingDuel, undefined);
});

test('CK3 Part 3: 30+ data-driven dilemmas with delayed follow-ups, mod data merge, and 25-year AI adoption simulation', async () => {
  const { DILEMMA_CATALOG, dailyDilemmaFollowUps, resolveDilemma, triggerDilemma } = await import('../../../src/systems/realmSim/dilemmas.js');
  const { rebuildGrandStrategyData } = await import('../../../src/systems/politics/grandStrategyData.js');
  const { createScheduler } = await import('../../../src/systems/realmSim/scheduler.js');

  // 1) 30+ dilemmas loaded (3 legacy + 30 new = 33) and delayed follow-up executes
  assert.ok(DILEMMA_CATALOG.length >= 33, `expected >= 33 dilemmas, got ${DILEMMA_CATALOG.length}`);
  const s0 = makeRealm();
  const d = triggerDilemma(s0, 'daedric_clavicus_bargain', 17, [], 'P:0', null);
  assert.ok(d);
  const res = resolveDilemma(s0, d.id, 'accept_pact', [], 'P:0');
  assert.equal(res.ok, true);
  const fuOut = /** @type {any[]} */ ([]);
  s0.day += 50;
  dailyDilemmaFollowUps(s0, fuOut);
  assert.ok(fuOut.some((e) => e.t === 'dilemmaFollowUp'), 'delayed dilemma follow-up fired');

  // 2) rebuildGrandStrategyData merges mod lifestyles, maaRegiments, activities, legacies, outlaw
  const merged = rebuildGrandStrategyData([{
    id: 'test-mod',
    name: 'Test Mod',
    enabled: true,
    data: {
      lifestyles: [{ id: 'custom_track', name: 'Arcane', perks: [] }],
      maaRegiments: [{ id: 'battle_mages', name: 'Battle Mages', size: 40, damage: 55, toughness: 18, siege: 5, hireCost: 260, upkeep: 22, counters: ['pikemen'] }],
      activities: [{ id: 'ball', name: 'Masquerade Ball', cost: 100, durationDays: 8, stressRelief: 20, opinionBoost: 12, prestigeGain: 40, renownGain: 8, events: [] }],
      legacies: [{ id: 'arcane', name: 'Arcane', tiers: [] }],
      outlaw: { pardonBaseGold: 555, upgrades: [{ id: 'dark_shrine', name: 'Dark Shrine', cost: 200, maxLevel: 1, effect: '+10 Stealth', mods: { stealth: 10 } }] },
    },
  }]);
  assert.ok(merged.data.lifestyles.some((x) => x.id === 'custom_track'));
  assert.ok(merged.data.maaRegiments.some((x) => x.id === 'battle_mages'));
  assert.ok(merged.data.activities.some((x) => x.id === 'ball'));
  assert.ok(merged.data.legacies.some((x) => x.id === 'arcane'));
  assert.equal(merged.data.outlaw.pardonBaseGold, 555);
  assert.ok(merged.data.outlaw.upgrades.some((x) => x.id === 'dark_shrine'));
  rebuildGrandStrategyData([]); // restore base

  // 3) 25-year AI simulation (9,125 days) measuring AI adoption of all 6 CK3 systems
  const s = create({
    seed: 2525,
    day: 1,
    lands: [
      { r: 17, seat: '100,200', people: 0, at: [100, 200], towns: [{ k: '100,200', p: 111 }, { k: '102,202', p: 112 }] },
      { r: 23, seat: '140,210', people: 0, at: [140, 210], towns: [{ k: '140,210', p: 221 }, { k: '142,212', p: 222 }] },
      { r: 20, seat: '160,230', people: 0, at: [160, 230], towns: [{ k: '160,230', p: 331 }, { k: '162,232', p: 332 }] },
      { r: 19, seat: '115,215', people: 0, at: [115, 215], towns: [{ k: '115,215', p: 441 }, { k: '117,217', p: 442 }] },
    ],
  });
  const beside = { 17: [19, 23], 19: [17, 20, 23], 20: [19, 23], 23: [17, 19, 20] };
  const sched = createScheduler({
    state: () => s,
    snapshot: (day) => ({ day, holders: {}, men: { 'c.100,200': 250, 'c.140,210': 250, 'c.160,230': 250, 'c.115,215': 200 }, beside, bound: [], busy: [], near: [], served: {}, named: {} }),
  });
  const counts = { lifestyles: 0, perks: 0, maa: 0, activities: 0, crownAuthority: 0, legacies: 0 };
  for (let y = 0; y < 25; y++) {
    sched.come(s.day + 365);
    const evs = sched.run(Infinity);
    for (const e of evs) {
      if (e.t === 'lifestyleChosen') counts.lifestyles++;
      else if (e.t === 'perkUnlocked') counts.perks++;
      else if (e.t === 'maaRecruited') counts.maa++;
      else if (e.t === 'activityStarted') counts.activities++;
      else if (e.t === 'crownAuthorityChanged') counts.crownAuthority++;
      else if (e.t === 'legacyUnlocked') counts.legacies++;
    }
  }
  console.log('[25-year AI CK3 report]', JSON.stringify(counts));
  assert.ok(counts.lifestyles >= 4, 'AI rulers chose lifestyles');
  assert.ok(counts.perks >= 4, 'AI rulers unlocked perks');
  assert.ok(counts.maa >= 2, 'AI rulers hired MaA regiments');
  assert.ok(counts.activities >= 2, 'AI rulers hosted activities');
  assert.ok(counts.crownAuthority >= 1, 'AI rulers changed Crown Authority');
  assert.ok(counts.legacies >= 1, 'AI rulers unlocked Dynasty Legacies');
});
