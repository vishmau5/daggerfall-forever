// @ts-check
// HORSE-DYER (Daggerfall Ultimate, the phone): the dye itself, beside the page (horseDyer.js asks it). The law is horseCoats.js's own
// recolorHorse, whole - a picture dyed here is byte for byte the one the page would have dyed.
//   in:  { id, picture, image?, look, opts } - `image` { width, height, colors } the first time a picture is named
//   out: { id, colors } with its buffer handed over, or { id, error }
import { recolorHorse } from './horseCoats.js';

/** The bay's pictures sent so far: kept as sent, so a picture's hide is found once here too (horseCoats.js hideOf).
 *  @type {Map<number, { width: number, height: number, colors: any }>} */
const pictures = new Map();

globalThis.onmessage = (ev) => {
  const m = ev.data ?? {};
  try {
    if (m.image) pictures.set(m.picture, m.image);
    const src = pictures.get(m.picture);
    if (!src) throw new Error(`picture ${m.picture} was never sent`);
    const got = recolorHorse(src, m.look, m.opts);
    const colors = got.colors === src.colors ? got.colors.slice() : got.colors;   // the bay as drawn is the picture itself: a copy crosses
    /** @type {any} */ (globalThis).postMessage({ id: m.id, colors }, [colors.buffer]);
  } catch (e) {
    /** @type {any} */ (globalThis).postMessage({ id: m.id, error: /** @type {any} */ (e)?.message ?? String(e) });
  }
};
