// DAGGERFALL ULTIMATE: what a co-op game on a private server keeps of the players' own, and what stays off the public ones.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const _store = new Map();
globalThis.localStorage = {
  getItem: (k) => (_store.has(k) ? _store.get(k) : null), setItem: (k, v) => { _store.set(k, String(v)); },
  removeItem: (k) => { _store.delete(k); }, clear: () => _store.clear(), key: (i) => [..._store.keys()][i] ?? null, get length() { return _store.size; },
};
const { isOfflineChaptersActive } = await import('../../src/systems/offlineChapters.js');
const { ownWorld } = await import('../../src/systems/online/ownWorld.js');
const { nemesisMayRise, nemesisOn } = await import('../../src/systems/revenant/nemesis.js');
const { MOBILE_TYPES: M } = await import('../../src/characters/mobile/mobileTypes.js');
const { whereIs } = await import('../../src/ui/settings/settingsMap.js');
const { onlineForcedModSetting } = await import('../../src/systems/online/onlineLane.js');

const was = Object.getOwnPropertyDescriptor(globalThis, 'location');
const page = (search, server) => {
  Object.defineProperty(globalThis, 'location', { value: { search }, configurable: true, writable: true });
  if (server) globalThis.__dffPrivateServer = server; else delete globalThis.__dffPrivateServer;
};
afterEach(() => { if (was) Object.defineProperty(globalThis, 'location', was); else delete globalThis.location; delete globalThis.__dffPrivateServer; });

test('CO-OP the guild chapters and notice boards: on alone and on a private server, each player\'s own; off on the public ones', () => {
  page('');
  assert.equal(isOfflineChaptersActive(), true, 'alone');
  page('?online', 'ws://127.0.0.1:7777');
  assert.equal(ownWorld(), true);
  assert.equal(isOfflineChaptersActive(), true, 'a private server');
  page('?online=1');
  assert.equal(isOfflineChaptersActive(), false, 'a public one');
  const w = readFileSync(new URL('../../src/scenes/world.js', import.meta.url), 'utf8');
  assert.match(w, /const noticeBook = cloudPlay[^\n]*\n\s*\? createNoticeBook\(/, 'the service\'s boards with the service alone');
  assert.match(w, /const hallDoor = cloudPlay \? accountRoll\(/);
  assert.doesNotMatch(w, /!onlineOn && isOfflineChaptersActive\(\)|!params\.has\('online'\) && isOfflineChaptersActive\(\)/, 'no second question that shuts them in co-op');
});

test('NEMESIS any foe with a mind may rise - never one that wears a name already (a friend\'s, or one forgotten), never on a public server', () => {
  page('');
  assert.equal(nemesisOn(), true);
  assert.equal(nemesisMayRise({ mobileType: M.Orc }), true);
  assert.equal(nemesisMayRise({ mobileType: M.Orc, revenant: { id: null, name: 'Grushnak the Butcher' } }), false, 'a friend\'s');
  assert.equal(nemesisMayRise({ mobileType: M.Orc, revenant: { id: 'gone-1' } }), false, 'a forgotten one');
  page('?online=1');
  assert.equal(nemesisMayRise({ mobileType: M.Orc }), false);
});

test('FORTS their switch stands on the settings screen, and both players of a co-op game stand among the same walls and garrisons', () => {
  assert.equal(whereIs('feat:mod-fortsofdaggerfall')?.section?.id, 'encounters');
  assert.equal(onlineForcedModSetting('fortsofdaggerfall', 'Enabled', '?online=1'), true);
  assert.equal(onlineForcedModSetting('fortsofdaggerfall', 'People', '?online=1'), true);
  assert.equal(onlineForcedModSetting('fortsofdaggerfall', 'Quests', '?online=1'), undefined, 'the quests are each player\'s');
});
