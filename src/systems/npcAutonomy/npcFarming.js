// @ts-check
// ═══════════════════════════════════════════════════════════════════════════════
// NPC AUTONOMOUS FARMING LIFECYCLE
//
// Gives town farmers and homestead/castle farmers a complete, persistent farming
// cycle reusing Daggerfall Forever's canonical crops (placeGear.js `CROPS`):
//   1. Buy seeds at a town shop / trader (`buy_seed`)
//   2. Collect water at the town well / square / harbour (`collect_water`)
//   3. Plant seeds in the fields / garden plots (`plant`)
//   4. Water and tend growing crops (`water_crop`)
//   5. Harvest ripe crops (`harvest`, with canonical `seedBack` seed recovery)
//   6. Sell harvested crops at the market (`sell_crop`, feeding town food & coin)
//
// Pure logic — zero DOM or WebGL imports.
// ═══════════════════════════════════════════════════════════════════════════════

import { mix } from '../cityEvents/cityEventLaw.js';
import * as W from '../politics/workerLaw.js';

export const FARM_CROP_IDS = Object.freeze(['cabbage', 'carrots', 'potatoes', 'corn']);
/** @typedef {typeof FARM_CROP_IDS[number]} FarmCropId */

/** Canonical crop specs mirroring `src/systems/gear/placeGear.js` `CROPS`. */
export const FARM_CROPS = Object.freeze({
  cabbage: Object.freeze({ days: 3, yieldMin: 2, yieldMax: 4, seedBack: 0.5, seedPrice: 3, cropPrice: 4 }),
  carrots: Object.freeze({ days: 2, yieldMin: 3, yieldMax: 5, seedBack: 0.5, seedPrice: 3, cropPrice: 4 }),
  potatoes: Object.freeze({ days: 4, yieldMin: 3, yieldMax: 6, seedBack: 0.6, seedPrice: 3, cropPrice: 4 }),
  corn: Object.freeze({ days: 5, yieldMin: 2, yieldMax: 4, seedBack: 0.5, seedPrice: 3, cropPrice: 4 }),
});

export const MAX_FARMERS_PER_TOWN = 24;
export const MAX_SEEDS = 12;
export const MAX_WATER = 6;
export const MAX_PLOTS = 3;
export const MAX_CROPS_HELD = 36;
export const WATER_DRAW_AMOUNT = 3;
export const SEED_BUY_BATCH = 3;

export const FARM_STAGES = Object.freeze([
  'buy_seed',
  'collect_water',
  'plant',
  'water_crop',
  'harvest',
  'sell_crop',
]);
/** @typedef {typeof FARM_STAGES[number]} FarmStage */

/**
 * @typedef {{
 *   crop: FarmCropId,
 *   stage: FarmStage,
 *   seeds: number,
 *   water: number,
 *   planted: number,
 *   progress: number,
 *   wateredToday: boolean,
 *   crops: number,
 *   gold: number,
 *   boughtSeeds: number,
 *   collectedWater: number,
 *   plantedTotal: number,
 *   harvestedTotal: number,
 *   soldTotal: number,
 *   earnedGold: number,
 *   lastDay: number,
 * }} FarmerState
 */

const clamp = (/** @type {number} */ n, /** @type {number} */ lo, /** @type {number} */ hi) => Math.max(lo, Math.min(hi, n));

/** Deterministic starting crop for a resident seed. @returns {FarmCropId} */
export function defaultCropFor(/** @type {number} */ seed) {
  return FARM_CROP_IDS[(mix(seed >>> 0, 0x66726d) >>> 0) % FARM_CROP_IDS.length];
}

/** Next crop in seasonal rotation. @returns {FarmCropId} */
export function nextCropInRotation(/** @type {FarmCropId} */ crop) {
  const idx = FARM_CROP_IDS.indexOf(crop);
  return FARM_CROP_IDS[(idx + 1) % FARM_CROP_IDS.length];
}

/** Create a fresh farmer state ready to buy seeds, collect water, plant, and sell. @returns {FarmerState} */
export function createFarmerState(/** @type {number} */ seed, day = -1) {
  return {
    crop: defaultCropFor(seed),
    stage: 'buy_seed',
    seeds: 0,
    water: 0,
    planted: 0,
    progress: 0,
    wateredToday: false,
    crops: 0,
    gold: 18,
    boughtSeeds: 0,
    collectedWater: 0,
    plantedTotal: 0,
    harvestedTotal: 0,
    soldTotal: 0,
    earnedGold: 0,
    lastDay: day,
  };
}

/** Sanitize a saved town's `farms` dictionary cleanly. */
export function cleanTownFarms(/** @type {any} */ raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  /** @type {Record<string, FarmerState>} */
  const out = {};
  const keys = Object.keys(raw).slice(0, MAX_FARMERS_PER_TOWN);
  for (const id of keys) {
    if (!/^[\w.~:-]{1,40}$/.test(id) || id === '__proto__') continue;
    const f = raw[id];
    if (!f || typeof f !== 'object' || Array.isArray(f)) continue;
    const crop = FARM_CROP_IDS.includes(f.crop) ? f.crop : 'cabbage';
    const stage = FARM_STAGES.includes(f.stage) ? f.stage : 'buy_seed';
    out[id] = {
      crop,
      stage,
      seeds: clamp(Math.floor(Number(f.seeds) || 0), 0, MAX_SEEDS),
      water: clamp(Math.floor(Number(f.water) || 0), 0, MAX_WATER),
      planted: clamp(Math.floor(Number(f.planted) || 0), 0, MAX_PLOTS),
      progress: clamp(Math.round((Number(f.progress) || 0) * 100) / 100, 0, 10),
      wateredToday: !!f.wateredToday,
      crops: clamp(Math.floor(Number(f.crops) || 0), 0, MAX_CROPS_HELD),
      gold: clamp(Math.floor(Number(f.gold) || 0), 0, 10000),
      boughtSeeds: Math.max(0, Math.floor(Number(f.boughtSeeds) || 0)),
      collectedWater: Math.max(0, Math.floor(Number(f.collectedWater) || 0)),
      plantedTotal: Math.max(0, Math.floor(Number(f.plantedTotal) || 0)),
      harvestedTotal: Math.max(0, Math.floor(Number(f.harvestedTotal) || 0)),
      soldTotal: Math.max(0, Math.floor(Number(f.soldTotal) || 0)),
      earnedGold: Math.max(0, Math.floor(Number(f.earnedGold) || 0)),
      lastDay: Number.isInteger(f.lastDay) ? f.lastDay : -1,
    };
  }
  return out;
}

/**
 * Derive the farmer's primary next action / stage for display and live street scheduling.
 * @param {FarmerState} f
 * @returns {FarmStage}
 */
export function currentFarmStage(f) {
  const spec = FARM_CROPS[f.crop] ?? FARM_CROPS.cabbage;
  if (f.crops > 0) return 'sell_crop';
  if (f.planted > 0 && f.progress >= spec.days) return 'harvest';
  if (f.planted === 0 && f.seeds < 1) return 'buy_seed';
  if (f.water < 1) return 'collect_water';
  if (f.planted < MAX_PLOTS && f.seeds >= 1) return 'plant';
  return 'water_crop';
}

/**
 * Execute one full in-game day of autonomous farming for a single NPC farmer:
 *   - Buys seeds from town shops when low on seeds
 *   - Collects water from the well / harbour when low on water
 *   - Plants available seeds into open plots
 *   - Waters planted plots and advances crop growth
 *   - Harvests ripe plots (with canonical seed recovery)
 *   - Sells harvested crops at the town market (earning gold & contributing food)
 *
 * @param {FarmerState} state
 * @param {{
 *   seed: number,
 *   day: number,
 *   able?: number,
 *   priceFactor?: number,
 *   orchardLevel?: number,
 *   winter?: boolean,
 *   underSiege?: boolean,
 * }} ctx
 * @returns {{
 *   boughtSeeds: number,
 *   spentGold: number,
 *   collectedWater: number,
 *   plantedPlots: number,
 *   wateredPlots: number,
 *   harvestedCrops: number,
 *   soldCrops: number,
 *   earnedGold: number,
 *   townFoodDelta: number,
 *   lordTitheGold: number,
 * }}
 */
export function tickFarmerDay(state, ctx) {
  const res = {
    boughtSeeds: 0,
    spentGold: 0,
    collectedWater: 0,
    plantedPlots: 0,
    wateredPlots: 0,
    harvestedCrops: 0,
    soldCrops: 0,
    earnedGold: 0,
    townFoodDelta: 0,
    lordTitheGold: 0,
  };
  if (state.lastDay === ctx.day) return res;
  state.lastDay = ctx.day;
  state.wateredToday = false;

  // Under active siege, farmers shelter instead of working the outer fields
  if (ctx.underSiege) {
    state.stage = currentFarmStage(state);
    return res;
  }

  const spec = FARM_CROPS[state.crop] ?? FARM_CROPS.cabbage;
  const able = Math.max(0.5, Number(ctx.able) || 1);
  const priceFactor = clamp(Number(ctx.priceFactor) || 1, 0.75, 1.5);
  const orchardBonus = 1 + Math.max(0, Math.min(3, Number(ctx.orchardLevel) || 0)) * 0.12;
  const seasonMult = ctx.winter ? 0.5 : 1;

  // 1. BUY SEEDS: visit shop/trader to purchase seeds when needed
  if (state.planted < MAX_PLOTS && state.seeds < SEED_BUY_BATCH) {
    const unitCost = Math.max(2, Math.round(spec.seedPrice * priceFactor));
    const want = Math.min(MAX_SEEDS - state.seeds, SEED_BUY_BATCH - state.seeds);
    // Keep farmers solvent via village seed credit if coin runs dry
    if (state.gold < unitCost) state.gold = unitCost * 2;
    const canBuy = Math.min(want, Math.floor(state.gold / unitCost));
    if (canBuy > 0) {
      state.gold -= canBuy * unitCost;
      state.seeds = Math.min(MAX_SEEDS, state.seeds + canBuy);
      state.boughtSeeds += canBuy;
      res.boughtSeeds = canBuy;
      res.spentGold = canBuy * unitCost;
    }
  }

  // 2. COLLECT WATER: draw water buckets from the well / square / harbour
  if (state.water < 2) {
    const draw = Math.min(MAX_WATER - state.water, WATER_DRAW_AMOUNT);
    if (draw > 0) {
      state.water += draw;
      state.collectedWater += draw;
      res.collectedWater = draw;
    }
  }

  // 3. PLANT SEEDS: sow open plots in the fields
  if (state.planted < MAX_PLOTS && state.seeds > 0) {
    const toPlant = Math.min(MAX_PLOTS - state.planted, state.seeds);
    state.seeds -= toPlant;
    state.planted += toPlant;
    state.plantedTotal += toPlant;
    res.plantedPlots = toPlant;
  }

  // 4. WATER & GROW CROPS: irrigate planted plots to advance daily growth
  if (state.planted > 0) {
    let waterMult = 0.4;
    if (state.water > 0) {
      state.water -= 1;
      state.wateredToday = true;
      waterMult = 1;
      res.wateredPlots = state.planted;
    }
    const step = waterMult * seasonMult * orchardBonus * (0.85 + able * 0.2);
    state.progress = Math.round((state.progress + step) * 100) / 100;
  }

  // 5. HARVEST RIPE CROPS: gather harvest and recover bonus seeds
  if (state.planted > 0 && state.progress >= spec.days) {
    let harvested = 0;
    let recoveredSeeds = 0;
    for (let i = 0; i < state.planted; i++) {
      const roll = mix(mix(ctx.seed >>> 0, ctx.day), 0x480 + i) >>> 0;
      const base = spec.yieldMin + (roll % (spec.yieldMax - spec.yieldMin + 1));
      harvested += Math.max(1, Math.round(base * (0.75 + able * 0.25)));
      if ((mix(roll, 7) % 100) < Math.round(spec.seedBack * 100)) recoveredSeeds += 1;
    }
    state.crops = Math.min(MAX_CROPS_HELD, state.crops + harvested);
    state.seeds = Math.min(MAX_SEEDS, state.seeds + recoveredSeeds);
    state.harvestedTotal += harvested;
    state.planted = 0;
    state.progress = 0;
    res.harvestedCrops = harvested;
  }

  // 6. SELL HARVESTED CROPS: bring produce to market for gold & town food supply
  if (state.crops > 0) {
    const sold = state.crops;
    const unitPrice = Math.max(2, Math.round(spec.cropPrice * priceFactor));
    const gross = sold * unitPrice;
    state.crops = 0;
    state.gold = Math.min(10000, state.gold + gross);
    state.soldTotal += sold;
    state.earnedGold += gross;
    res.soldCrops = sold;
    res.earnedGold = gross;
    // Fresh market crops bolster the town's food stockpile and yield a modest 10% market tithe to the lord
    res.townFoodDelta = Math.round(sold * 0.6 * 10) / 10;
    res.lordTitheGold = Math.max(1, Math.round(gross * 0.1));
    // Rotate crop for next planting cycle
    state.crop = nextCropInRotation(state.crop);
  }

  state.stage = currentFarmStage(state);
  return res;
}

/**
 * Determine whether a resident acts as a farmer in a town (native farmer, lord-assigned farmer, or self-employed farmer).
 */
export function isResidentFarmer(/** @type {any} */ res, /** @type {any} */ workerRec = null, /** @type {string | null} */ selfJob = null) {
  const eff = workerRec?.j ?? selfJob ?? res?.job ?? null;
  return eff === 'farmer';
}

/**
 * Tick all farmers in one town for `day`, returning aggregated farm metrics for town stores & chronicle.
 * @param {any} townState
 * @param {{
 *   townKey: string,
 *   townName: string,
 *   day: number,
 *   souls: any[],
 *   workerMap?: Record<string, any>,
 *   priceFactor?: number,
 *   orchardLevel?: number,
 *   winter?: boolean,
 *   underSiege?: boolean,
 *   onChronicle?: (key: string, fallback: string, params: Record<string, any>) => void,
 * }} ctx
 */
export function tickTownFarmsDay(townState, ctx) {
  townState.farms ??= {};
  const totals = {
    farmers: 0,
    boughtSeeds: 0,
    collectedWater: 0,
    plantedPlots: 0,
    harvestedCrops: 0,
    soldCrops: 0,
    earnedGold: 0,
    townFoodDelta: 0,
    lordTitheGold: 0,
  };
  const wk = ctx.workerMap ?? {};
  const selfJobs = townState.selfJobs ?? {};
  const migrated = townState.migrated ?? {};
  const elderDead = townState.elderDead ?? {};

  const farmerSouls = [];
  for (const soul of ctx.souls) {
    if (!soul?.id || migrated[soul.id] || elderDead[soul.id]) continue;
    if (isResidentFarmer(soul, wk[soul.id], selfJobs[soul.id] ?? null)) {
      farmerSouls.push(soul);
    }
    if (farmerSouls.length >= MAX_FARMERS_PER_TOWN) break;
  }

  for (const soul of farmerSouls) {
    let f = townState.farms[soul.id];
    if (!f) {
      f = createFarmerState(soul.seed, ctx.day - 1);
      townState.farms[soul.id] = f;
    }
    const wRec = wk[soul.id];
    const daysAt = wRec?.j === 'farmer' ? Math.max(0, ctx.day - (wRec.d ?? ctx.day)) : 10;
    const able = W.ableAt(soul, 'farmer', daysAt);
    const r = tickFarmerDay(f, {
      seed: soul.seed,
      day: ctx.day,
      able,
      priceFactor: ctx.priceFactor,
      orchardLevel: ctx.orchardLevel,
      winter: ctx.winter,
      underSiege: ctx.underSiege,
    });
    totals.farmers += 1;
    totals.boughtSeeds += r.boughtSeeds;
    totals.collectedWater += r.collectedWater;
    totals.plantedPlots += r.plantedPlots;
    totals.harvestedCrops += r.harvestedCrops;
    totals.soldCrops += r.soldCrops;
    totals.earnedGold += r.earnedGold;
    totals.townFoodDelta += r.townFoodDelta;
    totals.lordTitheGold += r.lordTitheGold;
  }

  if (totals.soldCrops >= 12) {
    ctx.onChronicle?.(
      'dff.farm.chronHarvest',
      'Farmers in {town} harvested and sold {n} crops at market for {g} gold.',
      { town: ctx.townName, n: totals.soldCrops, g: totals.earnedGold },
    );
  }

  return totals;
}

/**
 * Snapshot of a town's farming activity for UI cards & console inspection.
 * @param {any} townState
 */
export function summarizeTownFarms(townState) {
  const farms = townState?.farms ?? {};
  const list = Object.entries(farms);
  let plantedPlots = 0;
  let seedsHeld = 0;
  let waterHeld = 0;
  let soldTotal = 0;
  let earnedGold = 0;
  for (const [, f] of list) {
    plantedPlots += f.planted ?? 0;
    seedsHeld += f.seeds ?? 0;
    waterHeld += f.water ?? 0;
    soldTotal += f.soldTotal ?? 0;
    earnedGold += f.earnedGold ?? 0;
  }
  return {
    farmers: list.length,
    plantedPlots,
    seedsHeld,
    waterHeld,
    soldTotal,
    earnedGold,
    entries: list.map(([id, f]) => ({ id, ...f, daysNeeded: (FARM_CROPS[f.crop] ?? FARM_CROPS.cabbage).days })),
  };
}
