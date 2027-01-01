// The player's own look (characters/bodyLook.js): what may be worn, what the body is built from, and what a save keeps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanLook, lookFace, lookKey, walksBoth } from '../../src/characters/bodyLook.js';
import { facePools, playerBodyRows } from '../../src/formats/morrowind/mwFirstPerson.js';
import { armBuildOptsOf, armIdentityOf, armsStandFor, saveArmsEntity } from '../../src/combat/weapon/weaponRig.js';
import { playerEntity } from '../../src/characters/playerEntity.js';
import { applyCharacter } from '../../src/systems/chargen.js';
import { restorePlayer, snapshotPlayer } from '../../src/systems/save/save.js';
import { ChargenFlow } from '../../src/ui/chargen.js';
import { getConsoleCommand } from '../../src/systems/consoleCommands.js';

const LOOK = { head: 2, hair: -1, height: 1.05, build: 0.9 };
test('LOOK1 a look is kept within bounds, and one that changes nothing is none', () => {
  assert.deepEqual(cleanLook(LOOK), LOOK);
  assert.deepEqual(cleanLook({ head: 1.5, hair: 'x', height: 9, build: NaN }), { head: -1, hair: -1, height: 1.1, build: 1 });
  for (const none of [null, undefined, 4, {}, { head: -1, hair: -1, height: 1, build: 1 }]) assert.equal(cleanLook(none), null);
  assert.equal(lookKey(null), ''); assert.equal(lookKey(LOOK), '2/-1/1.05/0.9');
  assert.equal(lookFace({ height: 1.1 }), null); assert.deepEqual(lookFace(LOOK), { head: 2, hair: -1 });
  assert.equal(walksBoth(lookFace(LOOK)), false); assert.equal(walksBoth({ head: 0, hair: 0 }), true);
});
test('LOOK2 the body wears the head chosen, and the portrait\'s hair where none was', () => {
  const part = (slot, id) => ({ race: 'nord', slot, id, model: `${id}.nif`, skin: true, playable: true, female: false });
  const parts = ['a', 'b', 'c'].flatMap((x) => [part('head', `h${x}`), part('hair', `r${x}`)]);
  const pick = (o) => Object.fromEntries(playerBodyRows(parts, 'nord', false, { faceTable: {}, faceIndex: 1, ...o }).filter((r) => r.slot === 'head' || r.slot === 'hair').map((r) => [r.slot, r.record.id]));
  assert.deepEqual(pick({}), { head: 'hb', hair: 'rb' });
  assert.deepEqual(pick({ walk: lookFace(LOOK) }), { head: 'hc', hair: 'rb' });
  assert.deepEqual(pick({ walk: lookFace(LOOK), faceMatch: { head: 'ha', hair: 'ra' } }), { head: 'hc', hair: 'ra' });
  assert.equal(facePools(parts, 'nord', false).heads.length, 3);
});
test('LOOK3 a changed look is another body: the standing one is built again', () => {
  const me = { race: 'Nord', gender: 'male', faceIndex: 1, items: [], bodyLook: null }, now = armIdentityOf(me), at = { ready: () => true, builtFor: () => now, buildingFor: () => null };
  assert.equal(armsStandFor(me, at), true);
  me.bodyLook = LOOK; assert.equal(armsStandFor(me, at), false);
  const o = armBuildOptsOf(me); assert.deepEqual([o.look, o.npcFace], [LOOK, { head: 2, hair: -1 }]);
  assert.deepEqual(saveArmsEntity({ items: [], race: 'Nord', bodyLook: LOOK }).bodyLook, LOOK);
});
test('LOOK4 chosen in the creator, saved with the character, gone with an older save and a new one', () => {
  const flow = new ChargenFlow([{ name: 'Mage' }]); flow.bodyLook = LOOK; assert.deepEqual(flow.result().bodyLook, LOOK);
  const stats = Object.fromEntries(['strength', 'intelligence', 'willpower', 'agility', 'endurance', 'personality', 'speed', 'luck'].map((k) => [k, 50])), career = { name: 'Mage', hitPointsPerLevel: 8, primarySkills: [0, 1, 2], majorSkills: [3, 4, 5], minorSkills: [6, 7, 8, 9, 10, 11] };
  applyCharacter(playerEntity, career, 0, { stats, skills: new Array(35).fill(10), bodyLook: LOOK }); playerEntity.items ??= [];
  assert.deepEqual(playerEntity.bodyLook, LOOK);
  const snap = JSON.parse(JSON.stringify(snapshotPlayer(playerEntity))); assert.deepEqual(snap.bodyLook, LOOK);
  playerEntity.bodyLook = null; restorePlayer(playerEntity, snap); assert.deepEqual(playerEntity.bodyLook, LOOK);
  delete snap.bodyLook; restorePlayer(playerEntity, snap); assert.equal(playerEntity.bodyLook, null);
  playerEntity.bodyLook = LOOK; applyCharacter(playerEntity, career, 0, { stats, skills: new Array(35).fill(10) }); assert.equal(playerEntity.bodyLook, null);
  assert.match(getConsoleCommand('appearance').callback([]), /in the world/);
});
