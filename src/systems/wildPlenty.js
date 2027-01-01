// @ts-check
// WILD PLENTY (Daggerfall Ultimate): how much there is to gather in the wilderness, by the player's own choice. net/nodeLaw.js counts
// the nodes; this says how many times over, where the gathering is the player's own and no service counts it.
import { getPref } from './uiPrefs.js';

/** By choice: herb patches, boulders, ore veins and the trees worth felling, in times the game's own count. */
export const PLENTY = /** @type {Record<string, Record<string, number>>} */ (Object.freeze({
  normal: Object.freeze({}), more: Object.freeze({ herb: 2, boulder: 1.5, vein: 1.5, tree: 1.25 }), plenty: Object.freeze({ herb: 3.5, boulder: 2, vein: 2, tree: 1.5 }),
}));
export const plentyOf = (/** @type {string} */ kind) => (PLENTY[String(getPref('wildGathering') ?? 'plenty')] ?? PLENTY.plenty)[kind] ?? 1;
