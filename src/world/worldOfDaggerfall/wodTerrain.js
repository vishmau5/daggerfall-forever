// Daggerfall Ultimate - WORLD OF DAGGERFALL - TERRAIN, THE LITE MAP (part 3, the user's choice over the full generator).
// The mod's hand-made base heightmap - coastlines, rivers, valleys, land heights; daggerfall_deriv_map's blue channel,
// InterestingTerrains' loResBaseHeight, sampled at every map pixel (/home/claude/wod04/terrain.mjs) - takes WOODS.WLD's
// place as the world mounts, before the location smoothing and before the terrain worker copies the bytes, so every
// reader (the kernels, roads, water, the far ring) stands on the one ground. The mod's mountain generator (16 + 12
// octaves a sample, a graphics-card job on PC) is not run: the game's own landforms add the relief. Behind World of
// Daggerfall's switch and its own `Terrain` key.
import { modSetting } from '../../systems/modSettings.js';

const IN_BROWSER = typeof window !== 'undefined';
const HEIGHTS_URL = IN_BROWSER ? Object.values(import.meta.glob('../../../vendor/wod-terrain/woods-heights.bin', { eager: true, query: '?url', import: 'default' }))[0] : null;
export const wodTerrainOn = () => {
  try {
    return !!modSetting('world-of-daggerfall', 'Enabled') && modSetting('world-of-daggerfall', 'Terrain') !== false;
  } catch {
    return false;
  }
};

/** Lay the map over a WoodsFile's heightmap (pure over the bytes; the tests hand them in). Answers whether it did. */
export function layWodHeights(woods, bytes) {
  if (!woods?.heightMapBuffer || !bytes || bytes.length !== woods.heightMapBuffer.length) return false;
  woods.heightMapBuffer.set(bytes);
  return true;
}

/** The world's mount: fetch the map and lay it, or leave WOODS.WLD's heights where anything fails. */
export async function applyWodTerrain(woods) {
  if (!IN_BROWSER || !HEIGHTS_URL || !wodTerrainOn()) return false;
  try {
    const r = await fetch(HEIGHTS_URL);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const ok = layWodHeights(woods, new Uint8Array(await r.arrayBuffer()));
    if (ok) console.log('[wod] World of Daggerfall terrain laid over WOODS.WLD');
    return ok;
  } catch (e) {
    console.warn('[wod] terrain map did not load - the classic heights stand', e);
    return false;
  }
}
