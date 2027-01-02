// @ts-check
// ═══════════════════════════════════════════════════════════════════════════════
// NPC AUTONOMY — SAVE-SAFE DELTA STORE & DAILY COORDINATOR
//
// Persists compact autonomy deltas under `registerModSaveData('dff-npc-autonomy')`
// with strict sanitization, hard size caps, and QuickLoad reset safety.
// Never duplicates canonical `regionConditions`, `townPolitics`, or `homestead`
// stores — only holds delta state layered on top of them.
// ═══════════════════════════════════════════════════════════════════════════════

import { registerModSaveData } from '../modSaveData.js';
import {
  NPC_AUTONOMY_VENDOR,
  NPC_AUTONOMY_VERSION,
  AUTONOMY_LIMITS,
  isNpcAutonomyOn,
} from './npcAutonomyConfig.js';
import { evaluateNpcNeeds, selectNpcGoal, tickTownNeedsDay } from './npcNeeds.js';
import { familySummaryOf, resolveResidentSuccession, tickTownFamiliesDay } from './npcFamilies.js';
import { mindOf, pushThought, recordNpcMeeting, tickMindDecay } from '../livingWorld/dfNpcMind.js';
import { isKenshiNpcsOn, tickDistantClashesDay, healLimbsDaily } from '../livingWorld/kenshiNpcs.js';
import { mix } from '../cityEvents/cityEventLaw.js';
import { evaluateTownSupply, tickSupplyCaravansDay } from './npcSupplyChain.js';
import {
  FARM_CROPS,
  cleanTownFarms,
  createFarmerState,
  currentFarmStage,
  isResidentFarmer,
  summarizeTownFarms,
  tickTownFarmsDay,
} from './npcFarming.js';
import { WORK } from '../politics/workerLaw.js';
import { COIN, cleanCoin, coinTurn, giveAlms, knownThief, lockedUp, purseIn, roleOf, saidWork } from './npcPurse.js';
import {
  createSettlerFamily,
  maxFamiliesForHome,
  setEstateMemberJob,
  tickHomesteadFamilies,
} from './homesteadFolk.js';

const TOWN_KEY_RE = /^\d+,\d+$/;

function freshState() {
  return {
    v: NPC_AUTONOMY_VERSION,
    baseDay: -1,
    lastDay: -1,
    /** @type {Record<string, any>} */
    towns: {},
    /** @type {any[]} */
    caravans: [],
    /** @type {any[]} */
    caravanHistory: [],
    nextCaravanId: 0,
    /** @type {Record<string, { families: any[], lastDay: number, craftGold: number }>} */
    estates: {},
    /** @type {Array<{ day: number, townKey: string, key: string, fallback: string, params: Record<string, any> }>} */
    chronicle: [],
  };
}

let _state = freshState();
let _planRev = 0;
/** Per-resident daily autonomy plan cache (eliminates per-frame recomputation in LivingTown.planOf). @type {Map<string, { sig: string, plan: any }>} */
const _planCache = new Map();
const invalidateAutonomyPlanCache = () => { _planRev++; _planCache.clear(); };

/**
 * Sanitizes incoming save data cleanly so malformed or legacy payloads never throw.
 * @param {any} raw
 */
export function cleanAutonomyState(raw) {
  const s = freshState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return s;
  if (Number.isInteger(raw.baseDay)) s.baseDay = raw.baseDay;
  if (Number.isInteger(raw.lastDay)) s.lastDay = raw.lastDay;
  if (Number.isInteger(raw.nextCaravanId) && raw.nextCaravanId >= 0) s.nextCaravanId = raw.nextCaravanId;

  if (raw.towns && typeof raw.towns === 'object' && !Array.isArray(raw.towns)) {
    const keys = Object.keys(raw.towns).filter((k) => TOWN_KEY_RE.test(k)).slice(0, AUTONOMY_LIMITS.MAX_TRACKED_TOWNS);
    for (const k of keys) {
      const t = raw.towns[k];
      if (!t || typeof t !== 'object') continue;
      s.towns[k] = {
        lastDay: Number.isInteger(t.lastDay) ? t.lastDay : -1,
        priceFactor: Number.isFinite(t.priceFactor) ? t.priceFactor : 1,
        selfJobs: t.selfJobs && typeof t.selfJobs === 'object' && !Array.isArray(t.selfJobs) ? { ...t.selfJobs } : {},
        gearTiers: t.gearTiers && typeof t.gearTiers === 'object' && !Array.isArray(t.gearTiers) ? { ...t.gearTiers } : {},
        migrated: t.migrated && typeof t.migrated === 'object' && !Array.isArray(t.migrated) ? { ...t.migrated } : {},
        marriages: Array.isArray(t.marriages) ? t.marriages.slice(0, AUTONOMY_LIMITS.MAX_MARRIAGES_PER_TOWN) : [],
        children: Array.isArray(t.children) ? t.children.slice(0, AUTONOMY_LIMITS.MAX_CHILDREN_PER_TOWN) : [],
        successions: Array.isArray(t.successions) ? t.successions.slice(0, AUTONOMY_LIMITS.MAX_SUCCESSIONS_PER_TOWN) : [],
        elderDead: t.elderDead && typeof t.elderDead === 'object' && !Array.isArray(t.elderDead) ? { ...t.elderDead } : {},
        farms: cleanTownFarms(t.farms),
        ...cleanCoin(t),
      };
    }
  }

  if (Array.isArray(raw.caravans)) {
    s.caravans = raw.caravans
      .filter((/** @type {any} */ c) => c && typeof c === 'object' && TOWN_KEY_RE.test(String(c.from)) && TOWN_KEY_RE.test(String(c.to)) && Number(c.qty) > 0)
      .slice(0, AUTONOMY_LIMITS.MAX_ACTIVE_CARAVANS)
      .map((/** @type {any} */ c) => ({ ...c }));
  }
  if (Array.isArray(raw.caravanHistory)) {
    s.caravanHistory = raw.caravanHistory.slice(0, AUTONOMY_LIMITS.MAX_CARAVAN_HISTORY).map((/** @type {any} */ c) => ({ ...c }));
  }

  if (raw.estates && typeof raw.estates === 'object' && !Array.isArray(raw.estates)) {
    for (const [hid, es] of Object.entries(raw.estates).slice(0, 8)) {
      if (!/^\d+$/.test(hid) || !es || typeof es !== 'object') continue;
      s.estates[hid] = {
        families: Array.isArray(es.families) ? es.families.slice(0, AUTONOMY_LIMITS.MAX_CASTLE_FAMILIES) : [],
        lastDay: Number.isInteger(es.lastDay) ? es.lastDay : -1,
        craftGold: Math.max(0, Math.min(25000, Math.floor(Number(es.craftGold) || 0))),
      };
    }
  }

  if (Array.isArray(raw.chronicle)) {
    s.chronicle = raw.chronicle.slice(0, AUTONOMY_LIMITS.MAX_CHRONICLE_EVENTS);
  }
  return s;
}

registerModSaveData(NPC_AUTONOMY_VENDOR, {
  newSaveData: () => freshState(),
  getSaveData: () => _state,
  restoreSaveData: (data) => {
    _state = cleanAutonomyState(data);
    invalidateAutonomyPlanCache();
  },
});

export function getAutonomyState() {
  return _state;
}

export function resetAutonomyState() {
  _state = freshState();
  invalidateAutonomyPlanCache();
}

/**
 * Ensures a town delta entry exists and stays within `MAX_TRACKED_TOWNS`.
 * @param {string} townKey
 */
export function ensureTownAutonomy(townKey) {
  if (!_state.towns[townKey]) {
    const keys = Object.keys(_state.towns);
    if (keys.length >= AUTONOMY_LIMITS.MAX_TRACKED_TOWNS) {
      // Evict oldest inactive town entry
      keys.sort((a, b) => (_state.towns[a]?.lastDay ?? -1) - (_state.towns[b]?.lastDay ?? -1));
      delete _state.towns[keys[0]];
    }
    _state.towns[townKey] = {
      lastDay: -1,
      priceFactor: 1,
      selfJobs: {},
      gearTiers: {},
      migrated: {},
      marriages: [],
      children: [],
      successions: [],
      elderDead: {},
      farms: {},
    };
  }
  return _state.towns[townKey];
}

function pushChronicle(/** @type {number} */ day, /** @type {string} */ townKey, /** @type {string} */ key, /** @type {string} */ fallback, /** @type {Record<string, any>} */ params) {
  _state.chronicle.unshift({ day, townKey, key, fallback, params });
  if (_state.chronicle.length > AUTONOMY_LIMITS.MAX_CHRONICLE_EVENTS) {
    _state.chronicle.length = AUTONOMY_LIMITS.MAX_CHRONICLE_EVENTS;
  }
}

/**
 * Returns the cached autonomous daily goal & family home override for a resident
 * in `LivingTown.planOf(res, day)`. Returns `null` when NPC Autonomy is OFF.
 *
 * @param {string} townKey
 * @param {{ id: string, seed?: number, name: string, job?: string, home?: number|null, temper?: number, social?: number, pious?: number, drink?: number }} res
 * @param {number} day
 * @param {{ foodRatio?: number, crisisType?: string, underSiege?: boolean, taxRate?: number, workerRec?: any }} [env]
 */
export function getResidentAutonomyPlan(townKey, res, day, env = {}) {
  if (!isNpcAutonomyOn()) return null;
  const ts = _state.towns[townKey];
  const wk = env.workerRec ?? null;
  const foodKey = Number.isFinite(env.foodRatio) ? Math.round(/** @type {number} */ (env.foodRatio) * 1000) : -1;
  const taxKey = Number.isFinite(env.taxRate) ? Math.round(/** @type {number} */ (env.taxRate) * 10) : -1;
  const wkKey = wk ? `${wk.j ?? ''}:${wk.d ?? ''}:${wk.g ?? ''}:${wk.t ?? ''}` : '';
  const cacheKey = `${townKey}|${res.id}`;
  const sig = `${_planRev}|${day}|${foodKey}|${env.crisisType ?? 'PEACE'}|${env.underSiege ? 1 : 0}|${taxKey}|${wkKey}|${res.job ?? ''}|${res.home ?? ''}`;
  const hit = _planCache.get(cacheKey);
  if (hit && hit.sig === sig) return hit.plan;
  const seed = Number.isFinite(res.seed) ? /** @type {number} */ (res.seed) : hashId(res.id);
  const soul = {
    id: res.id,
    seed,
    name: res.name,
    job: res.job,
    temper: res.temper,
    social: res.social,
    pious: res.pious,
    drink: res.drink,
  };
  const own = purseIn(ts, res.id);   // THE TOWN'S COIN
  if (own) /** @type {any} */ (soul).coin = own.coin;
  const selfJob = ts?.selfJobs?.[res.id] ?? (wk?.j ? null : roleOf(soul));
  const gearTier = ts?.gearTiers?.[res.id] ?? 0;
  const decision = selectNpcGoal(soul, wk, day, { ...env, selfJob, gearTier, ...(own ? { larder: own, lockedUp: lockedUp(ts, res.id, day) } : {}) });
  const baseDay = _state.baseDay >= 0 ? _state.baseDay : day;
  const family = familySummaryOf(ts, res.id, seed, day, baseDay);
  const migratedAway = !!ts?.migrated?.[res.id];
  let farm = null;
  if (isResidentFarmer(soul, wk, selfJob)) {
    const f = ts?.farms?.[res.id] ?? createFarmerState(seed, day);
    const spec = FARM_CROPS[f.crop] ?? FARM_CROPS.cabbage;
    farm = {
      crop: f.crop,
      stage: currentFarmStage(f),
      seeds: f.seeds,
      water: f.water,
      planted: f.planted,
      progress: f.progress,
      daysNeeded: spec.days,
      crops: f.crops,
      soldTotal: f.soldTotal,
      earnedGold: f.earnedGold,
      boughtSeeds: f.boughtSeeds,
      collectedWater: f.collectedWater,
    };
  }
  const plan = {
    goal: decision.goal,
    needs: decision.needs,
    planOverride: decision.planOverride,
    shelterIndoors: decision.shelterIndoors,
    selfJob,
    selfPlan: selfJob ? /** @type {any} */ (WORK)[selfJob]?.plan ?? selfJob : null,   // the day that work makes (livingWorld/dayPlan.js)
    said: saidWork(ts, soul, wk),   // what people say they do: no thief says so
    purse: own, thief: knownThief(ts, res.id),
    gearTier,
    family,
    farm,
    migratedAway,
    deceased: family.deceased,
    homeOverride: family.homeOverride,
  };
  if (_planCache.size >= 2048) _planCache.clear();
  _planCache.set(cacheKey, { sig, plan });
  return plan;
}

/**
 * Returns aggregated autonomous farming metrics for a town (or null when Autonomy is OFF).
 * @param {string | null | undefined} townKey
 */
export function getTownFarmSummary(townKey) {
  if (!isNpcAutonomyOn() || !townKey) return null;
  return summarizeTownFarms(_state.towns[townKey]);
}

/** THE TOWN'S COIN: what the last day came to in `townKey`, or null. @param {string|null|undefined} townKey */
export function getTownCoin(townKey) {
  if (!isNpcAutonomyOn() || !townKey) return null;
  return _state.towns[townKey]?.coin?.last ?? null;
}
/** Somebody's purse as it truly is, or null where the town's coin is not kept. */
export const getPurse = (/** @type {string} */ townKey, /** @type {string} */ id) => (isNpcAutonomyOn() ? purseIn(_state.towns[townKey], id) : null);
export const isKnownThief = (/** @type {string} */ townKey, /** @type {string} */ id) => knownThief(_state.towns[townKey], id);
/** The work people know somebody by, beside a lord's: none says they steal. */
export const saidJob = (/** @type {string} */ townKey, /** @type {any} */ soul, /** @type {any} */ x) => saidWork(_state.towns[townKey], soul, x);
/** The player's alms. */
export function almsTo(/** @type {string} */ townKey, /** @type {any} */ soul, /** @type {number} */ gold, /** @type {number} */ day) {
  if (!isNpcAutonomyOn()) return;
  giveAlms(ensureTownAutonomy(townKey), soul, gold, day);
  invalidateAutonomyPlanCache();
}

/**
 * Returns the supply-driven shop price multiplier (`0.80..1.35`) for `townKey`,
 * or `1` when NPC Autonomy is OFF or the town has no recorded supply pressure.
 * @param {string | null | undefined} townKey
 */
export function getTownSupplyPriceFactor(townKey) {
  if (!isNpcAutonomyOn() || !townKey) return 1;
  const f = _state.towns[townKey]?.priceFactor;
  return Number.isFinite(f) && f > 0 ? f : 1;
}

/**
 * Runs one daily autonomy turn across active towns:
 *  - Pillar 1: Needs, job-seeking, gear upgrades, migration
 *  - Pillar 2: Marriages, births, coming-of-age, old-age succession
 *  - Pillar 3: Supply/demand pricing, Buy Orders, autonomous inter-town caravans
 *
 * @param {{
 *   day: number,
 *   online?: boolean,
 *   towns: Array<{
 *     key: string,
 *     name: string,
 *     region: number,
 *     souls: any[],
 *     workerMap?: Record<string, any>,
 *     stock: { wood: number, fruit: number, ore: number },
 *     caps: { wood: number, fruit: number, ore: number },
 *     crisisType?: string,
 *     underSiege?: boolean,
 *     taxRate?: number,
 *     riskTier?: number,
 *     distanceTo?: (otherKey: string) => number,
 *   }>,
 *   onMigrate?: (fromKey: string, toKey: string, residentName: string) => void,
 *   onComeOfAge?: (townKey: string, child: { id: string, name: string, seed: number }) => void,
 *   onElderDeath?: (townKey: string, residentId: string) => void,
 *   onCaravanDispatch?: (caravan: any) => void,
 *   onCaravanDeliver?: (caravan: any) => void,
 *   onCaravanIntercepted?: (caravan: any) => void,
 *   onFarmSale?: (townKey: string, sale: { food: number, titheGold: number, soldCrops: number, earnedGold: number }) => void,
 *   onNews?: (key: string, fallback: string, params: Record<string, any>) => void,
 * }} ctx
 */
export function tickAutonomyDay(ctx) {
  const job = autonomyDay(ctx);
  for (;;) { const x = job.next(); if (x.done) return x.value; }
}
/** The same day, a town at a time: whoever runs it says when it goes on. @param {any} ctx */
export function* autonomyDay(ctx) {
  if (!isNpcAutonomyOn({ online: ctx.online })) return null;
  const { day, towns } = ctx;
  if (!Number.isInteger(day)) return null;
  if (_state.baseDay < 0) _state.baseDay = day;
  if (_state.lastDay === day) return null;
  _state.lastDay = day;

  const summaries = {
    switched: 0,
    upgraded: 0,
    migrated: 0,
    married: 0,
    born: 0,
    grown: 0,
    succeeded: 0,
    delivered: 0,
    intercepted: 0,
    dispatched: 0,
    farmBoughtSeeds: 0,
    farmCollectedWater: 0,
    farmPlanted: 0,
    farmHarvested: 0,
    farmSold: 0,
    farmGold: 0,
    deaths: 0,
    crimes: 0,
    tantrums: 0,
    stressed: 0,
    cheerful: 0,
  };
  tickMindDecay(day);

  // Pre-compute town safety/food scores for migration targeting
  const neighborMeta = towns.map((town) => {
    const supply = evaluateTownSupply(town.stock, town.caps, town);
    const ts = ensureTownAutonomy(town.key);
    ts.priceFactor = supply.priceFactor;
    ts.lastDay = day;
    const crisis = String(town.crisisType ?? 'PEACE').toUpperCase();
    const safety = Math.max(0, 85 - (town.underSiege ? 55 : 0) - (crisis === 'WAR' ? 35 : crisis === 'PLAGUE' ? 40 : crisis === 'CIVIL_STRIFE' ? 25 : 0));
    return { key: town.key, name: town.name, region: town.region, safety, foodRatio: supply.ratios.fruit };
  });

  for (const town of towns) {
    const ts = ensureTownAutonomy(town.key);
    const supply = evaluateTownSupply(town.stock, town.caps, town);
    const onChronicle = (/** @type {string} */ key, /** @type {string} */ fallback, /** @type {Record<string, any>} */ params) => {
      pushChronicle(day, town.key, key, fallback, params);
      ctx.onNews?.(key, fallback, params);
    };

    const nRes = tickTownNeedsDay(ts, {
      townKey: town.key,
      townName: town.name,
      day,
      souls: town.souls,
      workerMap: town.workerMap,
      env: {
        foodRatio: supply.ratios.fruit,
        crisisType: town.crisisType,
        underSiege: town.underSiege,
        taxRate: town.taxRate,
      },
      neighbors: neighborMeta.filter((m) => m.region === town.region),
      onMigrate: ctx.onMigrate,
      onChronicle,
    });
    summaries.switched += nRes.switched;
    summaries.upgraded += nRes.upgraded;
    summaries.migrated += nRes.migrated;

    const fRes = tickTownFamiliesDay(ts, {
      townKey: town.key,
      townName: town.name,
      day,
      baseDay: _state.baseDay,
      souls: town.souls,
      prosperous: supply.ratios.fruit >= 0.35 && !town.underSiege,
      onComeOfAge: ctx.onComeOfAge,
      onElderDeath: ctx.onElderDeath,
      onChronicle,
    });
    summaries.married += fRes.married;
    summaries.born += fRes.born;
    summaries.grown += fRes.grown;
    summaries.succeeded += fRes.succeeded;
    summaries.deaths += Object.values(ts.elderDead ?? {}).filter((/** @type {any} */ dRec) => dRec?.day === day).length;

    // Distant-town daily DF mind simulation (bounded O(1) slice per town): meetings, tantrums, crimes, mood tally
    const activeSouls = (town.souls ?? []).filter((s) => s && !ts.migrated?.[s.id] && !ts.elderDead?.[s.id]);
    if (activeSouls.length >= 2) {
      const idxA = mix(day, town.key.length + 17) % activeSouls.length;
      const idxB = (idxA + 1 + (mix(day, 31) % (activeSouls.length - 1))) % activeSouls.length;
      recordNpcMeeting(activeSouls[idxA], activeSouls[idxB], day);
    }
    let townTantrums = 0;
    for (let i = 0; i < Math.min(activeSouls.length, 12); i++) {
      const s = activeSouls[i];
      const m = mindOf(s.id);
      if (!m) continue;
      if (m.stress >= 45) summaries.stressed++;
      else if (m.stress <= -15) summaries.cheerful++;
      if ((m.breakdown === 'tantrum' || m.breakdown === 'berserk') && townTantrums < 1) {
        townTantrums++;
        summaries.tantrums++;
        pushThought(s, { tag: 'tantrum_brawl', label: 'erupted in a street brawl', delta: -28, day });
      }
      const dec = selectNpcGoal(s, town.workerMap?.[s.id] ?? null, day, {
        foodRatio: supply.ratios.fruit,
        crisisType: town.crisisType,
        underSiege: town.underSiege,
        taxRate: town.taxRate,
      });
      if (dec.goal === 'crime') {
        summaries.crimes++;
        pushThought(s, { tag: 'jailed_shame', label: 'was fined by the watch for petty theft', delta: 14, day });
      }
    }

    const farmRes = tickTownFarmsDay(ts, {
      townKey: town.key,
      townName: town.name,
      day,
      souls: town.souls,
      workerMap: town.workerMap,
      priceFactor: supply.priceFactor,
      orchardLevel: /** @type {any} */ (town).orchardLevel ?? 0,
      winter: /** @type {any} */ (town).winter ?? false,
      underSiege: town.underSiege,
      onChronicle,
    });
    summaries.farmBoughtSeeds += farmRes.boughtSeeds;
    summaries.farmCollectedWater += farmRes.collectedWater;
    summaries.farmPlanted += farmRes.plantedPlots;
    summaries.farmHarvested += farmRes.harvestedCrops;
    summaries.farmSold += farmRes.soldCrops;
    summaries.farmGold += farmRes.earnedGold;
    // THE TOWN'S COIN: wages, tax, bread and theft, where the player is and rules
    if (/** @type {any} */ (town).coinSouls) {
      const keep = Object.keys(_state.towns).filter((k) => _state.towns[k].coin && k !== town.key).sort((a, b) => _state.towns[a].coin.d - _state.towns[b].coin.d);
      while (keep.length >= COIN.towns) { const o = _state.towns[/** @type {string} */ (keep.shift())]; delete o.coin; delete o.purses; delete o.thieves; }
      const got = coinTurn(ts, { day, souls: /** @type {any} */ (town).coinSouls, workerMap: town.workerMap, taxRate: town.taxRate, priceFactor: supply.priceFactor, foodRatio: supply.ratios.fruit, guards: /** @type {any} */ (town).guards ?? 0, crisisType: town.crisisType, underSiege: town.underSiege,
        onTheft: (/** @type {any} */ thief, /** @type {any} */ victim, /** @type {number} */ n, /** @type {boolean} */ caught) => { if (caught) onChronicle('dff.coin.evCaught', '{name} of {town} was caught stealing from {who} and is locked up.', { name: thief.name, town: town.name, who: victim.name }); else pushChronicle(day, town.key, 'dff.coin.evStolen', '{who} of {town} woke to find {n} gold gone.', { who: victim.name, town: town.name, n }); } });
      if (got) {
        if (got.stolen > 0 || got.caught > 0) summaries.crimes += Math.max(1, got.caught + (got.stolen > 0 ? 1 : 0));
        /** @type {any} */ (ctx).onCoin?.(town.key, got);
      }
    }
    if (farmRes.soldCrops > 0) {
      ctx.onFarmSale?.(town.key, {
        food: farmRes.townFoodDelta,
        titheGold: farmRes.lordTitheGold,
        soldCrops: farmRes.soldCrops,
        earnedGold: farmRes.earnedGold,
      });
    }
    yield;
  }

  const cRes = tickSupplyCaravansDay(_state, {
    day,
    towns,
    onDispatch: ctx.onCaravanDispatch,
    onDeliver: ctx.onCaravanDeliver,
    onIntercepted: ctx.onCaravanIntercepted,
    onChronicle: (key, fallback, params) => {
      pushChronicle(day, '', key, fallback, params);
      ctx.onNews?.(key, fallback, params);
    },
  });
  summaries.delivered = cRes.delivered;
  summaries.intercepted = cRes.intercepted;
  summaries.dispatched = cRes.dispatched;
  if (isKenshiNpcsOn()) {
    healLimbsDaily(day);
    const clashes = tickDistantClashesDay(towns, day);
    for (const cl of clashes) {
      const ts = _state.towns[cl.townKey];
      if (ts && Number.isFinite(ts.priceFactor)) {
        ts.priceFactor = Math.max(0.8, Math.min(1.45, Math.round((ts.priceFactor + cl.priceDelta) * 100) / 100));
      }
    }
  }
  invalidateAutonomyPlanCache();

  return summaries;
}

/**
 * Records a resident death caused by combat/slaying and runs succession.
 * @param {string} townKey
 * @param {{ residentId: string, residentName: string, job?: string, townName: string, day: number, cause?: 'slain'|'road'|'age' }} info
 */
export function noteResidentDeathForAutonomy(townKey, info) {
  if (!isNpcAutonomyOn()) return null;
  const ts = ensureTownAutonomy(townKey);
  const out = resolveResidentSuccession(ts, {
    ...info,
    onChronicle: (key, fallback, params) => pushChronicle(info.day, townKey, key, fallback, params),
  });
  invalidateAutonomyPlanCache();
  return out;
}

// ── HOMESTEAD / CASTLE ESTATE FAMILIES API ────────────────────────────────────

/** @param {number} homeId */
export function ensureEstateState(homeId) {
  const k = String(homeId);
  if (!_state.estates[k]) {
    _state.estates[k] = { families: [], lastDay: -1, craftGold: 0 };
  }
  return _state.estates[k];
}

/** @param {number} homeId */
export function getEstateState(homeId) {
  return _state.estates[String(homeId)] ?? null;
}

/** @param {number} homeId */
export function removeEstateState(homeId) {
  delete _state.estates[String(homeId)];
}

/**
 * Recruits a new autonomous settler family onto a player Homestead or Castle.
 * @param {any} home
 * @param {number} day
 */
export function recruitEstateFamily(home, day) {
  if (!isNpcAutonomyOn() || !home) return { ok: false, reason: 'off' };
  const cap = maxFamiliesForHome(home);
  if (cap <= 0) return { ok: false, reason: 'no_room_built' };
  const es = ensureEstateState(home.id);
  if (es.families.length >= cap) return { ok: false, reason: 'full', cap };
  const fam = createSettlerFamily(home.id, es.families.length, day);
  es.families.push(fam);
  if (es.lastDay < 0) es.lastDay = day;
  pushChronicle(day, '', 'dff.autonomy.evEstateSettled', 'House {house} settled at your estate.', { house: fam.surname });
  return { ok: true, family: fam };
}

/**
 * Cycles an estate resident's job and returns the updated job id.
 * @param {number} homeId
 * @param {string} memberId
 * @param {string} [nextJob]
 */
export function cycleEstateMemberJob(homeId, memberId, nextJob) {
  const es = getEstateState(homeId);
  if (!es) return null;
  for (const fam of es.families) {
    const m = fam.members.find((/** @type {any} */ x) => x.id === memberId);
    if (m) return setEstateMemberJob(m, nextJob);
  }
  return null;
}

/**
 * Collects accumulated craft gold generated by estate families.
 * @param {number} homeId
 */
export function collectEstateCraftGold(homeId) {
  const es = getEstateState(homeId);
  if (!es || es.craftGold < 1) return 0;
  const gold = Math.floor(es.craftGold);
  es.craftGold = 0;
  return gold;
}

/**
 * Ticks daily production & aging for a homestead/castle's resident families.
 * @param {any} home
 * @param {number} day
 * @param {number} pileMax
 */
export function tickEstateAutonomy(home, day, pileMax = 200) {
  if (!isNpcAutonomyOn() || !home) return null;
  const es = getEstateState(home.id);
  if (!es || !es.families.length) return null;
  return tickHomesteadFamilies(es, home, day, pileMax);
}

/** Returns active supply caravans involving `townKey` (or all if omitted). @param {string} [townKey] */
export function getActiveCaravans(townKey) {
  if (!isNpcAutonomyOn()) return [];
  if (!townKey) return _state.caravans;
  return _state.caravans.filter((c) => c.from === townKey || c.to === townKey);
}

/** Returns recent chronicle events for `townKey` (or global if omitted). @param {string} [townKey] */
export function getAutonomyChronicle(townKey) {
  if (!townKey) return _state.chronicle;
  return _state.chronicle.filter((e) => !e.townKey || e.townKey === townKey);
}

export { evaluateNpcNeeds, evaluateTownSupply, familySummaryOf, maxFamiliesForHome };

/** @param {string} id */
function hashId(id) {
  let h = 2166136261;
  const s = String(id ?? '');
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
