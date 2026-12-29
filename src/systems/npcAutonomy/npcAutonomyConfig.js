// @ts-check
// ═══════════════════════════════════════════════════════════════════════════════
// NPC AUTONOMY — CONFIGURATION & CANONICAL GATE
//
// Soulash-style autonomous NPC society layer built directly on top of DFF's
// canonical Living World (livingTown.js / dayPlan.js / census.js), Town Politics
// (townWorkers.js / workerLaw.js / townPolitics.js), Living Tamriel (regionState.js),
// and Homesteads/Castles (homestead.js).
//
// Co-op readiness: client-local in single-player; cleanly bypassed when
// `online === true` until private co-op relay sync is implemented.
// ═══════════════════════════════════════════════════════════════════════════════

import { getPref } from '../uiPrefs.js';

export const NPC_AUTONOMY_PREF = 'npcAutonomy';
export const NPC_AUTONOMY_VENDOR = 'dff-npc-autonomy';
export const NPC_AUTONOMY_VERSION = 1;

/** Runtime override for unit tests / console diagnostics. */
export const NPC_AUTONOMY_TUNING = {
  /** @type {boolean | null} */
  override: null,
};

/**
 * Single canonical runtime gate for all 4 autonomous NPC pillars.
 * Never cache at module load; always read dynamically.
 * @param {{ online?: boolean }} [opts]
 */
export function isNpcAutonomyOn(opts) {
  if (opts?.online === true) return false;
  if (NPC_AUTONOMY_TUNING.override !== null) return NPC_AUTONOMY_TUNING.override;
  return getPref(NPC_AUTONOMY_PREF) !== false;
}

/** Hard caps keeping saves compact (<3 KB typical) and per-day CPU work O(active towns). */
export const AUTONOMY_LIMITS = Object.freeze({
  MAX_TRACKED_TOWNS: 40,
  MAX_MARRIAGES_PER_TOWN: 24,
  MAX_CHILDREN_PER_TOWN: 32,
  MAX_SUCCESSIONS_PER_TOWN: 20,
  MAX_MIGRANTS_PER_TOWN: 20,
  MAX_TRADE_SWITCHES_PER_TOWN: 24,
  MAX_CHRONICLE_EVENTS: 24,
  MAX_ACTIVE_CARAVANS: 16,
  MAX_CARAVAN_HISTORY: 12,
  MAX_HOMESTEAD_FAMILIES: 3,
  MAX_CASTLE_FAMILIES: 5,
  HOMESTEAD_VISIBLE_RESIDENTS_MAX: 6,
  DAYS_PER_YEAR: 360,
});
