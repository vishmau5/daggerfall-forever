// @ts-check
// TEXTURE-SQUEEZE (Daggerfall Ultimate, the Android app): THE BIG PICTURES AT A QUARTER OF THEIR MEMORY. The ground's tile sets and the
// repainted walls are 256 texels a side, four bytes a texel and their levels besides - a ground set alone is 39 MB, and the chip reads
// every texel it draws out of that. Each goes up as it always did, so nothing waits; a worker makes its ASTC levels (astc.js), and they
// take the picture's place in the same texture object, in one frame. Daggerfall's own small pictures are left as they are, and so is one
// that would come out worse than LIKE_DB. A phone that cannot draw ASTC, a worker that fails, a texture let go meanwhile: as before.
// `localStorage['dff.android.squeeze'] = '0'` (the Heat page's switch) leaves every picture whole.
import { appStorage } from '../systems/appStorage.js';

const SIDE = 128;
const LIKE_DB = 33;
const ASTC_4X4 = 0x93b0; // COMPRESSED_RGBA_ASTC_4x4_KHR
const IDLE_MS = 15000;

/** What the Perf report says of it. */
const tell = { made: 0, savedMb: 0, left: 0 };
export const squeezeTally = () => tell;

const wanted = () => {
  try {
    return !!(/** @type {any} */ (globalThis).DffAndroid) && appStorage()?.getItem('dff.android.squeeze') !== '0' && typeof Worker !== 'undefined';
  } catch {
    return false;
  }
};

export class TextureSqueeze {
  /** @param {any} gl @param {{ workerFactory?: (() => any) | null, on?: boolean }} [o] */
  constructor(gl, { workerFactory = null, on = wanted() } = {}) {
    this.gl = gl;
    this.on = on && !!(gl.getExtension?.('WEBGL_compressed_texture_astc') || gl.getExtension?.('WEBKIT_WEBGL_compressed_texture_astc'));
    this._factory = workerFactory ?? (() => new Worker(new URL('./squeezeWorker.js', import.meta.url), { type: 'module' }));
    this._jobs = new Map();
    this._id = 0;
    /** @type {any} */
    this._worker = null;
    /** @type {any} */
    this._idle = null;
  }

  /** Is a picture of this size one to squeeze? */
  takes(w, h) {
    return this.on && w >= SIDE && h >= SIDE;
  }

  /**
   * @param {any} tex the texture, already standing @param {Uint8Array[]} layers its bytes, ours to give away @param {number} w @param {number} h
   * @param {{ array?: boolean, mips?: boolean, alive: () => boolean }} o `alive`: is it still the picture drawn?
   */
  squeeze(tex, layers, w, h, { array = false, mips = true, alive }) {
    if (!this.takes(w, h) || !tex || !this._start()) return;
    const id = ++this._id;
    this._jobs.set(id, { tex, n: layers.length, w, h, array, mips, alive });
    this._worker.postMessage({ id, layers, w, h, mips }, layers.map((l) => l.buffer));
  }

  _start() {
    clearTimeout(this._idle);
    if (this._worker) return true;
    try {
      const w = this._factory();
      w.onmessage = (ev) => this._made(ev.data ?? {});
      w.onerror = (e) => this._down(e?.message ?? 'failed');
      this._worker = w;
      return true;
    } catch (e) {
      this._down(/** @type {any} */ (e)?.message ?? e);
      return false;
    }
  }

  _stop() {
    try {
      this._worker?.terminate?.();
    } catch {
      /* gone */
    }
    this._worker = null;
  }

  _down(why) {
    if (this.on) console.warn(`[squeeze] the worker is gone (${why}) - the pictures stay whole`);
    this.on = false;
    this._jobs.clear();
    this._stop();
  }

  _made({ id, levels, worst, error }) {
    const job = this._jobs.get(id);
    this._jobs.delete(id);
    if (!this._jobs.size) this._idle = setTimeout(() => this._stop(), IDLE_MS);
    if (!job) return;
    if (error) console.warn('[squeeze] a picture was not made:', error);
    if (error || worst < LIKE_DB) { tell.left++; return; }
    const { gl } = this;
    if (!job.alive() || gl.isContextLost?.()) return;
    const target = job.array ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D;
    // the frame's own bindings put back: the renderer remembers what is on each unit
    const was = gl.getParameter(job.array ? gl.TEXTURE_BINDING_2D_ARRAY : gl.TEXTURE_BINDING_2D);
    gl.bindTexture(target, job.tex);
    let bytes = 0;
    levels.forEach((l, i) => {
      if (job.array) gl.compressedTexImage3D(target, i, ASTC_4X4, l.w, l.h, job.n, 0, l.data);
      else gl.compressedTexImage2D(target, i, ASTC_4X4, l.w, l.h, 0, l.data);
      bytes += l.w * l.h * 4 * job.n - l.data.byteLength;
    });
    gl.bindTexture(target, was);
    tell.made++;
    tell.savedMb += bytes / 1048576;
  }
}
