// @ts-check
// WAYS-THREAD (Daggerfall Ultimate): the page's side of waysWorker.js. One road between two towns is a search of up to a million squares, and
// the towns near the player ask for hundreds of them when the world opens: done on the page each stopped the game for as long as it
// took - up to a second on a warm phone, for minutes. Here it is asked for and answered `undefined` ("not yet", which every reader of the
// ways waits out already) until it lands. A thread that cannot be made or dies leaves the page to search as it always did.
/** Nothing asked for this long: the thread is let go, its copy of the map with it. */
export const WAYS_IDLE_MS = 45000;
/** How many pairs wait in the thread at once - a new network or a jump drops the rest unasked. */
export const WAYS_IN_FLIGHT = 24;

export function defaultWaysWorker() {
  if (typeof Worker === 'undefined') return null;
  return new Worker(new URL('./waysWorker.js', import.meta.url), { type: 'module' });
}

/** @param {{ makeWorker?: () => any, timer?: (f: () => void, ms: number) => any, untimer?: (t: any) => void }} [o] */
export function createWaysAhead({ makeWorker = defaultWaysWorker, timer = (f, ms) => setTimeout(f, ms), untimer = (t) => clearTimeout(t) } = {}) {
  /** @type {any} */ let worker = null, /** @type {any} */ sentGround = null, /** @type {any} */ sentRoads = null, /** @type {any} */ sentTracks = null, /** @type {any} */ idle = null;
  let broken = typeof Worker === 'undefined' && makeWorker === defaultWaysWorker, next = 1, died = 0;
  /** @type {Map<string, number>} */ const flying = new Map();
  /** @type {Map<number, string>} */ const keyOf = new Map();
  /** @type {Map<string, any>} */ const landed = new Map();
  const drop = () => { if (worker) { worker.onmessage = worker.onerror = null; worker.terminate?.(); } worker = null; sentGround = sentRoads = sentTracks = null; flying.clear(); keyOf.clear(); };
  const rest = () => { if (idle !== null) untimer(idle); idle = flying.size ? null : timer(() => { idle = null; if (!flying.size) drop(); }, WAYS_IDLE_MS); };
  const failed = (/** @type {any} */ e) => { drop(); if (++died >= 2) broken = true; console.warn('[ways] the roads thread stopped', broken ? '- the page searches from here' : '- made again', e?.message ?? ''); };
  function stand() {
    if (worker || broken) return worker;
    try { worker = makeWorker(); } catch (e) { broken = true; }
    if (!worker) { broken = true; return null; }
    worker.onmessage = (/** @type {any} */ e) => {
      const { id, way, error } = e.data, key = keyOf.get(id); keyOf.delete(id);
      if (key !== undefined) { flying.delete(key); if (error) failed({ message: error }); else landed.set(key, way); }
      rest();
    };
    worker.onerror = failed;
    return worker;
  }
  return {
    get on() { return !broken; },
    /**
     * The road for `key`, or undefined until it lands. `make` hands what to search - asked once, and only when there is room:
     * { from, to, net: { roads, tracks }, ground } for the Bay, { from, to, win } past it.
     * @param {string} key @param {() => any} make @returns {any}
     */
    ask(key, make) {
      if (landed.has(key)) { const w = landed.get(key); landed.delete(key); return w; }
      if (flying.has(key) || flying.size >= WAYS_IN_FLIGHT) return undefined;
      const w = stand();
      if (!w) return undefined;
      const job = make();
      if (job === undefined) return undefined;
      const id = next++, m = /** @type {any} */ ({ id, from: job.from, to: job.to });
      if (job.win) m.win = job.win;
      else {
        const { ground, net } = job;
        if (ground !== sentGround) { const { climate, heights, waterByte, width, height } = ground.pieceInputs(); m.ground = { climate, heights, waterByte, width, height }; sentGround = ground; sentRoads = {}; }
        if (net.roads !== sentRoads || net.tracks !== sentTracks) { m.net = { roads: net.roads ?? null, tracks: net.tracks ?? null }; sentRoads = net.roads; sentTracks = net.tracks; }
      }
      flying.set(key, id); keyOf.set(id, key);
      if (idle !== null) { untimer(idle); idle = null; }
      w.postMessage(m);
      return undefined;
    },
    /** Is this pair asked and not landed? */
    waits: (/** @type {string} */ key) => flying.has(key),
    /** What was asked is of another network or land: whatever lands of it is dropped. */
    forget() { flying.clear(); keyOf.clear(); landed.clear(); },
    get size() { return flying.size; },
    dispose() { if (idle !== null) untimer(idle); idle = null; drop(); },
  };
}
