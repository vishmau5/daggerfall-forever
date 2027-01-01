// @ts-check
// OLD PLACES: put on the world-data door (scenes/modWorldData.js, before the first region is read). Each set's switch is read once for the
// game, for a place must not come or go under the player's feet; on a public server, whose map is the server's, none of it stands.
import { registerLocationEdit, registerPlaceMaker, boundWorldDataBlocks } from '../../formats/worldData/worldDataReplacement.js';
import { getPref } from '../../systems/uiPrefs.js';
import { ownWorld } from '../../systems/online/ownWorld.js';
import { lateBuildings, placesFor } from './oldPlacesMake.js';
import { registerOldWalls, sourceOfBlock, walledBlock } from './oldWalls.js';

export const OLD_PLACE_PREFS = Object.freeze({ betony: 'placesBetony', oldTowns: 'placesOldTowns', strongholds: 'placesStrongholds' });
/** Castle Llugwych, in Ykalon: the castle of a main quest. Its door and its halls are as they were. */
export const isLlugwych = (/** @type {any} */ loc) => loc?.name === 'Castle Llugwych' && loc.regionIndex === 40;
let installed = false;
export function installOldPlaces() {
  if (installed) return;
  installed = true;
  const mine = ownWorld(), wants = Object.fromEntries(Object.entries(OLD_PLACE_PREFS).map(([set, key]) => [set, mine && getPref(key) !== false]));
  registerOldWalls();
  registerPlaceMaker((region, dfRegion, maps) => placesFor(region, dfRegion, maps, boundWorldDataBlocks(), { on: (set) => wants[set] === true, wrap: (name) => walledBlock(name, 'sanctuary') }),
    (loc) => lateBuildings(loc, boundWorldDataBlocks(), sourceOfBlock));
  registerLocationEdit((/** @type {any} */ loc) => {
    if (!wants.strongholds || !isLlugwych(loc)) return;
    const ed = loc.exterior?.exteriorData;
    if (ed?.width !== 1 || ed.height !== 1 || ed.blockNames?.length !== 1 || ed.blockNames[0].startsWith('OLD')) return;
    const walled = walledBlock(ed.blockNames[0], 'castle');
    if (walled) ed.blockNames = [walled];
  });
}
