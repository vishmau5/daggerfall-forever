// Daggerfall Ultimate - WORLD OF DAGGERFALL PROJECT 0.4.0 (Location Loader) on the port's 2.0 loader.
// The 0.4.0 instances (pack v2's `ll` column) are Location Loader's, not 2.0's: CENTRED on their terrain sample (the
// prefab's half dimensions each side, LocationHelper.GetHalfDimensions), turned about Y by `rotY` degrees and scaled by
// `scale` as a whole (LocationLoader.InstantiateTopLocationPrefab), and their prefabs' flats stand no 2.0 spawners -
// the editor markers do: 199.16 an enemy of the marker's own mobile type, 199.19 a treasure (LocationLoader.cs
// SpawnDynamicObjects). Source: github.com/KABoissonneault/DFU-LocationLoader.
import { WOD_TERRAIN_SIZE_MULTI, WOD_TERRAIN_HEIGHT_MAX } from './wodLocationLoader.js';

const f32 = Math.fround;
export const WOD_PACK_COLUMNS_V2 = Object.freeze(['name', 'prefab', 'type', 'worldX', 'worldY', 'terrainX', 'terrainY', 'locationID', 'rotY', 'scale', 'sink', 'll']);
/** An explicit enemy's spawner id: 1000 + its mobile type (wodSpawner.js KIT87 arm). */
export const LL_ENEMY_BASE = 1000;

/** LocationHelper.GetDimensions / GetHalfDimensions, then the rect it flattens - null when it leaves the tile. */
export function llRect(tx, ty, prefab, rotDeg, scale, overflow = false) {
  const r = (rotDeg * Math.PI) / 180;
  let c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r));
  if (c < 0.01) c = 0;
  if (s < 0.01) s = 0;
  if (Math.abs(c - 1) < 0.01) c = 1;
  if (Math.abs(s - 1) < 0.01) s = 1;
  const w = Math.ceil(c * scale * prefab.width + s * scale * prefab.height);
  const h = Math.ceil(s * scale * prefab.width + c * scale * prefab.height);
  const hw = (w + 1) >> 1, hh = (h + 1) >> 1;
  if (tx - hw < 1 || ty - hh < 1 || tx + hw > 127 || ty + hh > 127) {
    if (!overflow) return null;
    // a type 1 (rocks, mountains) spills over the tile's edge (GetOverlappingTerrainSections): the rect is its part here
    const x0 = Math.max(1, tx - hw), y0 = Math.max(1, ty - hh), x1 = Math.min(127, tx + hw), y1 = Math.min(127, ty + hh);
    return { x: x0, y: y0, width: Math.max(0, x1 - x0), height: Math.max(0, y1 - y0) };
  }
  return { x: tx - hw, y: ty - hh, width: hw * 2, height: hh * 2 };
}

/** Quaternion.Euler(0, deg, 0). */
export const quatY = (deg) => {
  const h = (deg * Math.PI) / 360;
  return { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) };
};
const qmul = (a, b) => ({
  w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
  y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
  z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
});
/** q * v (Unity's operator*). */
export function rotate(q, v) {
  const { x, y, z, w } = q;
  const ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2];
  return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x];
}

/** The object loop for a Location Loader pick: each object turned and scaled with the instance about its centre. */
export function llPlaceObjects(pick, averageHeight, validate) {
  const { cx, cy, rot, scale } = pick.ll;
  const q = quatY(rot);
  const base = [f32(cx * WOD_TERRAIN_SIZE_MULTI), f32(averageHeight * WOD_TERRAIN_HEIGHT_MAX), f32(cy * WOD_TERRAIN_SIZE_MULTI)];
  const out = [];
  for (const obj of pick.prefab.obj) {
    if (!validate(obj.type, obj.name)) continue;
    const p = rotate(q, [obj.pos.x * scale, obj.pos.y * scale, obj.pos.z * scale]);
    const o = { ...obj, rot: qmul(q, obj.rot), scale: { x: obj.scale.x * scale, y: obj.scale.y * scale, z: obj.scale.z * scale } };
    out.push({ obj: o, pos: [f32(base[0] + p[0]), f32(base[1] + p[1]), f32(base[2] + p[2])] });
  }
  return out;
}

/** ValidateValue's type 2: an editor marker, 199.RECORD (the packer adds .ENEMY.TEAM to a Monster marker). */
/** ValidateValue's type 5: an RMB block by name. */
export const llValidRmb = (name) => /^[A-Z0-9_]+\.RMB$/i.test(String(name));
export function llValidMarker(name) {
  const a = String(name).split('.');
  return a.length >= 2 && a[0] === '199' && a.every((x) => /^-?\d+$/.test(x));
}

/** LoadObject for a Location Loader prefab: a flat stands no spawner of 2.0's; a marker stands its own. */
export function llClassify(obj, classifyObject, spawnTypes) {
  if (obj.type === 2) {
    const a = obj.name.split('.').map(Number);
    const spawners = [];
    if (a[1] === 16 && a.length >= 3) spawners.push({ spawnType: spawnTypes.Enemy, enemyID: LL_ENEMY_BASE + a[2], questID: 0 });
    if (a[1] === 19) spawners.push({ spawnType: spawnTypes.Loot, enemyID: 0, questID: 0 });
    return { kind: 'flat', archive: 199, record: a[1], visible: false, light: false, animal: false, treasure: a[1] === 19, spawners };
  }
  const c = classifyObject(obj);
  if (c.kind !== 'flat') return c;
  return { ...c, visible: c.archive !== 199, treasure: false, spawners: [] };
}

/** A type 1's ground (LocationLoader's OverlapAverageHeight, then the sink toward the lowest ground under it): the mean of
 *  the samples under its rect, lowered by `sink` of the way to their lowest. Samples are the port's (x * 129 + y). */
export function llGroundAverage(samples, rect, sink, hDim = 129) {
  let n = 0, sum = 0, lo = Infinity;
  for (let x = rect.x; x <= rect.x + rect.width; x++) for (let y = rect.y; y <= rect.y + rect.height; y++) {
    const v = samples[x * hDim + y];
    if (!Number.isFinite(v)) continue;
    sum += v;
    n++;
    if (v < lo) lo = v;
  }
  if (!n) return 0;
  const mean = sum / n;
  return Math.fround(mean - (mean - lo) * Math.max(0, Math.min(1, sink || 0)));
}

/** Part 1c: a prefab's RMB block (object type 5) stood as Daggerfall stands a block's exterior (RMBLayout): its models and
 *  flats, in the block's own frame, under the object's transform - `deps` the port's own layout (rmbLayout.js, rmbFlats.js,
 *  mat4.js). No ground plane, no doors: a block out here is scenery, as Location Loader's is. */
export function llExpandRmb(block, obj, pos, pickIndex, out, natureArchive, deps) {
  if (!block?.rmbBlock) return;
  let lay;
  try {
    lay = deps.layoutRmbBlock(block, { enhanced: true, windmills: false });
  } catch {
    return;
  }
  const M = deps.objectMatrix(pos, obj.rot, obj.scale);
  for (const m of lay.models) {
    const id = Number(m.modelIdNum ?? m.modelId);
    if (!Number.isFinite(id)) continue;
    out.models.push({ modelId: id, matrix: deps.multiply(M, m.matrix), normalMatrix: null, objectID: obj.objectID, pick: pickIndex });
  }
  let flats = [];
  try {
    flats = deps.collectBlockFlats(block, natureArchive);
  } catch {
    flats = [];
  }
  for (const f of flats) {
    if (f.editor || f.archive === 199) continue;
    const p = rotate(obj.rot, [f.x * obj.scale.x, f.y * obj.scale.y, f.z * obj.scale.z]);
    const flat = { archive: f.archive, record: f.record, base: [pos[0] + p[0], pos[1] + p[1], pos[2] + p[2]], scale: obj.scale };
    out.flats.push(flat);
    if (f.archive === 210) out.lights.push(flat);
    if (f.archive === 201) out.animals.push(flat);
  }
}
