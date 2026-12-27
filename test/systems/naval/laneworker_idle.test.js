// LANES-IDLE (Daggerfall Ultimate): the sea lanes' worker is let go while nothing is asked of it, and made again at the next ask.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorldLanesAhead } from '../../../src/scenes/naval/worldLanesClient.js';
import { inProcessWorker } from '../../inProcessWorker.mjs';

const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
test('LANES-IDLE: closed when idle, opened again with the whole world posted again', async () => {
  let made = 0, closed = 0, worlds = 0, kept = 0, unmade = true;
  const handlers = () => ({ states: { world() { worlds++; }, tamriel() {}, ports() {} }, jobs: { lanes: () => ({ beyond: [], cross: [], beyondWays: [], crossWays: [] }) } });
  const makeWorker = () => { made++; const w = inProcessWorker(handlers()); const end = w.terminate?.bind(w); w.terminate = () => { closed++; end?.(); }; return w; };
  const lanes = /** @type {any} */ ({ pastBayUnmade: () => unmade, keepPastBay: () => { kept++; unmade = false; }, makePastBay: () => null, bayPorts: () => [] });
  const ahead = createWorldLanesAhead({ lanes, ports: { list: () => [], version: () => '1' }, world: () => ({ woodsBytes: new Uint8Array(1), climatePak: { buffer: new Uint8Array(1) }, tamriel: true, ether: false }), makeWorker, search: '', idleMs: 40 });
  assert.equal(ahead.ready({ x: 1, y: 1 }), false); await wait(15);
  assert.equal(kept, 1); assert.equal(ahead.ready({ x: 1, y: 1 }), true); assert.deepEqual([made, closed, worlds], [1, 0, 1]);
  await wait(80); assert.deepEqual([made, closed], [1, 1]);
  assert.equal(ahead.ready({ x: 1, y: 1 }), true); assert.equal(made, 1, 'nothing asked, nothing opened');
  unmade = true; assert.equal(ahead.ready({ x: 5, y: 5 }), false); await wait(15);
  assert.equal(kept, 2); assert.deepEqual([made, worlds], [2, 2]);
});
