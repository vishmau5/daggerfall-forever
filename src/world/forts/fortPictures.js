// @ts-check
// dff-bunnyfall kit: the pictures a fort's own mesh wears, onto the GPU before the pixel's batch draws. Daggerfall
// Forever uploads a classic model's pictures with the model; a mesh made in code (the fort's walls and towers) has
// nobody to carry them, so without this its walls would draw only where a classic model in the pixel used the same
// picture. After Bunnyfall's src/world/staticPictures.js (Killbow/bunnyfall, AGPL-3.0).
/**
 * @param {any[]} meshes the fort's own meshes (positions, subMeshes with textureArchive / textureRecord)
 * @param {{ getTexture: (archive: number) => Promise<any>, uploadRecord: Function, has: (key: string) => boolean }} pipe
 * @returns {Promise<number>} pictures uploaded
 */
export async function uploadFortPictures(meshes, { getTexture, uploadRecord, has }) {
  const seen = new Set();
  let n = 0;
  for (const mesh of meshes) for (const sm of mesh?.subMeshes ?? []) {
    const archive = sm.textureArchive, record = sm.textureRecord;
    if (!Number.isFinite(archive) || !Number.isFinite(record)) continue;
    const key = `${archive}_${record}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (has(key)) continue;
    const t = await getTexture(archive).catch(() => null);
    if (!t || (Number.isFinite(t.recordCount) && record >= t.recordCount)) continue;
    uploadRecord(archive, record, { opaque: true });
    n++;
  }
  return n;
}
