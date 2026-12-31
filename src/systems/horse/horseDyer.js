// @ts-check
// HORSE-DYER (Daggerfall Ultimate, the phone): A HORSE'S LOOK IS DYED BESIDE THE PAGE. A look is forty-odd pictures re-dyed pixel by
// pixel (horseCoats.js recolorHorse); five a frame, they held a phone's frame some fifty milliseconds, ten frames
// running, each time a rider or a wagon's team in a coat not seen before came near. The pictures go to a worker one by
// one and come back dyed, in the order they were asked; the page only uploads them. The pool draws the bay's until they
// are up, as it always did (scenes/horseCartPool.js ensureHorseLook).
//
// No worker, or one that fails: `failed`, and the pool dyes them itself as before.

/** The worker, in the one spelling Vite bundles. */
const openWorker = () => new Worker(new URL('./horseDyeWorker.js', import.meta.url), { type: 'module' });

/** @typedef {{ width: number, height: number, colors: any }} Picture */
/**
 * @param {() => any} [open] the worker's making (tests)
 * @returns {{ readonly failed: boolean, dye: (image: Picture, look: number, opts?: object) => Promise<Picture>, dispose: () => void }}
 */
export function createHorseDyer(open = openWorker) {
  /** @type {any} */ let worker = null;
  let failed = false, nextId = 1, nextPicture = 1;
  /** @type {Map<number, { image: Picture, done: (p: Picture) => void, no: (e: any) => void }>} */
  const waiting = new Map();
  /** The pictures the worker holds, by their pixels. @type {WeakMap<object, number>} */
  const sent = new WeakMap();
  const fail = (/** @type {any} */ e) => {
    if (failed) return;
    failed = true;
    console.warn('[horse] the dyer stopped - the page dyes its horses itself:', e?.message ?? e);
    const left = [...waiting.values()];
    waiting.clear();
    worker?.terminate?.();
    worker = null;
    for (const w of left) w.no(e);
  };
  const hear = (/** @type {any} */ ev) => {
    const m = ev.data ?? {}, w = waiting.get(m.id);
    if (!w) return;
    if (m.error) return fail(new Error(m.error));
    waiting.delete(m.id);
    w.done({ ...w.image, colors: m.colors });
  };
  return {
    get failed() { return failed; },
    dye(image, look, opts = {}) {
      return new Promise((done, no) => {
        if (failed) return no(new Error('the dyer stopped'));
        try {
          if (!worker) {
            worker = open();
            worker.onmessage = hear;
            worker.onerror = (/** @type {any} */ e) => {
              e?.preventDefault?.();
              fail(e);
            };
          }
          /** @type {any} */ const m = { id: nextId++, look, opts };
          const had = sent.get(image.colors);
          if (had) m.picture = had;
          else {
            m.picture = nextPicture++;
            sent.set(image.colors, m.picture);
            m.image = { width: image.width, height: image.height, colors: image.colors.slice() };   // a copy of its own pixels alone, never the page's
          }
          waiting.set(m.id, { image, done, no });
          worker.postMessage(m, m.image ? [m.image.colors.buffer] : []);
        } catch (e) {
          no(e);
          fail(e);
        }
      });
    },
    dispose() {
      failed = true;
      waiting.clear();
      worker?.terminate?.();
      worker = null;
    },
  };
}
