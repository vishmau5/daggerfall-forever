// @ts-check
// ═══════════════════════════════════════════════════════════════════════════════
// PILLAR 1: NEEDS & GOAL-DRIVEN NPC AI + AUTONOMOUS MIGRATION
//
// Extends workerLaw.js (purseOf, moodOf, natureOf, workless) and dayPlan.js
// with reactive daily needs (sustenance, safety, wealth, morale), utility-based
// goal selection, self-directed job seeking, gear upgrades, crisis sheltering,
// and voluntary migration to safer/prosperous neighboring settlements.
// Pure logic — zero DOM or scene imports.
// ═══════════════════════════════════════════════════════════════════════════════

import { mix } from '../cityEvents/cityEventLaw.js';
import * as W from '../politics/workerLaw.js';
import { AUTONOMY_LIMITS } from './npcAutonomyConfig.js';
import { purseIn, roleOf } from './npcPurse.js';
import { mindOf, personalityOf, pushThought } from '../livingWorld/dfNpcMind.js';

/** @typedef {'jailed'|'work'|'forage_food'|'shop_upgrade'|'seek_work'|'shelter'|'socialize'|'migrate'|'drink'|'pray'|'quarrel'|'crime'} NpcGoal */

export const NPC_GOALS = Object.freeze({
  work: 'work',
  forage_food: 'forage_food',
  shop_upgrade: 'shop_upgrade',
  seek_work: 'seek_work',
  shelter: 'shelter',
  socialize: 'socialize',
  migrate: 'migrate',
  drink: 'drink',
  pray: 'pray',
  quarrel: 'quarrel',
  crime: 'crime',
});

/** Autonomous trades an unemployed resident may adopt without player intervention. */
export const SELF_JOBS = Object.freeze(['farmer', 'woodcutter', 'miner', 'hunter', 'trader', 'builder', 'smith']);

/** And the town's own smaller works, for one in three of them. */
export const TOWN_JOBS = Object.freeze(['fisher', 'messenger', 'trainer', 'guard', 'trader']);

const clamp = (/** @type {number} */ n, /** @type {number} */ a, /** @type {number} */ b) =>
  Math.max(a, Math.min(b, n));

/**
 * Evaluates a resident's current reactive needs (0..100, higher = healthier/better)
 * from canonical workerLaw values + town stockpile/war/crisis conditions.
 *
 * @param {W.Soul} soul
 * @param {any} workerRec - canonical `rec.wk[id]` (or null)
 * @param {number} day
 * @param {{
 *   foodRatio?: number,
 *   crisisType?: string,
 *   underSiege?: boolean,
 *   taxRate?: number,
 *   selfJob?: string | null,
 *   gearTier?: number,
 *   larder?: { coin: number, food: number, hunger: number },
 *   lockedUp?: boolean,
 * }} [env]
 * @returns {{ sustenance: number, safety: number, wealth: number, morale: number, purse: number, workless: boolean }}
 */
export function evaluateNpcNeeds(soul, workerRec, day, env = {}) {
  const effectiveRec = workerRec ?? (env.selfJob ? { j: env.selfJob, d: Math.max(0, day - 10), g: 15 } : null);
  const purse = W.purseOf(soul, effectiveRec, day);
  const baseMood = W.moodOf(soul, effectiveRec, day);
  const idle = W.workless(soul, effectiveRec);
  const foodRatio = clamp(Number.isFinite(env.foodRatio) ? /** @type {number} */ (env.foodRatio) : 0.65, 0, 1);
  const crisis = String(env.crisisType ?? 'PEACE').toUpperCase();
  const underSiege = !!env.underSiege;
  const taxRate = Number.isFinite(env.taxRate) ? /** @type {number} */ (env.taxRate) : 20;

  let sustenance = Math.round(35 + foodRatio * 45 + Math.min(20, purse * 0.4));
  if (crisis === 'FAMINE') sustenance -= 32;
  if (idle && purse < 6) sustenance -= 22;
  if (env.larder) sustenance = Math.round(62 + Math.min(4, env.larder.food) * 7 - env.larder.hunger * 22 + foodRatio * 10 - (crisis === 'FAMINE' ? 8 : 0));   // THE TOWN'S COIN: what is truly on their table
  sustenance = clamp(sustenance, 0, 100);

  let safety = 85;
  if (underSiege) safety -= 55;
  if (crisis === 'WAR') safety -= 35;
  else if (crisis === 'PLAGUE') safety -= 40;
  else if (crisis === 'CIVIL_STRIFE') safety -= 25;
  const nature = W.natureOf(soul);
  if (nature.strength === 'brave') safety += 12;
  if (nature.weakness === 'brave') safety -= 12;
  safety = clamp(safety, 0, 100);

  const wealth = clamp(Math.round((purse / 160) * 100), 0, 100);
  const taxDrag = taxRate > 25 ? (taxRate - 25) * 0.6 : 0;
  const morale = clamp(
    Math.round(baseMood * 0.55 + sustenance * 0.25 + safety * 0.2 - taxDrag),
    0,
    100,
  );

  return { sustenance, safety, wealth, morale, purse, workless: idle };
}

/**
 * Utility-AI goal picker driven by evaluated needs, traits, and gear tier.
 * Pure & deterministic for a given `(soul, day, env)` so `LivingTown.planOf` can cache it.
 *
 * @param {W.Soul} soul
 * @param {any} workerRec
 * @param {number} day
 * @param {{
 *   foodRatio?: number,
 *   crisisType?: string,
 *   underSiege?: boolean,
 *   taxRate?: number,
 *   selfJob?: string | null,
 *   gearTier?: number,
 *   larder?: { coin: number, food: number, hunger: number },
 *   lockedUp?: boolean,
 * }} [env]
 * @returns {{
 *   goal: NpcGoal,
 *   needs: ReturnType<typeof evaluateNpcNeeds>,
 *   planOverride: string | null,
 *   shelterIndoors: boolean,
 *   wantsUpgrade: boolean,
 *   wantsMigration: boolean,
 * }}
 */
export function selectNpcGoal(soul, workerRec, day, env = {}) {
  const needs = evaluateNpcNeeds(soul, workerRec, day, env);
  const gearTier = Math.max(0, Math.min(4, Math.floor(Number(env.gearTier) || 0)));
  const roll = mix(mix(soul.seed >>> 0, day | 0), 0x676f616c) % 100;

  // Priority 1: Immediate physical danger -> shelter indoors / temple
  if (needs.safety <= 35 && soul.job !== 'guard' && workerRec?.j !== 'soldier') {
    const wantsMigration = needs.safety <= 25 && needs.morale <= 30;
    return {
      goal: wantsMigration ? 'migrate' : 'shelter',
      needs,
      planOverride: 'shelter',
      shelterIndoors: true,
      wantsUpgrade: false,
      wantsMigration,
    };
  }

  // THE TOWN'S COIN: one the watch holds stays where they are; a thief has their own hours
  if (env.lockedUp) return { goal: 'jailed', needs, planOverride: 'jailed', shelterIndoors: true, wantsUpgrade: false, wantsMigration: false };

  // Priority 2: Hunger / scarce food -> forage fields or hurry to market/tavern
  if (needs.sustenance <= 38) {
    return {
      goal: 'forage_food',
      needs,
      planOverride: 'forage_food',
      shelterIndoors: false,
      wantsUpgrade: false,
      wantsMigration: needs.sustenance <= 18 && needs.morale <= 25,
    };
  }

  // Priority 2.5: Dwarf Fortress mind stress & personality override work (drink, pray, quarrel, crime, or leave town)
  const mind = mindOf(soul.id);
  if (mind && mind.stress >= 48 && soul.job !== 'guard') {
    const p = personalityOf(soul);
    if (mind.stress >= 76 && (needs.morale <= 50 || needs.sustenance <= 35)) {
      return {
        goal: 'migrate',
        needs,
        planOverride: 'seek_work',
        shelterIndoors: false,
        wantsUpgrade: false,
        wantsMigration: true,
      };
    }
    if (p.wrath >= 68 || mind.breakdown === 'tantrum' || mind.breakdown === 'berserk') {
      return {
        goal: 'quarrel',
        needs,
        planOverride: 'quarrel',
        shelterIndoors: false,
        wantsUpgrade: false,
        wantsMigration: false,
      };
    }
    if (p.greed >= 68 && needs.purse < 45 && p.piety < 55) {
      return {
        goal: 'crime',
        needs,
        planOverride: 'crime',
        shelterIndoors: false,
        wantsUpgrade: false,
        wantsMigration: false,
      };
    }
    if (p.piety >= 60) {
      return {
        goal: 'pray',
        needs,
        planOverride: 'pray',
        shelterIndoors: false,
        wantsUpgrade: false,
        wantsMigration: false,
      };
    }
    return {
      goal: 'drink',
      needs,
      planOverride: 'drink',
      shelterIndoors: false,
      wantsUpgrade: false,
      wantsMigration: false,
    };
  }

  // Priority 3: Unemployed -> actively seek work at square/hall/docks
  if (needs.workless) {
    return {
      goal: 'seek_work',
      needs,
      planOverride: 'seek_work',
      shelterIndoors: false,
      wantsUpgrade: false,
      wantsMigration: needs.morale <= 28,
    };
  }

  // Priority 4: Prosperous & under-geared -> shop for better clothes/tools/gear
  const upgradeCost = 65 + gearTier * 55;
  if (gearTier < 4 && needs.purse >= upgradeCost && roll < 35) {
    return {
      goal: 'shop_upgrade',
      needs,
      planOverride: 'shop_upgrade',
      shelterIndoors: false,
      wantsUpgrade: true,
      wantsMigration: false,
    };
  }

  // Priority 5: Very low morale -> consider migrating
  if (needs.morale <= 24) {
    return {
      goal: 'migrate',
      needs,
      planOverride: 'seek_work',
      shelterIndoors: false,
      wantsUpgrade: false,
      wantsMigration: true,
    };
  }

  // Priority 6: High morale & social -> extra evening socializing, otherwise work
  if (needs.morale >= 75 && roll < 18) {
    return {
      goal: 'socialize',
      needs,
      planOverride: null,
      shelterIndoors: false,
      wantsUpgrade: false,
      wantsMigration: false,
    };
  }

  return {
    goal: 'work',
    needs,
    planOverride: env.selfJob ? /** @type {any} */ (W.WORK)[env.selfJob]?.plan ?? null : null,
    shelterIndoors: false,
    wantsUpgrade: false,
    wantsMigration: false,
  };
}

/**
 * Runs one daily autonomy pass for a town's residents:
 * - Workless residents can autonomously pick up a trade (`selfJobs`) suited to their natural gift.
 * - Prosperous residents can buy a gear upgrade (`gearTiers`), paying gold into local commerce.
 * - Desperate residents can migrate to a safer/more prosperous neighbor town, updating canonical folk deltas.
 *
 * @param {any} townState - mutable autonomy state for townKey
 * @param {{
 *   townKey: string,
 *   townName: string,
 *   day: number,
 *   souls: W.Soul[],
 *   workerMap?: Record<string, any>,
 *   env: { foodRatio?: number, crisisType?: string, underSiege?: boolean, taxRate?: number },
 *   neighbors?: Array<{ key: string, name: string, safety: number, foodRatio: number }>,
 *   onMigrate?: (fromKey: string, toKey: string, residentName: string) => void,
 *   onChronicle?: (textKey: string, fallback: string, params: Record<string, any>) => void,
 * }} ctx
 * @returns {{ switched: number, upgraded: number, migrated: number }}
 */
export function tickTownNeedsDay(townState, ctx) {
  const { townKey, townName, day, souls, workerMap = {}, env, neighbors = [], onMigrate, onChronicle } = ctx;
  const selfJobs = (townState.selfJobs ??= {});
  const gearTiers = (townState.gearTiers ??= {});
  const migratedIds = (townState.migrated ??= {});
  let switched = 0;
  let upgraded = 0;
  let migrated = 0;

  // Deterministic bounded sample of residents per day (at most 16 evaluated for state mutations)
  const cap = Math.min(souls.length, 16);
  const start = souls.length > 0 ? (mix(day, 0x6e656564) % souls.length) : 0;

  for (let i = 0; i < cap; i++) {
    const soul = { ...souls[(start + i) % souls.length] };
    if (!soul.id || migratedIds[soul.id]) continue;
    const wk = workerMap[soul.id] ?? null;
    const currentSelf = selfJobs[soul.id] ?? null;
    const gearTier = gearTiers[soul.id] ?? 0;
    const own = purseIn(townState, soul.id);
    if (own) soul.coin = own.coin;
    const decision = selectNpcGoal(soul, wk, day, { ...env, selfJob: currentSelf ?? (own ? roleOf(soul) : null), gearTier, ...(own ? { larder: own } : {}) });
    const dice = mix(mix(soul.seed >>> 0, day), 0x616374) % 100;

    // Push autonomy life thoughts into canonical dfNpcMind (paced so healthy towns stay balanced)
    if ((decision.needs.sustenance <= 35 || (own && own.hunger > 0)) && day % 2 === 0) {
      pushThought(soul, { tag: 'hungry', label: 'went hungry without enough food', delta: 12, day });
    } else if (decision.needs.sustenance >= 70 && day % 3 === 0) {
      pushThought(soul, { tag: 'well_fed', label: 'enjoyed a hearty meal at home', delta: -5, day });
    }
    if (decision.needs.workless && !currentSelf && day % 3 === 0) {
      pushThought(soul, { tag: 'unemployed', label: 'worried over having no steady work', delta: 6, day });
    }

    // 1. Workless resident autonomously adopts a trade matching their natural gift
    if (decision.goal === 'seek_work' && !wk && !currentSelf && dice < 18 && Object.keys(selfJobs).length < AUTONOMY_LIMITS.MAX_TRADE_SWITCHES_PER_TOWN) {
      const nature = W.natureOf(soul);
      const chosen = SELF_JOBS.includes(/** @type {any} */ (nature.gift)) ? nature.gift : 'farmer';
      selfJobs[soul.id] = dice % 3 === 0 ? TOWN_JOBS[mix(soul.seed >>> 0, 0x746a) % TOWN_JOBS.length] : chosen;
      switched++;
      pushThought(soul, { tag: 'found_work', label: `found honest work as a ${selfJobs[soul.id]}`, delta: -12, day });
      onChronicle?.(
        'dff.autonomy.evSelfJob',
        '{name} of {town} took up work as a {job}.',
        { name: soul.name, town: townName, job: selfJobs[soul.id] },
      );
      continue;
    }

    // 2. Prosperous resident buys a gear/clothing upgrade
    if (decision.wantsUpgrade && dice < 28) {
      gearTiers[soul.id] = Math.min(4, gearTier + 1);
      upgraded++;
      const own = townState.purses?.[soul.id];   // THE TOWN'S COIN: it is paid for
      if (own) own[0] = Math.max(0, own[0] - 65 - gearTier * 55);
      continue;
    }

    // 3. Voluntary migration when unsafe/starving/miserable and a better neighbor exists
    if (
      decision.wantsMigration &&
      !wk?.j &&
      soul.job !== 'guard' &&
      migrated < 1 &&
      dice < 14 &&
      Object.keys(migratedIds).length < AUTONOMY_LIMITS.MAX_MIGRANTS_PER_TOWN
    ) {
      const best = neighbors
        .filter((n) => n.key !== townKey && (n.safety > decision.needs.safety + 12 || n.foodRatio > (env.foodRatio ?? 0.5) + 0.15))
        .sort((a, b) => (b.safety + b.foodRatio * 40) - (a.safety + a.foodRatio * 40))[0];
      if (best) {
        migratedIds[soul.id] = { to: best.key, toName: best.name, day };
        delete selfJobs[soul.id];
        migrated++;
        pushThought(soul, { tag: 'migrated', label: `left ${townName} for a fresh start in ${best.name}`, delta: -12, day });
        onMigrate?.(townKey, best.key, soul.name);
        onChronicle?.(
          'dff.autonomy.evMigrated',
          '{name} left {town} to seek a better life in {dest}.',
          { name: soul.name, town: townName, dest: best.name },
        );
      }
    }
  }

  return { switched, upgraded, migrated };
}
