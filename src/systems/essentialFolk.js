// @ts-check
// ESSENTIAL FOLK (Daggerfall Ultimate): shopkeepers, tavern keepers and the rest of the townspeople cannot be killed. Struck, they
// fight or flee as ever (townFight.js), and at their last breath they yield, and go back to their day. Soldiers, the watch, bandits
// and monsters die as they always did. Our own worlds only: a public server's law is its own.
import { getPref } from './uiPrefs.js';
import { ownWorld } from './online/ownWorld.js';

export const essentialOn = () => getPref('essentialFolk') !== false && ownWorld();
/** How long a townsperson a monster beat down is let alone, ms. */
export const REST_MS = 30000;
/** A body that never falls under its last point, whatever takes its health: a blow, a spell, a wound, a fall. */
export function lastBreath(/** @type {any} */ entity) {
  let h = Math.max(1, Number(entity.health) || 1);
  Object.defineProperty(entity, 'health', { configurable: true, enumerable: true, get: () => h, set: (v) => { h = Number.isFinite(v) ? Math.max(1, v) : h; } });
  return entity;
}
