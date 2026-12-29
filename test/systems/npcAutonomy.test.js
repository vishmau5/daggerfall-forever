import test from 'node:test';
import assert from 'node:assert/strict';

import { FEATURES, checkFeature } from '../../src/systems/features.js';
import { whereIs } from '../../src/ui/settings/settingsMap.js';
import { setPref, getPref } from '../../src/systems/uiPrefs.js';
import { modSaveRecords, restoreModSaveRecords } from '../../src/systems/modSaveData.js';

import {
  NPC_AUTONOMY_VENDOR,
  NPC_AUTONOMY_TUNING,
  isNpcAutonomyOn,
} from '../../src/systems/npcAutonomy/npcAutonomyConfig.js';
import { evaluateNpcNeeds, selectNpcGoal, tickTownNeedsDay } from '../../src/systems/npcAutonomy/npcNeeds.js';
import {
  ageOfNpc,
  familySummaryOf,
  resolveResidentSuccession,
  tickTownFamiliesDay,
} from '../../src/systems/npcAutonomy/npcFamilies.js';
import {
  evaluateTownSupply,
  tickSupplyCaravansDay,
  SUPPLY_PRICE_MIN,
  SUPPLY_PRICE_MAX,
} from '../../src/systems/npcAutonomy/npcSupplyChain.js';
import {
  maxFamiliesForHome,
  evaluateEstateResidentPos,
} from '../../src/systems/npcAutonomy/homesteadFolk.js';
import {
  getAutonomyState,
  resetAutonomyState,
  tickAutonomyDay,
  getResidentAutonomyPlan,
  getTownSupplyPriceFactor,
  noteResidentDeathForAutonomy,
  recruitEstateFamily,
  cycleEstateMemberJob,
  collectEstateCraftGold,
  tickEstateAutonomy,
  getActiveCaravans,
  getEstateState,
} from '../../src/systems/npcAutonomy/npcAutonomyStore.js';

test('Settings Contract: feat:dff-npc-autonomy is registered, valid, and live-toggleable', () => {
  const entry = FEATURES.find((f) => f.id === 'dff-npc-autonomy');
  assert.ok(entry, 'feat:dff-npc-autonomy exists in FEATURES');
  assert.deepEqual(checkFeature(entry), []);

  const loc = whereIs('feat:dff-npc-autonomy');
  assert.ok(loc, 'feat:dff-npc-autonomy is placed in settingsMap');
  assert.equal(loc.tab.id, 'town');
  assert.equal(loc.section.id, 'rule');

  const prev = getPref('npcAutonomy');
  NPC_AUTONOMY_TUNING.override = null;
  try {
    setPref('npcAutonomy', true);
    assert.equal(isNpcAutonomyOn(), true);
    assert.equal(isNpcAutonomyOn({ online: true }), false);

    setPref('npcAutonomy', false);
    assert.equal(isNpcAutonomyOn(), false);
    assert.equal(getResidentAutonomyPlan('10,20', { id: 'L1.0', name: 'Alden', seed: 42 }, 10), null);
    assert.equal(getTownSupplyPriceFactor('10,20'), 1);
  } finally {
    setPref('npcAutonomy', prev);
  }
});

test('Pillar 1: Reactive Needs & Utility AI pick shelter, forage, seek_work, upgrade, and migration', () => {
  const soul = { id: 'L1.1', seed: 1001, name: 'Bram Ashford', job: 'labourer', temper: 1, social: 0.5, pious: 0.4, drink: 0.2 };

  // Siege / war -> shelter indoors
  const warGoal = selectNpcGoal(soul, null, 20, { underSiege: true, crisisType: 'WAR', foodRatio: 0.6 });
  assert.equal(warGoal.shelterIndoors, true);
  assert.ok(warGoal.goal === 'shelter' || warGoal.goal === 'migrate');

  // Famine + empty food store -> forage_food
  const famineGoal = selectNpcGoal(soul, null, 20, { crisisType: 'FAMINE', foodRatio: 0.05 });
  assert.equal(famineGoal.goal, 'forage_food');
  assert.equal(famineGoal.planOverride, 'forage_food');

  // Beggar (workless) in peace with adequate food -> seek_work
  const beggar = { ...soul, id: 'L1.2', job: 'beggar' };
  const beggarNeeds = evaluateNpcNeeds(beggar, null, 20, { foodRatio: 0.8 });
  assert.equal(beggarNeeds.workless, true);
  const beggarGoal = selectNpcGoal(beggar, null, 20, { foodRatio: 0.8 });
  assert.equal(beggarGoal.goal, 'seek_work');

  // Daily needs tick produces autonomous trade adoption and/or migration over a few days
  const ts = {};
  const souls = Array.from({ length: 12 }, (_, i) => ({
    id: `L1.${i}`,
    seed: 5000 + i * 73,
    name: `Folk${i} Briar`,
    job: i % 2 === 0 ? 'beggar' : 'labourer',
  }));
  let switchedTotal = 0;
  for (let d = 1; d <= 40; d++) {
    const r = tickTownNeedsDay(ts, {
      townKey: '10,10',
      townName: 'Daggerfall',
      day: d,
      souls,
      env: { foodRatio: 0.75, crisisType: 'PEACE', taxRate: 15 },
    });
    switchedTotal += r.switched;
  }
  assert.ok(switchedTotal > 0, 'workless residents autonomously adopt trades');

  // Severe crisis triggers migration to safer neighbor
  const migState = {};
  let migratedCount = 0;
  for (let d = 1; d <= 60; d++) {
    const r = tickTownNeedsDay(migState, {
      townKey: '10,10',
      townName: 'Bleakwatch',
      day: d,
      souls,
      env: { foodRatio: 0.05, crisisType: 'WAR', underSiege: true, taxRate: 50 },
      neighbors: [{ key: '12,12', name: 'Safeport', safety: 90, foodRatio: 0.9 }],
      onMigrate: () => { migratedCount++; },
    });
    if (r.migrated > 0) break;
  }
  assert.ok(migratedCount > 0, 'desperate residents migrate to safer prosperous neighbor');
});

test('Pillar 2: Autonomous NPC marriages, births, aging to adulthood, and trade succession', () => {
  const ts = {};
  const youngSouls = Array.from({ length: 10 }, (_, i) => ({
    id: `L2.${i}`,
    seed: 900 + i * 19,
    name: `Citizen${i} Stone`,
    job: i === 0 ? 'smith' : 'farmer',
    home: 100 + i,
  }));

  // Verify age advances with years
  const a0 = ageOfNpc(youngSouls[0].seed, 0, 0);
  const a10 = ageOfNpc(youngSouls[0].seed, 3600, 0);
  assert.equal(a10, a0 + 10);

  let married = 0;
  let born = 0;
  let grown = 0;
  for (let d = 0; d <= 6500; d += 5) {
    const r = tickTownFamiliesDay(ts, {
      townKey: '20,20',
      townName: 'Wayrest',
      day: d,
      baseDay: 0,
      souls: youngSouls,
      prosperous: true,
    });
    married += r.married;
    born += r.born;
    grown += r.grown;
    if (married > 0 && born > 0 && grown > 0) break;
  }
  assert.ok(married > 0, 'NPCs autonomously marry');
  assert.ok(born > 0, 'married couples autonomously have children');
  assert.ok(grown > 0, 'children age to 16 and join workforce');

  // Verify spouse shares home override and succession inherits trade
  const m0 = ts.marriages[0];
  const famB = familySummaryOf(ts, m0.b, 123, 500, 0);
  assert.equal(famB.married, true);
  assert.equal(famB.spouseId, m0.a);
  assert.equal(famB.homeOverride, m0.home);

  const heir = resolveResidentSuccession(ts, {
    residentId: m0.a,
    residentName: m0.aName,
    job: 'smith',
    townName: 'Wayrest',
    day: 6600,
    cause: 'slain',
  });
  assert.ok(heir, 'living spouse or adult child inherits trade on death');
  assert.equal(heir.job, 'smith');
});

test('Pillar 3: Supply/demand pricing, Buy Orders, and autonomous inter-town Supply Caravans', () => {
  const scarce = evaluateTownSupply({ wood: 5, fruit: 5, ore: 5 }, { wood: 150, fruit: 150, ore: 150 }, { crisisType: 'FAMINE' });
  assert.equal(scarce.buyOrders.length, 3);
  assert.ok(scarce.priceFactor > 1.0 && scarce.priceFactor <= SUPPLY_PRICE_MAX);

  const surplus = evaluateTownSupply({ wood: 140, fruit: 140, ore: 140 }, { wood: 150, fruit: 150, ore: 150 });
  assert.equal(surplus.surpluses.length, 3);
  assert.ok(surplus.priceFactor < 1.0 && surplus.priceFactor >= SUPPLY_PRICE_MIN);

  const store = { caravans: [], caravanHistory: [], nextCaravanId: 0 };
  const towns = [
    { key: '1,1', name: 'Timberfall', region: 17, stock: { wood: 145, fruit: 120, ore: 120 }, caps: { wood: 150, fruit: 150, ore: 150 }, riskTier: 1, distanceTo: () => 10 },
    { key: '2,2', name: 'Dryreach', region: 17, stock: { wood: 10, fruit: 10, ore: 10 }, caps: { wood: 150, fruit: 150, ore: 150 }, riskTier: 1, distanceTo: () => 10 },
  ];

  const d1 = tickSupplyCaravansDay(store, { day: 10, towns });
  assert.ok(d1.dispatched >= 1, 'surplus town dispatches caravan to buy-order town');
  assert.equal(store.caravans.length, d1.dispatched);

  const arriveDay = store.caravans[0].arriveDay;
  let deliveredGoods = 0;
  const d2 = tickSupplyCaravansDay(store, {
    day: arriveDay,
    towns,
    onDeliver: (c) => { deliveredGoods += c.qty; },
  });
  assert.equal(d2.delivered + d2.intercepted, 1, 'caravan resolves on arrival day');
  if (d2.delivered === 1) assert.ok(deliveredGoods >= 6);
});

test('Pillar 4: Homestead & Castle resident families, production, craft gold, and 24h schedule', () => {
  resetAutonomyState();
  NPC_AUTONOMY_TUNING.override = true;
  try {
    const bareHome = { id: 7, small: false, hall: false, pile: { timber: 0, stone: 0, iron: 0 } };
    assert.equal(maxFamiliesForHome(bareHome), 0);

    const builtHome = { id: 7, small: true, hall: true, west: 'bedroom', garden: true, pile: { timber: 0, stone: 0, iron: 0 } };
    assert.equal(maxFamiliesForHome(builtHome), 3);

    const castle = { id: 8, kind: 'castle', parts: ['keep', 'barracks', 'walls'], pile: { timber: 0, stone: 0, iron: 0 } };
    assert.equal(maxFamiliesForHome(castle), 5);

    const rec = recruitEstateFamily(builtHome, 100);
    assert.equal(rec.ok, true);
    assert.ok(rec.family?.members?.length >= 2);

    const firstAdult = rec.family.members[0];
    const oldJob = firstAdult.job;
    const newJob = cycleEstateMemberJob(builtHome.id, firstAdult.id);
    assert.notEqual(newJob, oldJob);

    // Tick 5 days -> produces materials & craft gold
    const prod = tickEstateAutonomy(builtHome, 105, 200);
    assert.ok(prod && prod.days === 5);
    assert.ok(prod.timber + prod.stone + prod.iron + prod.gold > 0);
    assert.ok(getEstateState(builtHome.id).craftGold > 0);

    const collected = collectEstateCraftGold(builtHome.id);
    assert.ok(collected > 0);
    assert.equal(getEstateState(builtHome.id).craftGold, 0);

    // 24h resident movement schedule (sleep at 02:00, work at 10:00, hearth at 20:00)
    const scratch = [0, 0, 0];
    const night = evaluateEstateResidentPos({ ...firstAdult, job: 'woodcutter' }, 0, 2 * 60, false, scratch);
    assert.equal(night.activity, 'sleep');
    assert.equal(night.indoors, true);

    const work = evaluateEstateResidentPos({ ...firstAdult, job: 'woodcutter' }, 0, 10 * 60, false, scratch);
    assert.equal(work.activity, 'work');
    assert.equal(work.indoors, false);

    const evening = evaluateEstateResidentPos({ ...firstAdult, job: 'woodcutter' }, 0, 20 * 60, false, scratch);
    assert.equal(evening.activity, 'hearth');

    const guardNight = evaluateEstateResidentPos({ ...firstAdult, job: 'guard' }, 1, 2 * 60, true, scratch);
    assert.equal(guardNight.activity, 'patrol');
  } finally {
    NPC_AUTONOMY_TUNING.override = null;
  }
});

test('Save/Load & QuickLoad reset preserve and isolate autonomy delta state cleanly', () => {
  resetAutonomyState();
  NPC_AUTONOMY_TUNING.override = true;
  try {
    const towns = [
      { key: '30,40', name: 'Aldport', region: 17, souls: [{ id: 'L9.0', seed: 101, name: 'Alden Vance', job: 'smith' }, { id: 'L9.1', seed: 202, name: 'Celia Vance', job: 'farmer' }], stock: { wood: 140, fruit: 140, ore: 140 }, caps: { wood: 150, fruit: 150, ore: 150 }, distanceTo: () => 8 },
      { key: '31,41', name: 'Dusthaven', region: 17, souls: [{ id: 'L10.0', seed: 303, name: 'Doran Reed', job: 'beggar' }], stock: { wood: 5, fruit: 5, ore: 5 }, caps: { wood: 150, fruit: 150, ore: 150 }, distanceTo: () => 8 },
    ];
    tickAutonomyDay({ day: 50, towns });
    assert.ok(getActiveCaravans().length >= 1);
    noteResidentDeathForAutonomy('30,40', { residentId: 'L9.0', residentName: 'Alden Vance', job: 'smith', townName: 'Aldport', day: 50 });

    const saved = modSaveRecords();
    assert.ok(saved[NPC_AUTONOMY_VENDOR], 'modSaveRecords captures dff-npc-autonomy');

    // QuickLoad empty save -> resets completely
    restoreModSaveRecords({});
    assert.equal(getAutonomyState().lastDay, -1);
    assert.equal(getActiveCaravans().length, 0);

    // Restore saved -> brings back caravans & town delta
    restoreModSaveRecords(saved);
    assert.equal(getAutonomyState().lastDay, 50);
    assert.ok(getActiveCaravans().length >= 1);
    assert.ok(getAutonomyState().towns['30,40']?.elderDead?.['L9.0']);
  } finally {
    NPC_AUTONOMY_TUNING.override = null;
    resetAutonomyState();
  }
});
