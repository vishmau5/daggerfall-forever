// @ts-check
// FRAME-ROOM (Daggerfall Ultimate): the living world's day is worked a few milliseconds a frame. On a warm phone, its processor held back,
// those came on top of a frame already as long as its slot and the 30 frames a second went. The phone's shell (android/web/android.js)
// says how much room frames have (`__dffRoom`: 1, or a share of it while they run long): the work a frame takes is cut to it, and what
// is left waits for the next frames - nothing is left out.
/** A slice of `ms` a frame, as much of it as frames have room for now. @param {number} ms */
export const roomMs = (ms) => { const r = /** @type {any} */ (globalThis).__dffRoom; return r > 0 && r < 1 ? ms * r : ms; };

/** BALANCED-30: how much the phone has given up, 0 (nothing) to 3, so that its picture keeps its size and its 30 frames
 *  (android/web/android.js makeRelief). Nowhere else is it ever more than 0. */
export const relief = () => Math.max(0, Math.min(3, Number(/** @type {any} */ (globalThis).__dffRelief) || 0));
/** How far the meadow reaches at each step, of its own range. */
const MEADOW = [1, 0.8, 0.62, 0.45];
let _reach = 1;
/** The meadow's reach now, eased over some three seconds: its edge draws in, it never jumps. @param {number} dt seconds */
export function meadowReach(dt) { const to = MEADOW[relief()], d = Math.max(0, Math.min(0.1, dt || 0)) * 0.12; _reach = _reach < to ? Math.min(to, _reach + d) : Math.max(to, _reach - d); return _reach; }
