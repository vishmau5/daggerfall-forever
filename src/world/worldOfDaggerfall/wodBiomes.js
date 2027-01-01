// Daggerfall Ultimate - WORLD OF DAGGERFALL - BIOMES (carademono), part 2: the terrain's ground tile set by climate,
// WODTerrainMaterialProvider.GetClimateInfo (github.com/drcarademono/WOD-Biomes): Subtropical stands on archive 4 and
// Desert2 on 3 the year round, the Haunted Woodlands on 304 (303 in winter), and the Mountain climate on 104 (103 in
// winter) while the player is in one of Hammerfell's regions. The four sets are the mod's own tiles, shipped as a loose
// pack in the environment-pack door (vendor/wod-biomes, public/art/wod-biomes). Behind World of Daggerfall's switch.
import { setTerrainGroundHook, SEASON } from '../climateSwaps.js';
import { REGION_NAMES } from '../../formats/mapsTables.js';
import { modSetting } from '../../systems/modSettings.js';

const HAMMERFELL = new Set(["Alik'r Desert", 'Dragontail Mountains', "Dak'fron", 'Lainlyn', 'Tigonus', 'Ephesus', 'Santaki']);
let _region = 17;
/** PlayerGPS.CurrentRegionName's index, told by the loader at every region change (WodWorld.noteRegion). */
export const setWodRegion = (r) => {
  if (Number.isInteger(r)) _region = r;
};
export const wodBiomesOn = () => {
  try {
    return !!modSetting('world-of-daggerfall', 'Enabled');
  } catch {
    return false;
  }
};

/** The mod's ground archive for a climate and season, or null to leave the game's own. */
export function wodTerrainGround(cs, season, region = _region) {
  if (!cs || !wodBiomesOn()) return null;
  const winter = season === SEASON.Winter;
  switch (cs.worldClimate) {
    case 229: return 4;                                   // Subtropical
    case 225: return 3;                                   // Desert2
    case 232: return winter ? 303 : 304;                  // Haunted Woodlands
    case 226: return HAMMERFELL.has(REGION_NAMES[region]) ? (winter ? 103 : 104) : null;   // Mountain, in Hammerfell
    default: return null;
  }
}
setTerrainGroundHook(wodTerrainGround);
