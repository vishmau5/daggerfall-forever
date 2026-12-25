// @ts-check
// MERGE-THREAD: a pixel's static merge (staticBatch.js), off the frame. The page sends each model once and the list of its
// placements; this adds them in the page's own order through the same builder and hands the merged arrays back, moved, not copied.
import { StaticBatchBuilder } from './staticBatch.js';

/** job id -> its models, as they arrive */
const jobs = new Map();

/** The merge a job's messages describe - exported whole, so node can hold it against the page's own. @param {any} m @param {any[]} models */
export function mergeJob(m, models) {
  const glass = new Set(m.glass);
  const b = new StaticBatchBuilder({
    shadowCell: m.shadowCell,
    pieces: m.pieces,
    drawCells: m.drawCells,
    windows: glass.size ? (archive, record) => glass.has(`${archive}_${record}`) : null,
  });
  let k = 0;
  const key = () => m.keys[m.keyOf[k++]];
  for (let i = 0; i < m.count; i++) {
    const nm = m.normalAt[i];
    b.add(models[m.modelAt[i]], m.locals.subarray(i * 16, i * 16 + 16), key, nm < 0 ? null : m.normals.subarray(nm * 16, nm * 16 + 16));
  }
  const it = b._merge(true);
  let r = it.next();
  while (!r.done) r = it.next();
  return r.value;
}

/** Every buffer of a merged mesh that moves. @param {any} merged @returns {ArrayBuffer[]} */
export const mergedBuffers = (merged) =>
  merged ? [merged.positions, merged.normals, merged.uvs, merged.indices, merged.shadowIndices, merged.cellBoxes].filter(Boolean).map((a) => a.buffer) : [];

if (typeof globalThis.document === 'undefined' && typeof globalThis.postMessage === 'function') {
  globalThis.onmessage = (ev) => {
    const m = ev.data ?? {};
    try {
      if (m.t === 'model') {
        if (!jobs.has(m.id)) jobs.set(m.id, []);
        jobs.get(m.id)[m.at] = m.cpu;
      } else if (m.t === 'merge') {
        const models = jobs.get(m.id) ?? [];
        jobs.delete(m.id);
        const merged = mergeJob(m, models);
        globalThis.postMessage({ id: m.id, merged }, /** @type {any} */ (mergedBuffers(merged)));
      }
    } catch (e) {
      jobs.delete(m.id);
      globalThis.postMessage({ id: m.id, error: /** @type {any} */ (e)?.message ?? String(e) });
    }
  };
}
