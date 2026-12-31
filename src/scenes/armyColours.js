// @ts-check
// AN ARMY'S COLOURS (Daggerfall Ultimate): the banner carried behind the captain of every host on the road (scenes/livingWorld/livingRoads.js `colours`), in
// its land's own arms (systems/politics/courtsLaw.js armsOf), as render/bannerPass.js draws a hall's: a pole, and the cloth hung from its cross-bar.
import { armsOf } from '../systems/politics/courtsLaw.js';

export const POLE_M = 3.3, POLE_W_M = 0.07, CLOTH_M = Object.freeze([0.62, 1.7]);
const WOOD = Object.freeze({ field: 'umber', border: 'umber', device: null });
/** @param {{ roads: () => any, key: (h: any) => string, groundAt?: (x: number, z: number, y: number) => number | null }} d */
export function createArmyColours(d) {
  const arms = /** @type {Map<number, any>} */ (new Map());
  const armsFor = (/** @type {number} */ r) => { let a = arms.get(r); if (!a) { const h = armsOf(r); arms.set(r, a = { h, key: d.key(h) }); } return a; };
  /** This frame's cloths and poles, each a banner of render/bannerPass.js. */
  function list() {
    const out = /** @type {any[]} */ ([]);
    for (const c of d.roads()?.colours?.() ?? []) {
      const [x, y0, z] = c.feet, g = d.groundAt?.(x, z, y0), y = Number.isFinite(g) ? /** @type {number} */ (g) : y0, a = armsFor(c.r);
      if (![x, y, z].every(Number.isFinite)) continue;
      const s = Math.sin(c.yaw), k = Math.cos(c.yaw), right = [k, 0, -s], back = [-s, 0, -k], hand = 0.34;   // held at the bearer's right
      const px = x + right[0] * hand, pz = z + right[2] * hand;
      out.push({ key: 'army-pole', heraldry: WOOD, top: [px, y + POLE_M, pz], right, out: back, phase: 0, size: [POLE_W_M, POLE_M], still: true });
      out.push({ key: `army:${a.key}`, heraldry: a.h, top: [px + back[0] * 0.05, y + POLE_M - 0.1, pz + back[2] * 0.05], right, out: back, phase: (c.r * 1.7) % 6.28, size: CLOTH_M });
    }
    return out;
  }
  return { list };
}
