// THE PLAYER'S OWN MUSIC BY PLACE (src/systems/ownMusic.js) and the by-place player's rules (mods/modAudioRegistry.js).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { MUSIC_ENV } from '../../src/systems/song/songManager.js';
import { MOD_MUSIC_CATEGORIES, _resetModAudioRegistry, categoriesHere, registerModMusicCategory, setModMusicTestHooks, setModMusicTrackObserver, tickModMusicFrame } from '../../src/systems/mods/modAudioRegistry.js';
import { MUSIC_PLACES, addOwnMusic, ownMusicCount, removeOwnMusic, songType } from '../../src/systems/ownMusic.js';

/** Just enough of IndexedDB: one store, answers on the next turn. */
function fakeDb() {
  const map = new Map();
  const st = { put: (v, k) => { map.set(k, v); return {}; }, get: (k) => ({ result: map.get(k) }), getAllKeys: () => ({ result: [...map.keys()] }), delete: (k) => { map.delete(k); return {}; } };
  const later = (o, name) => { setTimeout(() => o[name]?.(), 0); return o; };
  return { map, open: () => later({ result: { createObjectStore() {}, transaction: () => later({ objectStore: () => st }, 'oncomplete') } }, 'onsuccess') };
}
const turn = () => new Promise((r) => setTimeout(r, 5));
const played = [], els = [];
beforeEach(() => {
  _resetModAudioRegistry(); played.length = 0; els.length = 0;
  setModMusicTestHooks({ createAudio: () => { const e = { play: () => Promise.resolve(), pause() {} }; els.push(e); return e; }, createObjectUrl: () => 'blob:x', revokeObjectUrl: () => {} });
  setModMusicTrackObserver((x) => played.push(`${x.category}:${x.track}`));
});

test('OWN MUSIC: every place offered is one the player knows, and every place of the game asks for one', () => {
  for (const p of MUSIC_PLACES) assert.ok(MOD_MUSIC_CATEGORIES.includes(p), p);
  for (const e of Object.values(MUSIC_ENV)) assert.equal(categoriesHere(e).at(-1), 'explore', e);
  assert.equal(categoriesHere(MUSIC_ENV.DungeonInterior)[0], 'dungeon'); assert.equal(categoriesHere(MUSIC_ENV.Tavern)[0], 'tavern');
  assert.equal(categoriesHere(MUSIC_ENV.TempleGood)[0], 'temple'); assert.equal(categoriesHere(MUSIC_ENV.Shop)[0], 'interior');
  assert.deepEqual([categoriesHere(MUSIC_ENV.City), categoriesHere(MUSIC_ENV.City, true), categoriesHere(MUSIC_ENV.Wilderness, true)], [['town', 'explore'], ['night', 'town', 'explore'], ['night', 'explore']]);
  assert.deepEqual([songType('A b.MP3'), songType('x.ogg'), songType('cover.jpg'), songType('')], ['audio/mpeg', 'audio/ogg', null, null]);
});
test('OWN MUSIC: songs are kept, played at their place, and taken away again', async () => {
  const db = globalThis.indexedDB = fakeDb();
  const song = (name) => new File([new Uint8Array(8)], name);
  assert.deepEqual(await addOwnMusic('dungeon', [song('deep.mp3'), song('cover.jpg'), new File([], 'empty.ogg')]), { added: 1, refused: ['cover.jpg', 'empty.ogg'] });
  assert.deepEqual([ownMusicCount('dungeon'), ownMusicCount('town'), ownMusicCount(), [...db.map.keys()]], [1, 0, 1, ['dungeon/deep.mp3']]);
  assert.equal(tickModMusicFrame({ environment: MUSIC_ENV.City, nowMs: 0 }), false, 'a place without songs keeps the game\'s');
  assert.equal(tickModMusicFrame({ environment: MUSIC_ENV.DungeonInterior, nowMs: 0 }), true);
  await turn();
  assert.deepEqual(played, ['dungeon:own-music:dungeon/deep.mp3']);
  assert.equal(await removeOwnMusic('dungeon'), 0);
  assert.equal(tickModMusicFrame({ environment: MUSIC_ENV.DungeonInterior, nowMs: 0 }), false);
  delete globalThis.indexedDB;
});
test('OWN MUSIC: the battle\'s music holds between blows, and a file that will not play is not asked for again', async () => {
  const track = (id) => ({ id, loadBytes: () => new Uint8Array(4) });
  registerModMusicCategory('m', 'battle', [track('b1')]); registerModMusicCategory('m', 'dungeon', [track('d1'), track('d2')]);
  const go = async (inCombat, nowMs) => { const r = tickModMusicFrame({ inCombat, environment: 'dungeonInterior', nowMs }); await turn(); return r; };
  await go(true, 1000); await go(false, 2000);
  assert.deepEqual(played, ['battle:b1'], 'a second after the last foe it still plays');
  await go(false, 60000); assert.match(played.at(-1), /^dungeon:/); assert.equal(played.length, 2);
  els.at(-1).onerror(); await go(false, 61000); els.at(-1).onerror();
  assert.equal(new Set(played.slice(1)).size, 2, 'the other one was tried');
  assert.equal(await go(false, 62000), false, 'then the game\'s own music'); assert.equal(played.length, 3);
});
