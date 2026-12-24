// @ts-check
// CITY EVENTS AND THE GAME'S OWN DATA: the cities one may come to, off the player's own maps, and an invasion's reward into the pack.
import { LOCATION_TYPES } from '../../formats/mapsFile.js';
import { keptPlaces } from '../../net/staffPlaces.js';
import { seededRng } from '../wind/wind.js';
import { rollInvasionReward } from './invasionRewards.js';
import { t } from '../textManager.js';

/** @type {any[]|null} */ let kept = null;
let keptFrom = -1;
/** Every city the player's maps hold: `{ name, region, px, py }`. */
export function cityEventCities() {
  const all = keptPlaces()?.all?.() ?? [];
  if (!kept || keptFrom !== all.length) {
    kept = [...all].filter((p) => p?.type === LOCATION_TYPES.TownCity && p.name).map((p) => ({ name: String(p.name), region: p.region, px: p.px, py: p.py }));
    keptFrom = all.length;
  }
  return kept;
}
/** The boss's one piece, rolled off its seed. @param {number} seed @param {{ take: (p: any) => void, say?: (text: string) => void }} o */
export function payInvasion(seed, { take, say }) {
  const item = rollInvasionReward(seededRng(seed >>> 0));
  take({ kind: 'item', item });
  say?.(t('dff.city.reward', 'The city rewards you: {item}', { item: item.name ?? '' }));
  return item;
}
