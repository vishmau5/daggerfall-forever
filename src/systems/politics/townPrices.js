// @ts-check
// TOWN POLITICS: what the counters of the town the player stands in ask, against Daggerfall's price (its lord's tax, its opinion).
// A leaf, so the shop's own formula (systems/shopStock.js) reads it with no cycle; one while no host answers.
/** @type {(() => number) | null} */
let _factor = null;
export const setTownPrices = (/** @type {(() => number) | null} */ fn) => { _factor = fn; };
export function townPriceFactor() {
  const n = _factor ? Number(_factor()) : 1;
  return n > 0 && Number.isFinite(n) ? n : 1;
}
