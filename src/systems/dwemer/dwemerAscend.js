// @ts-check
// DWEMER (Daggerfall Ultimate), ASCEND: straight up through the ceiling over the player, to the first floor on its other side.
/** How high a ceiling may be, how thick what is over it, and the room a body asks for (m). */
export const ASCEND = Object.freeze({ high: 22, thick: 30, room: 1.95, wait: 4 });
const UP = [0, 1, 0], DOWN = [0, -1, 0];
/**
 * Where the feet at `p` would come out, or a reason not: 'open' nothing overhead, 'solid' no floor above. `sky` the place has an open sky (a
 * street), so a floor needs no ceiling of its own; under the ground it does, or the way would lead out of the world.
 * @param {any} col the collider @param {number[]} p @param {{ sky?: boolean }} [o] @returns {{ to: number[] } | { no: 'open'|'solid' }}
 */
export function ascendSpot(col, p, { sky = false } = {}) {
  const ray = (/** @type {number} */ y, /** @type {number[]} */ d, /** @type {number} */ most) => { try { const h = col.raycastHit([p[0], y, p[2]], d, most); return Number.isFinite(h?.dist) ? h.dist : Infinity; } catch { return Infinity; } };
  const roof = ray(p[1] + 0.3, UP, ASCEND.high);
  if (!Number.isFinite(roof)) return { no: 'open' };
  const from = p[1] + 0.3 + roof;
  let at = from;
  for (let k = 0; k < 40 && at < from + ASCEND.thick; k++) {   // each surface over the first, from below
    const next = ray(at + 0.03, UP, from + ASCEND.thick - at), top = Number.isFinite(next) ? at + 0.03 + next : Infinity, room = Math.min(top - at, 6);
    // a floor is what a body would come to rest on here: looked for from the middle of the gap
    if (room >= ASCEND.room) {
      const y = at + room - 0.05, d = ray(y, DOWN, room + 0.2), floor = y - d;
      if (Number.isFinite(d) && Math.abs(floor - at) < 0.15 && (sky || top !== Infinity || Number.isFinite(ray(at + 0.1, UP, 60)))) {
        const g = col.heightAt?.(p[0], p[2]);
        if (!sky || !Number.isFinite(g) || floor >= g - 0.2) return { to: [p[0], floor + 0.05, p[2]] };
      }
    }
    if (top === Infinity) break;
    at = top;
  }
  return { no: 'solid' };
}
