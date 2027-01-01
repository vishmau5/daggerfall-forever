// CSA-A (2026-09-27): A UNITY MESH (class 43) AS PLAIN DATA - Unity 2019's VertexData, channels laid in streams, each stream
// 16-byte aligned, a channel's format and dimension packed in one byte; or, for a big mesh, the same bytes in the `.resS`.
// Moved out of tools/lib/unityScene.mjs so the game can read the prefabs of a mod the player attached (unityPrefabs.js).

/** VertexFormat (2019.x): Float, Float16, UNorm8, SNorm8, UNorm16, SNorm16, UInt8, SInt8, UInt16, SInt16, UInt32, SInt32. */
const FORMAT_SIZE = [4, 2, 1, 1, 2, 2, 1, 1, 2, 2, 4, 4];
/** The 14 channels of 2019's VertexData, in order. */
export const MESH_CHANNELS = Object.freeze([
  'position',
  'normal',
  'tangent',
  'color',
  'uv0',
  'uv1',
  'uv2',
  'uv3',
  'uv4',
  'uv5',
  'uv6',
  'uv7',
  'blendWeight',
  'blendIndices',
]);

const half = (h) => {
  const s = h & 0x8000 ? -1 : 1,
    e = (h >> 10) & 31,
    f = h & 1023;
  if (e === 0) return s * f * 2 ** -24;
  if (e === 31) return f ? NaN : s * Infinity;
  return s * (1 + f / 1024) * 2 ** (e - 15);
};

/**
 * A Mesh's vertex channels, index buffer and submeshes.
 * @returns {{ name:string, vertexCount:number, channels: Object<string,{dim:number,format:number,data:Float32Array|Int32Array}>,
 *   indices: Uint16Array|Uint32Array, submeshes: {start:number,count:number,baseVertex:number,topology:number}[],
 *   bindPoses:number[][], boneNameHashes:number[], rootBoneNameHash:number, aabb:{center:number[],extent:number[]} }}
 */
export function decodeMesh(m, resource) {
  const vd = m.m_VertexData;
  const n = vd.m_VertexCount;
  let data = vd.m_DataSize;
  if ((!data || !data.length) && m.m_StreamData?.size)
    data = resource(m.m_StreamData.path, Number(m.m_StreamData.offset), Number(m.m_StreamData.size));
  if (m.m_MeshCompression)
    throw new Error(`${m.m_Name}: a compressed mesh (${m.m_MeshCompression}) - this reader takes raw vertex data`);
  const chans = vd.m_Channels ?? [];
  const streamCount = chans.length ? 1 + Math.max(...chans.map((c) => c.stream)) : 0;
  const streams = [];
  let offset = 0;
  for (let s = 0; s < streamCount; s++) {
    let stride = 0;
    for (const c of chans)
      if (c.stream === s && (c.dimension & 0xf) > 0) stride += (c.dimension & 0xf) * FORMAT_SIZE[c.format];
    streams.push({ offset, stride });
    offset += n * stride;
    offset = (offset + 15) & ~15;
  }
  if (!data || offset > data.length + 15)
    throw new Error(`${m.m_Name}: the streams need ${offset} bytes, the vertex data has ${data?.length ?? 0}`);
  const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const channels = {};
  chans.forEach((c, ci) => {
    const dim = c.dimension & 0xf;
    if (!dim) return;
    const st = streams[c.stream];
    const integer = c.format >= 6;
    const arr = integer ? new Int32Array(n * dim) : new Float32Array(n * dim);
    for (let v = 0; v < n; v++) {
      for (let d = 0; d < dim; d++) {
        const p = st.offset + c.offset + st.stride * v + d * FORMAT_SIZE[c.format];
        let x;
        switch (c.format) {
          case 0:
            x = dv.getFloat32(p, true);
            break;
          case 1:
            x = half(dv.getUint16(p, true));
            break;
          case 2:
            x = dv.getUint8(p) / 255;
            break;
          case 3:
            x = Math.max(dv.getInt8(p) / 127, -1);
            break;
          case 4:
            x = dv.getUint16(p, true) / 65535;
            break;
          case 5:
            x = Math.max(dv.getInt16(p, true) / 32767, -1);
            break;
          case 6:
            x = dv.getUint8(p);
            break;
          case 7:
            x = dv.getInt8(p);
            break;
          case 8:
            x = dv.getUint16(p, true);
            break;
          case 9:
            x = dv.getInt16(p, true);
            break;
          case 10:
            x = dv.getUint32(p, true);
            break;
          case 11:
            x = dv.getInt32(p, true);
            break;
          default:
            throw new Error(`${m.m_Name}: vertex format ${c.format}`);
        }
        arr[v * dim + d] = x;
      }
    }
    channels[MESH_CHANNELS[ci]] = { dim, format: c.format, data: arr };
  });
  const ib = m.m_IndexBuffer;
  const is32 = m.m_IndexFormat === 1;
  const idv = new DataView(ib.buffer, ib.byteOffset, ib.byteLength);
  const indices = is32 ? new Uint32Array(ib.length / 4) : new Uint16Array(ib.length / 2);
  for (let i = 0; i < indices.length; i++) indices[i] = is32 ? idv.getUint32(i * 4, true) : idv.getUint16(i * 2, true);
  const submeshes = m.m_SubMeshes.map((s) => ({
    start: s.firstByte / (is32 ? 4 : 2),
    count: s.indexCount,
    baseVertex: s.baseVertex,
    topology: s.topology,
  }));
  for (const s of submeshes) {
    if (s.topology !== 0) throw new Error(`${m.m_Name}: submesh topology ${s.topology} (this reader takes triangles)`);
    if (s.start < 0 || s.start + s.count > indices.length)
      throw new Error(`${m.m_Name}: submesh index range [${s.start}, ${s.start + s.count}) exceeds ${indices.length}`);
    for (let i = s.start; i < s.start + s.count; i++)
      if (indices[i] + s.baseVertex >= n) throw new Error(`${m.m_Name}: an index past its ${n} vertices`);
  }
  const v3 = (p) => [p.x, p.y, p.z];
  return {
    name: m.m_Name,
    vertexCount: n,
    channels,
    indices,
    submeshes,
    bindPoses: (m.m_BindPose ?? []).map((b) => [
      b.e00,
      b.e01,
      b.e02,
      b.e03,
      b.e10,
      b.e11,
      b.e12,
      b.e13,
      b.e20,
      b.e21,
      b.e22,
      b.e23,
      b.e30,
      b.e31,
      b.e32,
      b.e33,
    ]),
    boneNameHashes: [...(m.m_BoneNameHashes ?? [])],
    rootBoneNameHash: m.m_RootBoneNameHash ?? 0,
    aabb: { center: v3(m.m_LocalAABB.m_Center), extent: v3(m.m_LocalAABB.m_Extent) },
  };
}
