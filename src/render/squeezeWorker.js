// @ts-check
// TEXTURE-SQUEEZE: a picture's ASTC levels made off the frame (astc.js). In: the layers' bytes; out: the levels, moved, not copied.
import { squeeze } from './astc.js';

if (typeof globalThis.document === 'undefined' && typeof globalThis.postMessage === 'function') {
  globalThis.onmessage = (ev) => {
    const { id, layers, w, h, mips } = ev.data ?? {};
    try {
      const { levels, worst } = squeeze(layers, w, h, mips);
      globalThis.postMessage({ id, levels, worst }, /** @type {any} */ (levels.map((l) => l.data.buffer)));
    } catch (e) {
      globalThis.postMessage({ id, error: /** @type {any} */ (e)?.message ?? String(e) });
    }
  };
}
