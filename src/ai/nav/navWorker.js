// ENHANCED AI 3b: THE BAKE, OFF THE FRAME. The dungeon host posts the
// collider's triangle soup and the anchor; this bakes through navBake's
// one core (bakeSoup - the same function the main thread's fallback
// runs) and posts back bakeNavData's compact form, which the client
// hydrates. The compact heightfield the motor queries every tick lives
// on the main thread, because findPath is synchronous by his design.
//
// AUDIT 68 S02-hydrate-main-thread-revoxelize: the boxes the height layer
// reads ride back with the bake, packed and transferred, so the main
// thread no longer re-voxelises the soup to rebuild them; a cache hit
// asks for them alone ('cols'), cut here at the cached cell size.
import { bakeSoup, SOUP_AGENT } from './navBake.js';
import { trianglesToColliders, packColliders } from '../triRaster.js';
import { bakeNavData, hydrateBakedNav, findPath } from './navmesh.js';

// ROUTE-THREAD: the meshes baked or named here, by their job's id - a route is asked of the one its foes walk. No boxes: they
// give a corner its height alone, and the motor walks a route by its x and z (enhancedMotor.js _getDestination).
const meshes = new Map();
const keepMesh = (id, baked) => {
  meshes.set(id, hydrateBakedNav(baked, null));
  if (meshes.size > 2) meshes.delete(meshes.keys().next().value); // the one walked and the one a new bake replaces it with
};

globalThis.onmessage = (ev) => {
  const m = ev.data ?? {};
  try {
    if (m.t === 'route') {
      const chf = meshes.get(m.mesh);
      globalThis.postMessage(chf ? { t: 'route', id: m.id, points: findPath(chf, m.from, m.to) } : { t: 'error', id: m.id, message: 'no such mesh' });
    } else if (m.t === 'bake') {
      const r = bakeSoup(m.positions, m.indices, {
        floor: m.floor,
        anchor: m.anchor,
        anchors: m.anchors ?? null,
        agent: m.agent ?? SOUP_AGENT,
      });
      const cols = packColliders(r.cols);
      const baked = bakeNavData(r.chf);
      globalThis.postMessage(
        { t: 'baked', id: m.id, baked, cs: r.agent.cs, stats: r.stats, cols },
        [cols.box.buffer, cols.noNavTop.buffer],
      );
      keepMesh(m.id, baked); // after the answer: the bake waits for nothing
    } else if (m.t === 'cols') {
      const cols = packColliders(trianglesToColliders(m.positions, m.indices, { cs: m.cs, maxSlope: m.maxSlope }));
      globalThis.postMessage({ t: 'cols', id: m.id, cols }, [cols.box.buffer, cols.noNavTop.buffer]);
      if (m.baked) keepMesh(m.id, m.baked);
    }
  } catch (e) {
    globalThis.postMessage({ t: 'error', id: m.id, message: e?.message ?? String(e) });
  }
};
