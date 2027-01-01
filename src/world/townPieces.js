// @ts-check
// THE TOWNS' BORROWED PIECES, FROM THE PLAYER'S OWN MODS (Daggerfall Ultimate). Beautiful Villages and Beautiful Cities place
// models of other authors' mods - the RMB Resource Pack, Daggerfall Expanded Textures, Rosy's Resources, New Paintings - which
// this game does not carry: its own stand-ins stand there (townStandIns.js). A player who attaches those mods' .dfmod files
// has the real pieces: read once at the attach (formats/unity/unityPrefabs.js), kept on the device beside the file.
import { readPieces } from '../formats/unity/unityPrefabs.js';
import { clearModCustomModelsForMod, registerModCustomModel } from './customModels.js';
import { addVendorTextures } from '../systems/textureReplacement.js';
import { ROSYS_PIECES, RMBRP_HILLS, RMBRP_PIECES, TOWN_PAINTINGS, CITY_WALL_PIECE } from './townStandIns.js';
import { DET_MODELS, DET_TOWN_MODELS } from './detStandIns.js';

export const PIECES_PREFIX = 'dfmod-pieces/', PIECES_ARCHIVE = 41900;
export const piecesKey = (/** @type {string} */ storeKey) => `${PIECES_PREFIX}${String(storeKey).slice('dfmod/'.length)}.pieces`;
/** Every borrowed model there is a stand-in for. The hills stay the game's own: the houses on them are seated on its shape
 *  (townStandIns.js blockHillSeat), which was measured off the pack's. */
export const TOWN_PIECE_IDS = Object.freeze([...new Set([...Object.keys(ROSYS_PIECES), ...Object.keys(TOWN_PAINTINGS), ...Object.keys(RMBRP_PIECES), ...Object.keys(DET_MODELS), ...Object.keys(DET_TOWN_MODELS), CITY_WALL_PIECE].map(Number))]
  .filter((id) => id >= 10000 && !(id in RMBRP_HILLS)).sort((a, b) => a - b));

const _on = /** @type {Set<number>} */ (new Set()), _mods = /** @type {Set<string>} */ (new Set());
export const townPiecesInUse = () => _on.size;
/** The kept pieces registered, over the stand-ins. `files` the store's keys, `load(key)` a key's bytes, `on(modKey)` whether
 *  that mod is switched on. A model already built stays until the next start. @returns {Promise<number>} */
export async function registerTownPieces(/** @type {string[]} */ files, /** @type {(k: string) => Promise<Uint8Array|null>} */ load, /** @type {(k: string) => boolean} */ on = () => true) {
  for (const id of _mods) clearModCustomModelsForMod(id, { origin: 'plugin' });
  _mods.clear(); _on.clear();
  let first = 0;
  for (const key of files.filter((k) => k.startsWith(PIECES_PREFIX)).sort()) {
    const mod = `dfmod/${key.slice(PIECES_PREFIX.length).replace(/\.pieces$/, '')}`;
    if (!on(mod)) continue;
    try {
      const bytes = await load(key), set = bytes ? readPieces(bytes) : null;
      if (!set) continue;
      const from = first;
      addVendorTextures(set.textures.map((t, k) => ({ archive: PIECES_ARCHIVE, record: from + k, frame: 0, fileName: `${mod}#${k}`, standIn: true, cutout: t.cutout, build: async () => ({ width: t.width, height: t.height, data: t.data() }) })));
      first += set.textures.length;
      for (const m of set.models) if (registerModCustomModel(`pieces:${mod}`, m.id, () => m.build(PIECES_ARCHIVE, from), { climateFree: false })) _on.add(m.id);
      _mods.add(`pieces:${mod}`);
    } catch (e) { console.warn('[pieces]', mod, /** @type {any} */ (e)?.message ?? e); }
  }
  return _on.size;
}
