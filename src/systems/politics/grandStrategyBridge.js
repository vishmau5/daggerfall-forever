// @ts-check
// GRAND STRATEGY LIVE BRIDGE (Daggerfall Ultimate): zero-cycle leaf connecting Phase 2 CK3 Politics
// & Phase 3 Grand Strategy headless modifiers (Guild Estates, Trade Embargoes, Regional Control,
// Ruler Opinion/Dread, and Active Wars) to shop/tavern pricing, item availability, wilderness/dungeon
// encounter rates, city guard hostility/strength, and court bounty penalties.
// Returns neutral 1.0 / 0 / false defaults whenever Town Politics / RealmSim is off or uninitialized.

export const NEUTRAL_GRAND_STRATEGY_MODS = Object.freeze({
  shopPriceMult: 1,
  tavernPriceMult: 1,
  itemAvailabilityMult: 1,
  taxYieldMult: 1,
  guardStrengthMult: 1,
  guardHostilityBias: 0,
  bountyPenaltyMult: 1,
  banditSpawnMult: 1,
  dungeonThreatMult: 1,
  control: 80,
  embargoCount: 0,
  atWar: false,
  rulerOpinion: 0,
  rulerDread: 0,
  explanations: Object.freeze(/** @type {string[]} */ ([])),
});

/** @type {((region: number) => any) | null} */
let _provider = null;
/** @type {(() => number) | null} */
let _regionProvider = null;

/** Registers the live Phase 2/3 modifier provider (null clears to neutral defaults). */
export const setGrandStrategyModsProvider = (/** @type {((region: number) => any) | null} */ fn) => {
  _provider = typeof fn === 'function' ? fn : null;
};

/** Registers a getter for the player's current region index so leaf callers (shops, taverns) stay cycle-free. */
export const setCurrentPoliticsRegionProvider = (/** @type {(() => number) | null} */ fn) => {
  _regionProvider = typeof fn === 'function' ? fn : null;
};

const safeMult = (/** @type {any} */ v, min, max, fallback = 1) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.max(min, Math.min(max, n)) : fallback;
};

const safeNum = (/** @type {any} */ v, min, max, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
};

/** Reads sanitized Phase 2/3 gameplay modifiers for `region`, or neutral defaults if inactive. */
export function getGrandStrategyMods(/** @type {number} */ region) {
  if (!_provider || !Number.isInteger(region) || region < 0) return NEUTRAL_GRAND_STRATEGY_MODS;
  try {
    const raw = _provider(region);
    if (!raw || typeof raw !== 'object') return NEUTRAL_GRAND_STRATEGY_MODS;
    return {
      shopPriceMult: safeMult(raw.shopPriceMult, 0.7, 1.65, 1),
      tavernPriceMult: safeMult(raw.tavernPriceMult, 0.75, 1.6, 1),
      itemAvailabilityMult: safeMult(raw.itemAvailabilityMult, 0.45, 1.25, 1),
      taxYieldMult: safeMult(raw.taxYieldMult, 0.25, 1.4, 1),
      guardStrengthMult: safeMult(raw.guardStrengthMult, 0.65, 1.6, 1),
      guardHostilityBias: safeNum(raw.guardHostilityBias, -25, 40, 0),
      bountyPenaltyMult: safeMult(raw.bountyPenaltyMult, 0.75, 1.75, 1),
      banditSpawnMult: safeMult(raw.banditSpawnMult, 0.65, 2.25, 1),
      dungeonThreatMult: safeMult(raw.dungeonThreatMult, 0.8, 1.65, 1),
      control: safeNum(raw.control, 0, 100, 80),
      embargoCount: Math.trunc(safeNum(raw.embargoCount, 0, 12, 0)),
      atWar: !!raw.atWar,
      rulerOpinion: Math.round(safeNum(raw.rulerOpinion, -100, 100, 0)),
      rulerDread: Math.round(safeNum(raw.rulerDread, 0, 100, 0)),
      explanations: Array.isArray(raw.explanations) ? raw.explanations.map(String) : [],
    };
  } catch {
    return NEUTRAL_GRAND_STRATEGY_MODS;
  }
}

/** Reads sanitized modifiers for the player's current region (or neutral defaults if unset). */
export function getCurrentGrandStrategyMods() {
  if (!_provider || !_regionProvider) return NEUTRAL_GRAND_STRATEGY_MODS;
  try {
    const r = _regionProvider();
    return Number.isInteger(r) && r >= 0 ? getGrandStrategyMods(r) : NEUTRAL_GRAND_STRATEGY_MODS;
  } catch {
    return NEUTRAL_GRAND_STRATEGY_MODS;
  }
}
