// @ts-check
// WAYS-THREAD (Daggerfall Ultimate): the townspeople's roads, searched on a thread of their own (waysAhead.js is the page's side). The page
// posts the ground and the road network once, then one pair of places at a time; the search is the page's own (planRoute), so the road is too.
import { planRoute, routeGround } from '../../systems/travel/travelRoute.js';

export function createWaysServer() {
  /** @type {any} */ let ground = null, /** @type {any} */ net = null;
  return (/** @type {any} */ m) => {
    if (m.ground) { const g = m.ground; ground = routeGround((x, y) => g.climate[y * g.width + x], (x, y) => g.heights[y * g.width + x], g.waterByte, g.width, g.height); }
    if (m.net) net = m.net;
    if (m.id === undefined) return null;
    try {
      const w = m.win;
      const way = w
        ? planRoute(m.from, m.to, { roads: w.roads, tracks: w.tracks, width: w.width, height: w.height, margins: w.margins, isWater: (x, y) => x < 0 || y < 0 || x >= w.width || y >= w.height || w.water[y * w.width + x] === 1 })
        : planRoute(m.from, m.to, { roads: net.roads, tracks: net.tracks, ...ground });
      return { id: m.id, way: way ?? null };
    } catch (e) { return { id: m.id, error: String(/** @type {any} */ (e)?.message ?? e) }; }
  };
}
if (typeof globalThis !== 'undefined' && typeof document === 'undefined' && typeof globalThis.postMessage === 'function') {
  const serve = createWaysServer();
  globalThis.onmessage = (e) => { const out = serve(e.data); if (out) globalThis.postMessage(out); };
}
