// THE MAIN STORY PUT AWAY (Daggerfall Ultimate): which quests are the story's, and that a public server's game is never touched.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { isStoryName, putStoryAway, setStoryOffHere, storyOff } from '../../../src/systems/quest/storyOff.js';
import { QuestMachine } from '../../../src/systems/quest/machine.js';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadQuestTables } from '../../../src/systems/quest/tables.js';
import { setPref } from '../../../src/systems/uiPrefs.js';

const VENDOR = join(import.meta.dirname, '../../../vendor/dfu-quests'), text = (f) => readFileSync(f, 'utf8').replace(/^\uFEFF/, '');
loadQuestTables(Object.fromEntries(readdirSync(join(VENDOR, 'Tables')).filter((f) => f.endsWith('.txt')).map((f) => [f.replace('.txt', ''), text(join(VENDOR, 'Tables', f))])));

afterEach(() => { setStoryOffHere(false); setPref('mainStory', false); });
test('the story\'s own files, and nobody else\'s', () => {
  for (const n of ['S0000977', 's0000999', '_BRISIEN', 'S0000001', '_STARTIB', '_STARTHD']) assert.ok(isStoryName(n), n);
  for (const n of ['S0000501', 'S0000106', 'M0B00Y00', '$CUREVAM', '', null]) assert.ok(!isStoryName(n), String(n));
});
test('off alone and among friends, never where the world did not say so; the row brings it back', () => {
  assert.equal(storyOff(), false);
  setStoryOffHere(true); assert.equal(storyOff(), true);
  setPref('mainStory', true); assert.equal(storyOff(), false);
});
test('nothing of it starts by any door, and an older save lets it go', () => {
  let asked = 0; const m = new QuestMachine({ getQuestSourceLines: () => { asked++; return null; } });
  setStoryOffHere(true);
  assert.equal(m.startQuestByName('S0000977'), null); assert.equal(m.scheduleQuestByName('_BRISIEN'), null); assert.equal(asked, 0);
  assert.equal(m.startQuestImmediate({ questName: 'S0000001', start() { throw new Error('started'); } }), null);
  m.startQuestByName('M0B00Y00'); assert.equal(asked, 1);
  const gone = []; const fake = { quests: new Map([[1, { questName: '_BRISIEN' }], [2, { questName: 'M0B00Y00' }]]), removeQuest: (q) => gone.push(q.questName), storyEnded: new Set(['S0000001']), storyStarted: new Set(['_BRISIEN']), spine: { opened: true, ran: true } };
  assert.equal(putStoryAway(fake), 1); assert.deepEqual(gone, ['_BRISIEN']); assert.equal(fake.storyStarted.size + fake.storyEnded.size, 0); assert.equal(fake.spine.ran, false);
  setStoryOffHere(false); assert.equal(putStoryAway(fake), 0);
});
test('a real machine: a story under way is gone with the row off, a side quest stays, and the save after holds none of it', () => {
  const src = (n) => { const f = join(VENDOR, 'Quests', `${n}.txt`); return existsSync(f) ? text(f).split(/\r?\n/) : null; };
  const m = new QuestMachine({ nowSeconds: () => 0, playerLevel: () => 1, getQuestSourceLines: src });
  m.parseQuestForLists = ((parse) => (lines, f) => parse.call(m, lines, f, { headless: true }))(m.parseQuestForLists);
  for (const n of ['S0000977', '_BRISIEN', 'S0000001', 'M0B00Y00']) assert.ok(m.startQuestByName(n), n);
  const names = () => [...m.quests.values()].filter((q) => !q.questTombstoned).map((q) => q.questName);
  assert.equal(names().length, 4); assert.ok(m.storyStarted.size > 0);
  setStoryOffHere(true); assert.equal(putStoryAway(m), 3);
  assert.deepEqual(names(), ['M0B00Y00']); assert.equal(m.storyStarted.size, 0);
  assert.ok(!/BRISIEN/.test(JSON.stringify([...m.quests.values()].filter((q) => !q.questTombstoned).map((q) => q.questName))));
});
