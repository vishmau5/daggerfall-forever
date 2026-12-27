// WAYS-THREAD (Daggerfall Ultimate): the townspeople's roads searched on a thread of their own - the same roads.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaysAhead, WAYS_IN_FLIGHT } from '../../../src/scenes/livingWorld/waysAhead.js';
import { createWaysServer } from '../../../src/scenes/livingWorld/waysWorker.js';
import { createWayBook } from '../../../src/systems/livingWorld/ways.js';
import { createBeyondWays } from '../../../src/systems/livingWorld/beyondWays.js';
import { routeGround } from '../../../src/systems/travel/travelRoute.js';
import { setTwoLands } from '../../../src/world/tamriel/twoLands.js';
import { capitalPixel, CAPITALS } from '../../../src/world/tamrielCapitals.js';

const W = 1000, H = 500, rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const net = () => { const r = rnd(5), roads = new Uint8Array(W * H), tracks = new Uint8Array(W * H); for (let i = 0; i < 9000; i++) roads[(r() * W * H) | 0] = (r() * 256) | 0; for (let i = 0; i < 9000; i++) tracks[(r() * W * H) | 0] = (r() * 256) | 0; return { roads, tracks }; };
const groundNew = () => routeGround(() => 231, (x, y) => ((Math.sin(x * 0.11) + Math.cos(y * 0.13)) > 1.55 ? 0 : 20), 2, W, H);
const thread = () => { const made = []; return { made, make: () => { const serve = createWaysServer(), q = [], w = { q, onmessage: null, onerror: null, dead: false, postMessage: (m) => q.push(structuredClone(m)), terminate: () => { w.dead = true; }, land: () => { while (q.length && !w.dead) { const out = serve(q.shift()); if (out) w.onmessage?.({ data: out }); } } }; made.push(w); return w; } }; };
const towns = (() => { const r = rnd(9); return Array.from({ length: 14 }, (_, i) => ({ mapId: i + 1, px: 200 + ((r() * 60) | 0), py: 200 + ((r() * 60) | 0) })); })();

test('WAYS-THREAD: every road is the page\'s own; nothing is searched on the page, no more than its room is asked at once, and a new network drops what was asked of the old', () => {
  const raw = { ...net() }; let on = raw; const g = groundNew(), t = thread(), ahead = createWaysAhead({ makeWorker: t.make, timer: () => 1, untimer: () => {} });
  const here = createWayBook({ roads: () => raw, ground: () => g, keep: () => null, now: () => 0 }), there = createWayBook({ roads: () => on, ground: () => g, keep: () => null, ahead, plan: () => assert.fail('searched on the page') });
  let n = 0;
  for (const a of towns) for (const b of towns) if (a !== b) { here.frame(); const want = here.wayOf(a, b); let got = there.wayOf(a, b); assert.ok(ahead.size <= WAYS_IN_FLIGHT); for (let i = 0; got === undefined && i < 20; i++) { t.made.at(-1).land(); got = there.wayOf(a, b); } assert.deepEqual(got, want); if (want) n++; }
  assert.ok(n > 60); assert.equal(t.made.length, 1);
  on = net(); assert.equal(there.wayOf(towns[0], towns[1]), undefined); on = net(); assert.equal(there.wayOf(towns[0], towns[1]), undefined);
  t.made[0].land(); assert.notEqual(there.wayOf(towns[0], towns[1]), undefined, 'the newest network\'s'); assert.equal(there.generation, 2);
});
test('WAYS-THREAD: past the Bay too - and a region landing asks again', () => {
  const t = thread(), ahead = createWaysAhead({ makeWorker: t.make, timer: () => 1, untimer: () => {} }), layer = () => null, dry = (x, y) => (x * 7 + y * 13) % 11 !== 0;
  const here = createBeyondWays({ layer, dry, tilesPerFrame: 99 }), there = createBeyondWays({ layer, dry, tilesPerFrame: 99, ahead, plan: () => assert.fail('searched on the page') });
  for (const [a, b] of [[{ x: -200, y: 40 }, { x: -170, y: 60 }], [{ x: 1100, y: -90 }, { x: 1160, y: -120 }]]) { here.frame(); there.frame(); const want = here.plan(a, b); let got; for (let i = 0; i < 6 && got === undefined; i++) { got = there.plan(a, b); t.made.at(-1).land(); } assert.ok(want); assert.deepEqual(got, want); }
  there.drop(-400, -100, 0, 200); there.frame(); assert.equal(there.plan({ x: -200, y: 40 }, { x: -170, y: 60 }), undefined);
});
test('WAYS-THREAD: a thread that dies twice, or cannot be made, leaves the page to search as it did', () => {
  const warn = console.warn; console.warn = () => {};
  try {
    const raw = net(), g = groundNew(), t = thread(), ahead = createWaysAhead({ makeWorker: t.make, timer: () => 1, untimer: () => {} }), book = createWayBook({ roads: () => raw, ground: () => g, keep: () => null, ahead });
    assert.equal(book.wayOf(towns[0], towns[1]), undefined); t.made[0].onerror({ message: 'x' }); assert.ok(t.made[0].dead); assert.equal(book.wayOf(towns[0], towns[1]), undefined); t.made[1].onerror({ message: 'x' });
    assert.equal(ahead.on, false); assert.notEqual(book.wayOf(towns[0], towns[1]), undefined);
    const none = createWaysAhead({ makeWorker: () => { throw new Error('no'); } }); none.ask('k', () => assert.fail('nothing to ask')); assert.equal(none.on, false);
  } finally { console.warn = warn; }
});
test('TWO-LANDS: no capital of the seven lands that are sea is sought', () => {
  setTwoLands(true); try { const t0 = performance.now(); for (const c of CAPITALS) assert.equal(capitalPixel(c), null); assert.ok(performance.now() - t0 < 50); } finally { setTwoLands(false); }
});
