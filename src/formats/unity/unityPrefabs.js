// THE NUMBERED 3D PIECES OF A MOD THE PLAYER ATTACHED (Daggerfall Ultimate).
//
// Daggerfall Unity draws a block's model N as the prefab `N.prefab` of a loaded mod (MeshReplacement.ImportCustomGameobject:
// the prefab stood at the placement's point and turn, its own scale kept). This bakes such prefabs out of an opened bundle
// into the port's model shape - metres, Unity's frame, one submesh a picture - and packs them small beside the bundle, so a
// boot never opens it. Nothing of a mod is in the game: these are read on the player's device, out of the player's file.
//
// A prefab's picture is its material's `_MainTex`, or the classic (archive, record) its RuntimeMaterials component names.
import { decodeMesh } from './unityMesh.js';

const C = Object.freeze({ GameObject: 1, Transform: 4, Material: 21, MeshRenderer: 23, MeshFilter: 33, Mesh: 43, MonoBehaviour: 114, AssetBundle: 142, LODGroup: 205 });
/** A piece heavier than this keeps the game's own stand-in. */
export const PIECE_TRIS_MAX = 30000;

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
/** Row-major 3x4: a transform's position, rotation (x, y, z, w) and scale. */
function trs(p, q, s) {
  const { x, y, z, w } = q;
  return [
    (1 - 2 * (y * y + z * z)) * s.x, 2 * (x * y - z * w) * s.y, 2 * (x * z + y * w) * s.z, p.x,
    2 * (x * y + z * w) * s.x, (1 - 2 * (x * x + z * z)) * s.y, 2 * (y * z - x * w) * s.z, p.y,
    2 * (x * z - y * w) * s.x, 2 * (y * z + x * w) * s.y, (1 - 2 * (x * x + y * y)) * s.z, p.z,
  ]; // prettier-ignore
}
function mul(a, b) {
  const o = new Array(12);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 4; c++)
      o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0);
  return o;
}
const det = (m) => m[0] * (m[5] * m[10] - m[6] * m[9]) - m[1] * (m[4] * m[10] - m[6] * m[8]) + m[2] * (m[4] * m[9] - m[5] * m[8]);
/** The direction a normal takes under `m`: its cofactors, which a stretched piece needs. */
const cof = (m) => [
  m[5] * m[10] - m[6] * m[9], m[6] * m[8] - m[4] * m[10], m[4] * m[9] - m[5] * m[8],
  m[2] * m[9] - m[1] * m[10], m[0] * m[10] - m[2] * m[8], m[1] * m[8] - m[0] * m[9],
  m[1] * m[6] - m[2] * m[5], m[2] * m[4] - m[0] * m[6], m[0] * m[5] - m[1] * m[4],
]; // prettier-ignore

/** The materials a RuntimeMaterials component names: material index -> [archive, record]. Its list is found by its shape. */
export function runtimeMaterials(v) {
  const out = new Map();
  for (const list of Object.values(v ?? {})) {
    if (!Array.isArray(list)) continue;
    list.forEach((m, i) => {
      if (m && typeof m === 'object' && Number.isInteger(m.Archive) && Number.isInteger(m.Record))
        out.set(Number.isInteger(m.Index) ? m.Index : i, [m.Archive, m.Record]);
    });
  }
  return out;
}

/** The bundle's objects by pointer. A pointer out of the file (Unity's own cube) answers null. */
function sceneOf(asset) {
  const by = new Map(asset.objects.map((o) => [String(o.pathId), o])), kept = new Map();
  return (ptr) => {
    if (!ptr || ptr.m_FileID) return null;
    const k = String(ptr.m_PathID), o = by.get(k);
    if (!o) return null;
    if (!kept.has(k)) kept.set(k, { classId: o.classId, k, v: o.read() });
    return kept.get(k);
  };
}
const nameOf = (x) => (typeof x === 'string' ? x : (x?.name ?? ''));

/** One prefab baked: { groups: [{ tex, positions, normals, uvs, indices }] }, or null when nothing in it draws. */
function bakeOne(get, rootPtr, picture, resource) {
  const groups = new Map();
  let tris = 0;
  const parts = (go) => (go.v.m_Component ?? []).map((c) => get(c.component ?? c.second)).filter(Boolean);
  const hidden = new Set(); // the renderers of a LODGroup's lesser levels
  const each = (go, at, root) => {
    if (!go || (!root && !go.v.m_IsActive)) return;
    const comps = parts(go), tr = comps.find((c) => c.classId === C.Transform);
    if (!tr) return;
    const { m_LocalPosition: p, m_LocalRotation: q, m_LocalScale: s } = tr.v;
    // the placement gives the root its point and its turn; its scale is the prefab's
    const m = root ? trs({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, s) : mul(at, trs(p, q, s));
    for (const c of comps) if (c.classId === C.LODGroup) (c.v.m_LODs ?? []).slice(1).forEach((l) => (l.renderers ?? []).forEach((r) => hidden.add(String((r.renderer ?? r).m_PathID))));
    const filter = comps.find((c) => c.classId === C.MeshFilter), rend = comps.find((c) => c.classId === C.MeshRenderer);
    const mesh = filter && rend && rend.v.m_Enabled !== false && !hidden.has(rend.k) ? get(filter.v.m_Mesh) : null;
    if (mesh?.classId === C.Mesh) add(decodeMesh(mesh.v, resource), m, rend.v.m_Materials ?? [], comps);
    for (const ch of tr.v.m_Children ?? []) each(get(get(ch)?.v.m_GameObject), m, false);
  };
  const add = (mesh, m, mats, comps) => {
    const pos = mesh.channels.position, nor = mesh.channels.normal, uv = mesh.channels.uv0;
    if (!pos) return;
    const own = new Map();
    for (const c of comps) if (c.classId === C.MonoBehaviour) for (const [i, t] of runtimeMaterials(c.v)) own.set(i, t);
    const flip = det(m) < 0, k = cof(m), sign = flip ? -1 : 1;
    mesh.submeshes.forEach((sm, si) => {
      const mi = Math.min(si, Math.max(mats.length, own.size) - 1), look = own.get(mi) ? { classic: own.get(mi) } : picture(get(mats[mi]));
      if (!look) return;
      const key = look.classic ? `c${look.classic.join('_')}` : `t${look.tex}`;
      let g = groups.get(key);
      if (!g) groups.set(key, (g = { look, positions: [], normals: [], uvs: [], indices: [] }));
      const st = look.st ?? [1, 1, 0, 0], at = new Map();
      const vert = (i) => {
        if (at.has(i)) return at.get(i);
        const n = g.positions.length / 3, d = pos.dim, x = pos.data[i * d], y = pos.data[i * d + 1], z = pos.data[i * d + 2];
        g.positions.push(m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]);
        const e = nor?.dim, a = e ? nor.data[i * e] : 0, b = e ? nor.data[i * e + 1] : 1, c = e ? nor.data[i * e + 2] : 0;
        const nx = (k[0] * a + k[1] * b + k[2] * c) * sign, ny = (k[3] * a + k[4] * b + k[5] * c) * sign, nz = (k[6] * a + k[7] * b + k[8] * c) * sign, l = Math.hypot(nx, ny, nz) || 1;
        g.normals.push(nx / l, ny / l, nz / l);
        g.uvs.push((uv ? uv.data[i * uv.dim] : 0) * st[0] + st[2], (uv ? uv.data[i * uv.dim + 1] : 0) * st[1] + st[3]);
        at.set(i, n);
        return n;
      };
      for (let i = sm.start; i + 2 < sm.start + sm.count; i += 3) {
        const [a, b, c] = [0, 1, 2].map((d) => vert(mesh.indices[i + d] + sm.baseVertex));
        g.indices.push(a, flip ? c : b, flip ? b : c);
        tris++;
      }
    });
  };
  each(get(rootPtr), IDENTITY, true);
  return tris > 0 && tris <= PIECE_TRIS_MAX ? { groups: [...groups.values()], tris } : null;
}

/** Bake every prefab named by a number in `wanted`; answers the packed bytes (readPieces undoes it), or null for none.
 *  A piece that cannot be read is left out, so the game's own stands there. */
export function bakePrefabs(bundle, wanted, { maxSize = 256 } = {}) {
  const models = [], textures = [], chunks = [];
  let size = 0;
  const put = (arr) => {
    const b = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength), at = size;
    chunks.push([at, b]);
    size += (b.length + 3) & ~3;
    return at;
  };
  const texOf = new Map(bundle.textures.map((t) => [t.name, t]));
  for (const asset of bundle.assets) {
    const get = sceneOf(asset), looks = new Map(), prefabs = new Map();
    for (const o of asset.objects) {
      if (o.classId !== C.AssetBundle) continue;
      for (const e of o.read().m_Container ?? []) {
        const id = Number(/(?:^|\/)(\d+)\.prefab$/i.exec(e.first)?.[1]);
        if (wanted.has(id)) prefabs.set(id, e.second.asset);
      }
    }
    /** A material's picture: { tex, st }, `tex` its place in `textures`; one with no picture wears its colour. */
    const picture = (mat) => {
      if (mat?.classId !== C.Material) return null;
      if (looks.has(mat.k)) return looks.get(mat.k);
      const sp = mat.v.m_SavedProperties ?? {}, env = (sp.m_TexEnvs ?? []).find((e) => nameOf(e.first) === '_MainTex')?.second;
      const col = (sp.m_Colors ?? []).find((e) => nameOf(e.first) === '_Color')?.second ?? { r: 1, g: 1, b: 1 };
      const mode = (sp.m_Floats ?? []).find((e) => nameOf(e.first) === '_Mode')?.second ?? 0;
      const cutout = mode >= 1 || /_ALPHATEST_ON/.test(String(mat.v.m_ShaderKeywords ?? ''));
      const t = env ? get(env.m_Texture) : null, src = t ? texOf.get(t.v.m_Name) : null;
      let img = src ? src.rgba({ maxSize }) : { width: 4, height: 4, data: new Uint8Array(64).fill(255) };
      const tint = [col.r, col.g, col.b].map((x) => (Number.isFinite(Number(x)) ? Math.min(1, Math.max(0, Number(x))) : 1));
      const { width: w, height: h } = img, out = new Uint8Array(w * h * 4); // top row first, as the texture door takes it
      for (let y = 0; y < h; y++) {
        for (let i = 0; i < w; i++) {
          const a = ((h - 1 - y) * w + i) * 4, b = (y * w + i) * 4;
          for (let c = 0; c < 3; c++) out[b + c] = Math.round(img.data[a + c] * tint[c]);
          out[b + 3] = cutout ? img.data[a + 3] : 255;
        }
      }
      const look = { tex: textures.length, st: env ? [env.m_Scale?.x ?? 1, env.m_Scale?.y ?? 1, env.m_Offset?.x ?? 0, env.m_Offset?.y ?? 0] : [1, 1, 0, 0] };
      textures.push({ w, h, cutout, at: put(out) });
      img = null;
      looks.set(mat.k, look);
      return look;
    };
    for (const [id, ptr] of prefabs) {
      if (models.some((m) => m.id === id)) continue;
      try {
        const baked = bakeOne(get, ptr, picture, bundle.resource);
        if (!baked) continue;
        models.push({ id, tris: baked.tris, groups: baked.groups.map((g) => ({
          ...(g.look.classic ? { classic: g.look.classic } : { tex: g.look.tex }), nv: g.positions.length / 3, ni: g.indices.length,
          p: put(new Float32Array(g.positions)), n: put(new Float32Array(g.normals)), u: put(new Float32Array(g.uvs)), i: put(new Uint32Array(g.indices)),
        })) }); // prettier-ignore
      } catch (e) {
        console.warn(`[pieces] ${id}:`, e?.message ?? e);
      }
    }
  }
  if (!models.length) return null;
  const head = new TextEncoder().encode(JSON.stringify({ v: 1, models, textures })), base = (8 + head.length + 3) & ~3;
  const out = new Uint8Array(base + size), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x43455044, true); // 'DPEC'
  dv.setUint32(4, head.length, true);
  out.set(head, 8);
  for (const [at, b] of chunks) out.set(b, base + at);
  return out;
}

/** The packed pieces opened: { models: [{ id, build(archive, first) }], textures: [{ width, height, cutout, data() }] }, or null. */
export function readPieces(bytes) {
  if (!bytes || bytes.byteLength < 8) return null;
  const buf = bytes.byteOffset % 4 ? bytes.slice().buffer : bytes.buffer, off = bytes.byteOffset % 4 ? 0 : bytes.byteOffset, dv = new DataView(buf, off, bytes.byteLength);
  if (dv.getUint32(0, true) !== 0x43455044) return null;
  const n = dv.getUint32(4, true);
  if (8 + n > bytes.byteLength) return null;
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, off + 8, n)));
  if (head.v !== 1) return null;
  const base = off + ((8 + n + 3) & ~3);
  return {
    textures: head.textures.map((t) => ({ width: t.w, height: t.h, cutout: t.cutout, data: () => new Uint8Array(buf, base + t.at, t.w * t.h * 4).slice() })),
    models: head.models.map((m) => ({
      id: m.id,
      /** The port's model: the mod's own pictures are `archive`'s records from `first` on. */
      build(archive, first) {
        const nv = m.groups.reduce((s, g) => s + g.nv, 0), ni = m.groups.reduce((s, g) => s + g.ni, 0);
        const o = { positions: new Float32Array(nv * 3), normals: new Float32Array(nv * 3), uvs: new Float32Array(nv * 2), indices: new Uint32Array(ni), subMeshes: [], doors: [] };
        let v = 0, i = 0;
        for (const g of m.groups) {
          o.positions.set(new Float32Array(buf, base + g.p, g.nv * 3), v * 3);
          o.normals.set(new Float32Array(buf, base + g.n, g.nv * 3), v * 3);
          o.uvs.set(new Float32Array(buf, base + g.u, g.nv * 2), v * 2);
          const idx = new Uint32Array(buf, base + g.i, g.ni);
          for (let k = 0; k < g.ni; k++) o.indices[i + k] = idx[k] + v;
          o.subMeshes.push({ textureArchive: g.classic ? g.classic[0] : archive, textureRecord: g.classic ? g.classic[1] : first + g.tex, startIndex: i, primitiveCount: g.ni / 3 });
          v += g.nv;
          i += g.ni;
        }
        return o;
      },
    })),
  };
}
