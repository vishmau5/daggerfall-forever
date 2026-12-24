// @ts-check
// SOLO-SERPENT: WHERE IT RISES FOR ONE SAILOR. Online it lies on a lane rolled over the whole world, and the crews of everyone near sail to it;
// alone, that is a sea away more often than not and gone before a ship is there. So in single player it rises on the packet lane nearest the
// player as its bells ring: near enough to reach, never on top of them.
import { serpentRing } from '../../../net/serpent/serpentLaw.js';
import { openAround, pointAlong, sitePixelOfNative } from '../serpentSite.js';
import { REGION_NAMES } from '../../../formats/mapsTables.js';

/** No nearer than this many map pixels (its ring's radius: the player sails into it), and the lanes looked along - each way is a search. */
export const SOLO_NEAR_PX = 3;
export const SOLO_LANES = 6;
const STEPS = 13;

/**
 * @param {number} day @param {{x: number, y: number}} here the player's map pixel
 * @param {{lanes: ReadonlyArray<any>, wayOf: (lane: any) => any, open: (px: number, py: number) => boolean}} sea
 */
export function nearestSerpentSite(day, here, { lanes, wayOf, open }) {
  const reach = (l) => Math.min(Math.hypot(l.a.road.x - here.x, l.a.road.y - here.y), Math.hypot(l.b.road.x - here.x, l.b.road.y - here.y));
  const near = [...(lanes ?? [])].filter((l) => l?.a?.road && l?.b?.road).map((l) => /** @type {const} */ ([reach(l), l])).sort((p, q) => p[0] - q[0]).slice(0, SOLO_LANES);
  /** @type {any} */ let best = null;
  for (const [, lane] of near) {
    const way = wayOf(lane);
    if (!(way?.pts?.length >= 2)) continue;
    for (let i = 0; i < STEPS; i++) {
      const p = pointAlong(way, 0.08 + (0.84 * i) / (STEPS - 1));
      const [px, py] = sitePixelOfNative(p.x, p.z);
      const d = Math.hypot(px - here.x, py - here.y);
      if (d < SOLO_NEAR_PX || (best && d >= best.d) || !openAround(px, py, open)) continue;
      best = { d, p, px, py, lane };
    }
  }
  if (!best) return null;
  const { lane, p, px, py } = best;
  const port = Math.hypot(lane.a.road.x - px, lane.a.road.y - py) <= Math.hypot(lane.b.road.x - px, lane.b.road.y - py) ? lane.a : lane.b;
  const region = REGION_NAMES[port.region] ?? '', off = String(port.name || '') || region || 'the Bay';
  return Object.freeze({ day, lane: lane.key, px, py, sx: p.x, sz: p.z, near: off, region, place: region && region !== off ? `${off}, ${region}` : off,
    between: [lane.a.name || null, lane.b.name || null], ring: serpentRing(day, p.x, p.z), told: true });
}
