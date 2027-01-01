// Daggerfall Ultimate - WORLD OF DAGGERFALL PROJECT 0.4.0's OWN MODELS (rocks, mountains, bridges), part 1b.
// vendor/wod-models/models.json + models.bin: the mod's 118 Unity prefabs baked by the packer (/home/claude/wod04/models.mjs)
// into the port's model shape (metres, Unity's frame), ids 990000 up, each submesh on a picture: the WODRocksMaterials
// woodlands set - classic 302.3 for the rocks, which the hosts swap for climate and season like any terrain picture -
// or the 2000-2005 mountain sets and the prefabs' own, shipped beside as PNGs (capped at 512 for the phone).
import MODELS_JSON from '../../../vendor/wod-models/models.json' with { type: 'json' };
import { registerCustomModel } from '../customModels.js';
import { addVendorTextures } from '../../systems/textureReplacement.js';
import { registerPortBlock } from '../../formats/worldData/worldDataReplacement.js';   // part 1c: the mod's own RMB blocks

const IN_BROWSER = typeof window !== 'undefined';
const BIN_URL = IN_BROWSER ? Object.values(import.meta.glob('../../../vendor/wod-models/models.bin', { eager: true, query: '?url', import: 'default' }))[0] : null;
const RMB_URLS = IN_BROWSER ? import.meta.glob('../../../vendor/wod-rmb/*.json', { eager: true, query: '?url', import: 'default' }) : {};
/** Part 1c: the mod's 22 RMB blocks (its farms, banks, alchemists, docks), renamed WODB_<name> so Daggerfall's own blocks
 *  of the same names stand untouched in the towns, served as port blocks at fixed indices 950000 up. */
export const WOD_RMB_INDEX = 950000;
export function registerWodBlocks(entries) {
  let n = 0;
  [...entries].sort((a, b) => (a[0] < b[0] ? -1 : 1)).forEach(([name, json], k) => {
    if (registerPortBlock(name, json, WOD_RMB_INDEX + k)) n++;
  });
  return n;
}
const TEX_URLS = IN_BROWSER ? import.meta.glob('../../../vendor/wod-models/tex/*.png', { eager: true, query: '?url', import: 'default' }) : {};
export const WOD_MODEL_BASE = 990000;
export const isWodModel = (id) => Number(id) >= WOD_MODEL_BASE && Number(id) < WOD_MODEL_BASE + 10000;

/** Register every model from the packed bytes - pure over (json, bytes), the tests feed it off the disk. */
export function registerWodModels(json, bin, isOn = () => true) {
  const buf = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength);
  for (const m of json.models) {
    const nv = m.verts, ni = m.tris * 3;
    let o = m.off;
    const take = (Ctor, n) => {
      const a = new Ctor(buf, o, n);
      o += n * Ctor.BYTES_PER_ELEMENT;
      return a;
    };
    const positions = take(Float32Array, nv * 3), normals = take(Float32Array, nv * 3), uvs = take(Float32Array, nv * 2), indices = take(Uint32Array, ni);
    registerCustomModel(m.id, () => ({
      positions: new Float32Array(positions), normals: new Float32Array(normals), uvs: new Float32Array(uvs), indices: new Uint32Array(indices),
      subMeshes: m.subMeshes.map((s) => ({ ...s })), doors: [],
    }), isOn);
  }
  return json.models.length;
}

let _loading = null;
/** Once a page: the bytes fetched, the models and their pictures registered. */
export function loadWodModels(isOn = () => true) {
  if (!IN_BROWSER || !BIN_URL) return Promise.resolve(0);
  _loading ??= (async () => {
    addVendorTextures(MODELS_JSON.textures.map((t) => {
      const url = Object.entries(TEX_URLS).find(([p]) => p.endsWith('/' + t.file))?.[1];
      return { archive: t.archive, record: t.record, frame: 0, fileName: t.file, standIn: true, gate: isOn,
        load: async () => {
          const r = await fetch(url);
          if (!r.ok) throw new Error(`${t.file}: ${r.status}`);
          return new Uint8Array(await r.arrayBuffer());
        } };
    }));
    const blocks = await Promise.all(Object.entries(RMB_URLS).map(async ([p, url]) => {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`${p}: ${r.status}`);
      return [p.split('/').pop().replace(/\.json$/, ''), await r.json()];
    }));
    registerWodBlocks(blocks);
    const r = await fetch(BIN_URL);
    if (!r.ok) throw new Error(`wod models: ${r.status}`);
    return registerWodModels(MODELS_JSON, new Uint8Array(await r.arrayBuffer()), isOn);
  })().catch((e) => {
    console.warn('[wod] models did not load', e);
    _loading = null;
    return 0;
  });
  return _loading;
}
