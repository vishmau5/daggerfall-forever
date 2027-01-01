// THE TOWNS' BORROWED PIECES, FROM THE PLAYER'S OWN MODS (src/formats/unity/unityPrefabs.js, src/world/townPieces.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bakePrefabs, readPieces } from '../../src/formats/unity/unityPrefabs.js';
import { PIECES_ARCHIVE, TOWN_PIECE_IDS, piecesKey, registerTownPieces, townPiecesInUse } from '../../src/world/townPieces.js';
import { customModelFor, customAliasFor } from '../../src/world/customModels.js';
import { RMBRP_HILLS, installTownStandIns } from '../../src/world/townStandIns.js';

const ptr = (id) => ({ m_FileID: 0, m_PathID: BigInt(id) }), v = (x, y, z) => ({ x, y, z });
/** A one-triangle mesh in the ground plane, facing up, as Unity 2019 lays it. */
function mesh() {
  const b = new Uint8Array(3 * 32), d = new DataView(b.buffer);
  [[0, 0, 0, 0, 0], [0, 0, 1, 0, 1], [1, 0, 0, 1, 0]].forEach(([x, y, z, u, w], i) => [x, y, z, 0, 1, 0, u, w].forEach((f, k) => d.setFloat32(i * 32 + k * 4, f, true)));
  const ch = (offset, dimension) => ({ stream: 0, offset, format: 0, dimension }), none = ch(0, 0);
  return { m_Name: 'tri', m_MeshCompression: 0, m_VertexData: { m_VertexCount: 3, m_Channels: [ch(0, 3), ch(12, 3), none, none, ch(24, 2)], m_DataSize: b }, m_IndexBuffer: new Uint8Array(new Uint16Array([0, 1, 2]).buffer), m_IndexFormat: 0,
    m_SubMeshes: [{ firstByte: 0, indexCount: 3, baseVertex: 0, topology: 0 }], m_LocalAABB: { m_Center: v(0, 0, 0), m_Extent: v(1, 1, 1) } };
}
function bundle() {
  const objs = [], put = (classId, value) => { objs.push({ classId, pathId: BigInt(objs.length + 1), read: () => value }); return objs.length; };
  const tex = put(28, { m_Name: 'cloth' }), m = put(43, mesh());
  const mat = put(21, { m_ShaderKeywords: '', m_SavedProperties: { m_TexEnvs: [{ first: '_MainTex', second: { m_Texture: ptr(tex), m_Scale: { x: 2, y: 1 }, m_Offset: { x: 0, y: 0.5 } } }], m_Floats: [], m_Colors: [{ first: '_Color', second: { r: 1, g: 0.5, b: 1 } }] } });
  const node = ({ pos = v(0, 0, 0), rot = { x: 0, y: 0, z: 0, w: 1 }, scale = v(1, 1, 1), kids = [], draws = false, on = true, extra = [] }) => {
    const parts = [], go = put(1, { m_IsActive: on, m_Component: parts }), tr = put(4, { m_GameObject: ptr(go), m_LocalPosition: pos, m_LocalRotation: rot, m_LocalScale: scale, m_Children: kids.map((k) => ptr(k.tr)) });
    parts.push({ component: ptr(tr) });
    let rend = 0;
    if (draws) { parts.push({ component: ptr(put(33, { m_Mesh: ptr(m) })) }); rend = put(23, { m_Enabled: true, m_Materials: [ptr(mat)] }); parts.push({ component: ptr(rend) }); }
    for (const e of extra) parts.push({ component: ptr(e) });
    return { go, tr, rend };
  };
  const up = node({ draws: true, pos: v(0, 3, 0), extra: [put(114, { m_Name: '', Materials: [{ Index: 0, Archive: 321, Record: 2, ApplyClimate: 1 }] })] });
  const mirrored = node({ draws: true, pos: v(5, 0, 0), scale: v(-1, 1, 1) }), off = node({ draws: true, on: false }), far = node({ draws: true });
  const root = node({ pos: v(99, 99, 99), rot: { x: 0, y: 1, z: 0, w: 0 }, scale: v(2, 2, 2), draws: true, kids: [up, mirrored, off, far], extra: [put(205, { m_LODs: [{ renderers: [] }, { renderers: [{ renderer: ptr(far.rend) }] }] })] });
  const broken = put(1, { m_IsActive: true, m_Component: [{ component: ptr(9999) }] });
  put(142, { m_Container: [{ first: 'assets/game/mods/pack/53101.prefab', second: { asset: ptr(root.go) } }, { first: 'assets/x/53102.prefab', second: { asset: ptr(broken) } }, { first: 'assets/x/77777.prefab', second: { asset: ptr(root.go) } }] });
  // bottom row red, top row blue
  const rgba = () => ({ width: 1, height: 2, data: new Uint8Array([200, 100, 0, 9, 0, 100, 200, 9]) });
  return { assets: [{ objects: objs }], textures: [{ name: 'cloth', rgba }], resource: () => null };
}

test('TOWN PIECES: a prefab is baked as the game stands it - its scale kept, its own point and turn dropped, its children in place', () => {
  const got = readPieces(bakePrefabs(bundle(), new Set([53101, 53102]), {}));
  assert.deepEqual(got.models.map((m) => m.id), [53101], 'one that cannot be read is left to the stand-in, one not asked for is left alone');
  const o = got.models[0].build(500, 7), P = (i) => [...o.positions.slice(i * 3, i * 3 + 3)];
  assert.deepEqual(o.subMeshes.map((s) => [s.textureArchive, s.textureRecord, s.primitiveCount]), [[500, 7, 2], [321, 2, 1]], 'the mod\'s picture, and the classic one its component names; the hidden and the far level are not drawn');
  assert.deepEqual([P(0), P(1), P(2)], [[0, 0, 0], [0, 0, 2], [2, 0, 0]]);
  assert.deepEqual([P(3), P(5)], [[10, 0, 0], [8, 0, 0]], 'the mirrored child'); assert.deepEqual(P(6), [0, 6, 0]);
  for (let i = 0; i < o.indices.length; i += 3) {   // every face looks up, the mirrored one too
    const [a, b, c] = [0, 1, 2].map((k) => P(o.indices[i + k])), y = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    assert.ok(y > 0); assert.equal(o.normals[o.indices[i] * 3 + 1], 1);
  }
  assert.deepEqual([...o.uvs.slice(0, 6)], [0, 0.5, 0, 1.5, 2, 0.5], 'the material\'s tiling');
  assert.deepEqual([...got.textures[0].data()], [0, 50, 200, 255, 200, 50, 0, 255], 'top row first, in the material\'s colour');
  assert.equal(readPieces(new Uint8Array([1, 2, 3])), null); assert.equal(bakePrefabs(bundle(), new Set([1]), {}), null);
});
test('TOWN PIECES: the real piece answers over the stand-in while its mod is on, and the stand-in comes back', async () => {
  installTownStandIns();
  const packed = bakePrefabs(bundle(), new Set(TOWN_PIECE_IDS), {}), own = customModelFor(53101), key = piecesKey('dfmod/rmb resource pack.dfmod');
  assert.equal(key, 'dfmod-pieces/rmb resource pack.dfmod.pieces');
  assert.equal(await registerTownPieces(['dfmod/x', key, 'dfmod-pieces/bad.dfmod.pieces'], async (k) => (k === key ? packed : new Uint8Array(3))), 1);
  assert.notEqual(customModelFor(53101), own); assert.equal(customModelFor(53101).subMeshes[0].textureArchive, PIECES_ARCHIVE); assert.equal(townPiecesInUse(), 1);
  assert.equal(await registerTownPieces([key], async () => packed, (m) => m !== 'dfmod/rmb resource pack.dfmod'), 0);
  assert.equal(customModelFor(53101), own); assert.ok(customAliasFor(42069), 'the beds are Daggerfall\'s own');
});
test('TOWN PIECES: the hills stay the game\'s, whose shape the houses are seated on; a removal takes the pieces too', () => {
  for (const id of Object.keys(RMBRP_HILLS)) assert.ok(!TOWN_PIECE_IDS.includes(Number(id)));
  for (const id of [53210, 69420, 79010, 53101, 53140, 45110]) assert.ok(TOWN_PIECE_IDS.includes(id), String(id));
  const d = readFileSync('src/scenes/dataSource.js', 'utf8');
  assert.match(d.slice(d.indexOf('function removeStoredDfmod'), d.indexOf('function clearStoredDfmods')), /piecesKey\(key\)/);
  assert.match(d.slice(d.indexOf('function clearStoredTexturePack')), /!n\.startsWith\('dfmod-pieces\/'\)/);
});
