// THE LORD'S OWN HOME (Daggerfall Ultimate): given once, the best there is, and marked.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bestHouse, createTownHome, homeGiven, wayWords, _setHome } from '../../../src/systems/politics/townHome.js';
const set = (o = {}) => { const s = { at: '1,2', mine: true, own: new Set(), said: [], answer: 'given', houses: [{ key: 5, map: 9, empty: false, size: 20, door: true }, { key: 6, map: 9, empty: true, size: 8, door: true }, { key: 7, map: 9, empty: true, size: 30, door: false }], ...o };
  const h = createTownHome({ at: () => s.at, mine: () => s.mine, nameOf: () => 'Westvale', o: { on: () => true, houses: () => s.houses, give: (x) => { if (s.answer === 'given') s.own.add(x.key); return s.answer; }, owned: (_m, k) => s.own.has(k), door: () => [30, 40], say: (x) => s.said.push(x) } }); return [s, h]; };
test('HOME: an empty house with a door on the street first, then the largest', () => { const [s] = set(); assert.equal(bestHouse(s.houses).key, 6); assert.equal(bestHouse(s.houses.filter((h) => !h.empty)).key, 5); assert.equal(bestHouse([]), null); assert.deepEqual(wayWords(0, -12), { m: 12, dir: 'south' }); });
test('HOME: given once in a town of the player\'s, told and marked; none elsewhere, none again when sold', () => {
  _setHome('1,2', null); const [s, h] = set({ mine: false }); h.frame(5); assert.equal(homeGiven('1,2'), null); s.mine = true; h.frame(5); assert.deepEqual(homeGiven('1,2'), { m: 9, b: 6 }); assert.match(s.said[0], /Westvale.*50 metres/); assert.deepEqual(h.mark(), [30, 40]);
  h.frame(5); assert.equal(s.said.length, 1); s.own.clear(); assert.equal(h.mark(), null); h.frame(5); assert.equal(s.own.size, 0); assert.match(JSON.stringify(h.view('1,2')), /gave it up/);
});
test('HOME: a full region says so once and waits; a town with no house gives none', () => { _setHome('1,2', null); const [s, h] = set({ answer: 'waits' }); h.frame(5); h.frame(5); assert.equal(s.said.length, 1); assert.equal(homeGiven('1,2'), null); s.answer = 'given'; h.frame(5); assert.ok(homeGiven('1,2')); _setHome('1,2', null); s.houses = []; h.frame(5); assert.equal(homeGiven('1,2'), null); });
