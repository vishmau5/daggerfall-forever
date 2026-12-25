// @ts-check
// MERGE-THREAD: THE CLIENT of mergeWorker.js. A town's merge is every vertex of its houses turned, copied and measured - sliced
// (PERF-EXT23) it froze no frame, but all of it was the main thread's, frames on end, as a town streamed in. The worker is
// made for the first town and let go when none has come for a while: a phone's memory is short. No Worker, one that failed or one that
// does not answer: the page merges as it always did.

import { pageParam } from '../systems/pageQuery.js';

const IDLE_MS = 20000;
const ANSWER_MS = 20000;
/** How much of the models is copied between two breaths. */
const COPY_BYTES = 384 * 1024;

/** The escape hatch, the terrain worker's shape. */
const off = () => {
  try {
    return pageParam('mergethread') === 'off';   // PERF-URL: parsed once a search
  } catch {
    return false;
  }
};

function defaultWorkerFactory() {
  return new Worker(new URL('./mergeWorker.js', import.meta.url), { type: 'module' });
}

/** The messages of a merge: the models, each once, and the placements. @param {any} b a deferred StaticBatchBuilder */
export function mergeMessages(b) {
  const parts = b.parts;
  const n = parts.length;
  const models = [];
  const at = new Map();
  const modelAt = new Uint32Array(n);
  const normalAt = new Int32Array(n).fill(-1);
  const locals = new Float64Array(n * 16);
  const normals = [];
  const keys = [];
  const keyAt = new Map();
  const keyOf = [];
  for (let i = 0; i < n; i++) {
    const p = parts[i];
    let m = at.get(p.cpu);
    if (m === undefined) {
      m = models.length;
      at.set(p.cpu, m);
      models.push(p.cpu);
    }
    modelAt[i] = m;
    locals.set(p.local, i * 16);
    if (p.nm) {
      normalAt[i] = normals.length;
      normals.push(p.nm);
    }
    for (const key of p.keys) {
      let k = keyAt.get(key);
      if (k === undefined) {
        k = keys.length;
        keyAt.set(key, k);
        keys.push(key);
      }
      keyOf.push(k);
    }
  }
  const nms = new Float64Array(normals.length * 16);
  normals.forEach((m, i) => nms.set(m, i * 16));
  const glass = b.windows ? keys.filter((k) => /** @type {any} */ (b.windows)(...k.split('_').map(Number))) : [];
  return { models, job: { count: n, modelAt, normalAt, locals, normals: nms, keys, keyOf: Uint32Array.from(keyOf), glass, pieces: b.pieces, shadowCell: b.shadowCell, drawCells: b.drawCells } };
}

/** A model as it crosses: its arrays copied (never a view's whole buffer), its sub-meshes the four numbers the merge reads. */
export function modelMessage(cpu) {
  return {
    positions: Float32Array.from(cpu.positions),
    normals: Float32Array.from(cpu.normals),
    uvs: Float32Array.from(cpu.uvs),
    indices: Uint32Array.from(cpu.indices),
    subMeshes: cpu.subMeshes.map((s) => ({ textureArchive: s.textureArchive, textureRecord: s.textureRecord, startIndex: s.startIndex, primitiveCount: s.primitiveCount })),
  };
}

export class MergeClient {
  /** @param {{ workerFactory?: (() => any) | null }} [opts] */
  constructor({ workerFactory = null } = {}) {
    this._factory = workerFactory ?? (off() || typeof Worker === 'undefined' ? null : defaultWorkerFactory);
    /** @type {any} */
    this._worker = null;
    this._waits = new Map();
    this._id = 0;
    /** @type {any} */
    this._idle = null;
  }

  /** Whether a merge would leave this thread. */
  get on() {
    return !!this._factory;
  }

  _down(why) {
    if (this._factory) console.warn(`[merge] the merge worker is gone (${why}) - towns are merged on the page`);
    this._factory = null;
    this._stop();
    const waits = [...this._waits.values()];
    this._waits.clear();
    for (const done of waits) done(undefined);
  }

  _stop() {
    clearTimeout(this._idle);
    try {
      this._worker?.terminate?.();
    } catch {
      /* gone */
    }
    this._worker = null;
  }

  _start() {
    clearTimeout(this._idle);
    if (this._worker) return true;
    if (!this._factory) return false;
    try {
      const w = this._factory();
      w.onerror = (e) => this._down(e?.message ?? 'failed');
      w.onmessage = (ev) => {
        const m = ev.data ?? {};
        const done = this._waits.get(m.id);
        if (!done) return;
        this._waits.delete(m.id);
        if (m.error) console.warn('[merge] the worker could not merge:', m.error);
        done(m.error ? undefined : m.merged);
        if (!this._waits.size) this._idle = setTimeout(() => this._stop(), IDLE_MS);
      };
      this._worker = w;
      return true;
    } catch (e) {
      this._down(/** @type {any} */ (e)?.message ?? e);
      return false;
    }
  }

  /** The merged mesh of a deferred builder, or undefined when this thread must make it. @param {any} b @param {() => Promise<void>} breathe */
  async merge(b, breathe) {
    if (!this._start()) return undefined;
    const id = ++this._id;
    /** @type {any} */
    let timer = null;
    const answer = new Promise((done) => this._waits.set(id, done));   // waiting from now: the worker is not idle while the models cross
    const { models, job } = mergeMessages(b);
    let bytes = 0;
    for (let at = 0; at < models.length; at++) {
      const cpu = modelMessage(models[at]);
      if (!this._worker) return undefined;   // it fell while a model crossed: _down has answered
      this._worker.postMessage({ t: 'model', id, at, cpu }, [cpu.positions.buffer, cpu.normals.buffer, cpu.uvs.buffer, cpu.indices.buffer]);
      bytes += cpu.positions.byteLength + cpu.normals.byteLength + cpu.uvs.byteLength + cpu.indices.byteLength;
      if (bytes >= COPY_BYTES) {
        bytes = 0;
        await breathe();
      }
    }
    if (!this._worker) return undefined;
    this._worker.postMessage({ t: 'merge', id, ...job }, [job.modelAt.buffer, job.normalAt.buffer, job.locals.buffer, job.normals.buffer, job.keyOf.buffer]);
    timer = setTimeout(() => this._down('no answer'), ANSWER_MS);
    try {
      return await answer;
    } finally {
      clearTimeout(timer);
    }
  }
}

/** @type {MergeClient | null} */
let _client = null;
/** The page's one client. */
export const mergeClient = () => (_client ??= new MergeClient());
