// EDIT A ROOM (src/systems/creator/roomEdit.js): what of an edited building is kept, what it costs, and where it is offered.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { editedKept, editedState } from '../../../src/systems/creator/roomEdit.js';
import { addPermanentScene, cacheScene, clearSceneCache, createSceneCache, restoreCachedScene, restoreSceneCache, snapshotSceneCache } from '../../../src/systems/sceneCache.js';
import { decorSaleBack } from '../../../src/net/decorLaw.js';

const chair = { id: 'a1', model: 41100, pos: [1, 0, 2], rot: [0, 90, 0], scale: 1, paid: 120 };
const room = (o = {}) => ({ lootContainers: [{ key: 'shelf:0', items: [{ n: 1 }], containerType: 4 }], actionDoors: [{ key: 'd' }], droppedPiles: [{ pos: [0, 0, 0], items: [] }], droppedTorches: [], decor: [chair], decorItems: { a1: [{ n: 2 }] }, decorOwn: {}, hiddenBase: ['m3:41000'], frame: 'building', guildShelves: {}, ...o });

test('EDIT A ROOM: only a room somebody changed is marked, and what stands in it cost nothing', () => {
  const s = editedState(room(), false);
  assert.equal(s.edited, true); assert.equal(s.decor[0].paid, 0); assert.equal(decorSaleBack(s.decor), 0); assert.equal(chair.paid, 120);
  assert.equal(editedState(room({ decor: [], hiddenBase: [] }), false).edited, undefined);
  assert.equal(editedState(room(), true).decor[0].paid, 120, 'their own house keeps its prices');
});
test('EDIT A ROOM: the world moving on forgets the shop and keeps the room, through a save too', () => {
  const c = createSceneCache();
  cacheScene(c, 'shop', editedState(room(), false)); cacheScene(c, 'plain', room()); cacheScene(c, 'home', room()); addPermanentScene(c, 'home');
  const back = restoreSceneCache(createSceneCache(), JSON.parse(JSON.stringify(snapshotSceneCache(c))));
  clearSceneCache(back, { start: false }); clearSceneCache(back, { start: false });
  assert.deepEqual([...back.scenes.keys()].sort(), ['home', 'shop']);
  const s = restoreCachedScene(back, 'shop');
  assert.deepEqual([s.lootContainers, s.actionDoors, s.droppedPiles], [[], [], []], 'its goods are rolled anew');
  assert.deepEqual([s.decor[0].id, s.decorItems, s.hiddenBase, s.frame, s.edited], ['a1', { a1: [{ n: 2 }] }, ['m3:41000'], 'building', true]);
  assert.ok(!back.permanent.has('shop'), 'nobody rests there for it'); assert.equal(editedKept(room()), null);
  clearSceneCache(back); assert.equal(back.scenes.size, 0, 'a new game starts clean');
});
test('EDIT A ROOM: offered in the player\'s own world alone, never in another\'s home, a cabin or a den', () => {
  const w = readFileSync('src/scenes/world.js', 'utf8'), m = readFileSync('src/scenes/worldModes.js', 'utf8');
  assert.match(w, /roomEdits: \(\) => \(citySolo \|\| privateHost\) && getPref\('creator'\) !== false/);
  const gate = m.slice(m.indexOf('function roomEditable()'), m.indexOf('function decorOwnerHere()'));
  for (const no of ['privateVisitRoom', 'interiorHome', '_seatHallVisit', 'interiorCabin', 'interiorMiniDungeon', 'interiorCultSanctuary']) assert.ok(gate.includes(`!${no}`), no);
  assert.match(gate, /host\.roomEdits\?\.\(\)/);
});
