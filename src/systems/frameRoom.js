// @ts-check
// FRAME-ROOM (Daggerfall Ultimate): the living world's day is worked a few milliseconds a frame. On a warm phone, its processor held back,
// those came on top of a frame already as long as its slot and the 30 frames a second went. The phone's shell (android/web/android.js)
// says how much room frames have (`__dffRoom`: 1, or a share of it while they run long): the work a frame takes is cut to it, and what
// is left waits for the next frames - nothing is left out.
/** A slice of `ms` a frame, as much of it as frames have room for now. @param {number} ms */
export const roomMs = (ms) => { const r = /** @type {any} */ (globalThis).__dffRoom; return r > 0 && r < 1 ? ms * r : ms; };
