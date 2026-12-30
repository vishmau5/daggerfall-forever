// AUTONOMOUS NPC FARMING:
// Verifies the full 6-step NPC farmer cycle (buy seed -> collect water -> plant -> water & grow -> harvest -> sell crop),
// live LivingTown dayPlan street visits (shop -> well/dock -> fields -> market), homestead/castle farmer loops,
// save/load persistence, and Town Politics / Town Hall food & gold integration.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FARM_CROPS,
  createFarmerState,
  tickFarmerDay,
  cleanTownFarms,
} from '../../src/systems/npcAutonomy/npcFarming.js';
import {
  resetAutonomyState,
  tickAutonomyDay,
  getResidentAutonomyPlan,
  getTownFarmSummary,
  getAutonomyState,
  cleanAutonomyState,
} from '../../src/systems/npcAutonomy/npcAutonomyStore.js';
import {
  createSettlerFamily,
  tickHomesteadFamilies,
  evaluateEstateResidentPos,
} from '../../src/systems/npcAutonomy/homesteadFolk.js';
import { dayPlan } from '../../src/systems/livingWorld/dayPlan.js';

function mockPlaces() {
  const spot = (key, kind, cx, cy) => ({ key, kind, cell: [cx, cy], x: cx * 2 + 1, z: cy * 2 + 1, yaw: 0 });
  const home = spot('d0', 'door', 5, 5);
  const shop = spot('s0', 'door', 10, 8);
  const tav = spot('t0', 'door', 12, 12);
  const doors = new Map([[0, home], [1, shop], [2, tav]]);
  const types = new Map([[0, 12], [1, 1], [2, 15]]); // House2, GeneralStore, Tavern
  return {
    doors,
    types,
    factions: new Map(),
    square: spot('sq0', 'square', 15, 15),
    squares: [spot('sq0', 'square', 15, 15)],
    corners: [spot('co0', 'corner', 25, 25)],
    social: [spot('so0', 'social', 12, 12)],
    market: [spot('mk0', 'market', 20, 10)],
    dock: [spot('dk0', 'dock', 3, 25)],
    exits: [spot('ex0', 'exit', 1, 15), spot('ex1', 'exit', 30, 15)],
    net: new Int32Array(1),
    netId: 1,
  };
}

test('NPC FARMING: full lifecycle buys seeds, collects water, plants, waters, harvests, and sells crops', () => {
  const f = createFarmerState(12345, 99);
  f.crop = 'carrots'; // 2 days to ripen
  const startCrop = f.crop;

  // Day 100: buys seeds, collects water, plants plots, waters plots
  const d1 = tickFarmerDay(f, { seed: 12345, day: 100, able: 1.1, priceFactor: 1.0, orchardLevel: 0 });
  assert.ok(d1.boughtSeeds > 0, 'farmer should buy seeds');
  assert.ok(d1.spentGold > 0, 'farmer should pay gold for seeds');
  assert.ok(d1.collectedWater > 0, 'farmer should collect water');
  assert.ok(d1.plantedPlots > 0, 'farmer should plant seeds');
  assert.ok(d1.wateredPlots > 0, 'farmer should water planted plots');
  assert.equal(d1.harvestedCrops, 0, 'carrots need 2 days before harvest');

  // Days 101..103: continues watering until ripe, harvests crops, sells crops at market, rotates crop
  let totalHarvested = 0;
  let totalSold = 0;
  let totalGold = 0;
  let totalFood = 0;
  for (let day = 101; day <= 104; day++) {
    const r = tickFarmerDay(f, { seed: 12345, day, able: 1.1, priceFactor: 1.0, orchardLevel: 1 });
    totalHarvested += r.harvestedCrops;
    totalSold += r.soldCrops;
    totalGold += r.earnedGold;
    totalFood += r.townFoodDelta;
  }
  assert.ok(totalHarvested > 0, 'farmer should harvest ripe crops');
  assert.equal(totalSold, totalHarvested, 'harvested crops should be sold at market');
  assert.ok(totalGold > 0, 'selling crops should earn gold');
  assert.ok(totalFood > 0, 'selling crops should contribute food to the town');
  assert.notEqual(f.crop, startCrop, 'crop should rotate after harvest & sale');
  assert.ok(f.boughtSeeds > 0 && f.collectedWater > 0 && f.plantedTotal > 0 && f.soldTotal > 0);
});

test('NPC FARMING: LivingTown dayPlan routes farmers through shop (seeds), water source, fields (plant/tend), and market (sell)', () => {
  const places = mockPlaces();
  const res = {
    id: 'f1',
    town: 7,
    roll: 'h',
    slot: 3,
    job: 'farmer',
    home: 0,
    work: null,
    temper: 1,
    social: 0.5,
    pious: 0.2,
    drink: 0.2,
  };
  const plan = dayPlan(res, places, 100, {
    mpm: 40,
    autonomy: {
      goal: 'work',
      farm: { crop: 'cabbage', stage: 'plant', seeds: 2, water: 2, planted: 1, crops: 0 },
    },
  });
  const kinds = new Set(plan.map((e) => e.kind));
  assert.ok(kinds.has('shop'), 'farmer should visit a shop to buy seeds');
  assert.ok(kinds.has('dock') || kinds.has('social'), 'farmer should visit water source (dock/well)');
  assert.ok(kinds.has('fields'), 'farmer should work the fields to plant/water/harvest');
  assert.ok(kinds.has('market'), 'farmer should visit the market to sell crops');
});

test('NPC FARMING: Homestead & Castle farmers walk the 5-step farming loop and earn crop sale gold', () => {
  const fam = createSettlerFamily(1, 0, 100);
  fam.members[0].job = 'farmer';
  const seenSteps = new Set();
  for (let min = 360; min < 1080; min += 15) {
    const out = evaluateEstateResidentPos(fam.members[0], 0, min, false);
    seenSteps.add(out.activity);
  }
  for (const step of ['buy_seed', 'collect_water', 'plant', 'harvest', 'sell_crop']) {
    assert.ok(seenSteps.has(step), `expected homestead farmer to perform ${step}, saw ${[...seenSteps].join(',')}`);
  }

  const estate = { families: [fam], lastDay: 100, craftGold: 0 };
  const home = { kind: 'homestead', small: true, garden: true, pile: { timber: 0, stone: 0, iron: 0 } };
  const res = tickHomesteadFamilies(estate, home, 106, 200);
  assert.ok(res.gold > 0 && estate.craftGold > 0);
  assert.ok(fam.members[0].farm && fam.members[0].farm.soldTotal > 0, 'homestead farmer should sell harvested crops');
});

test('NPC FARMING: Autonomy store integration, town food & tithe callbacks, and save sanitization', () => {
  resetAutonomyState();
  const sales = [];
  const souls = [
    { id: 'r1', seed: 101, name: 'Alden', job: 'farmer', temper: 1, social: 0.5, pious: 0.2, drink: 0.2 },
    { id: 'r2', seed: 202, name: 'Bram', job: 'farmer', temper: 0, social: 0.4, pious: 0.1, drink: 0.3 },
  ];
  for (let day = 500; day <= 506; day++) {
    tickAutonomyDay({
      day,
      online: false,
      towns: [{
        key: '100,100',
        name: 'Aford',
        region: 17,
        souls,
        workerMap: {},
        stock: { wood: 50, fruit: 50, ore: 50 },
        caps: { wood: 150, fruit: 150, ore: 150 },
        orchardLevel: 2,
      }],
      onFarmSale: (tk, sale) => sales.push({ tk, ...sale }),
    });
  }
  assert.ok(sales.length > 0, 'town farmers should trigger onFarmSale callbacks');
  assert.ok(sales.some((s) => s.food > 0 && s.titheGold > 0 && s.soldCrops > 0));

  const sum = getTownFarmSummary('100,100');
  assert.ok(sum && sum.farmers === 2 && sum.soldTotal > 0 && sum.earnedGold > 0);

  const plan = getResidentAutonomyPlan('100,100', souls[0], 506, {});
  assert.ok(plan?.farm && FARM_CROPS[plan.farm.crop] && plan.farm.soldTotal > 0);

  // Save sanitization round-trip
  const cleaned = cleanAutonomyState(JSON.parse(JSON.stringify(getAutonomyState())));
  assert.deepEqual(cleaned.towns['100,100'].farms, getAutonomyState().towns['100,100'].farms);
  assert.deepEqual(cleanTownFarms({ __proto__: {}, bad: null, ok: { crop: 'invalid', seeds: 999, water: -5 } }).ok.crop, 'cabbage');
});
