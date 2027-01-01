// The typed line of the talk window (ui/enhanced/enhancedTalk.js, systems/aiTalk/) and the look controls (ui/enhanced/lookPanel.js), on the page.
import '../chargenDom.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { byClass } from '../chargenDom.mjs';
import { mountEnhancedTalk } from '../../src/ui/enhanced/enhancedTalk.js';
import { lookControls } from '../../src/ui/enhanced/lookPanel.js';

const modelOf = (typed) => ({ conversation: ['Hail.'], conversationSelected: 0, copyIndexes: new Set(), topics: [], topicMode: 'none', selected: -1, done: false, hooks: { npcName: 'Orla', typed, tone: () => 1 }, _talkOption: null, _lastCategory: null, press() {}, input() {}, selectConversation() {} });
const wait = () => new Promise((r) => setTimeout(r, 5));

test('OW1 no typed line with it off; with it on, the words go, the wait shows, and the answer joins the talk', async () => {
  const off = document.createElement('div'), v = mountEnhancedTalk(off, { model: modelOf(null) });
  assert.equal(byClass(off, 'talk-own').length, 0); v.destroy();
  let answer = () => {}, closed = 0; const said = [];
  const typed = { busy: false, ready: () => true, note: () => 'What you type goes to h.', close: () => { closed++; }, say(w) { said.push(w); this.busy = true; return new Promise((r) => { answer = (x) => { this.busy = false; r(x); }; }); } };
  const host = document.createElement('div'), model = modelOf(typed), view = mountEnhancedTalk(host, { model });
  const row = () => byClass(host, 'talk-own')[0], field = () => row().children[0], note = () => byClass(host, 'talk-own-note')[0].textContent;
  assert.equal(note(), 'What you type goes to h.');
  field().value = 'Good day'; const kept = field();
  row().onsubmit({ preventDefault() {} }); await wait();
  assert.deepEqual(said, ['Good day']); assert.match(note(), /Orla is thinking/); assert.equal(field(), kept, 'the one field, over every repaint');
  answer({ said: 'Good day', text: 'And to you.' }); await wait();
  assert.deepEqual(model.conversation.slice(1), [{ text: 'Good day', kind: 'question' }, { text: 'And to you.', kind: 'answer' }]); assert.equal(field().value, '');
  field().value = 'Again'; row().onsubmit({ preventDefault() {} }); await wait(); answer({ said: 'Again', failed: 'No answer (401).' }); await wait();
  assert.equal(note(), 'No answer (401).'); assert.equal(field().value, 'Again', 'the words stay, to be sent again'); assert.equal(model.conversation.length, 3);
  row().onsubmit({ preventDefault() {} }); await wait(); view.destroy(); answer({ said: 'x', text: 'late' }); await wait();
  assert.equal(closed, 1); assert.equal(model.conversation.length, 3, 'nothing is said to a closed window');
});

test("OW2 the look controls: height and build for every body, and said plainly when there are no 3D heads to choose", async () => {
  const got = []; const c = lookControls({ who: { race: 'Nord', gender: 'male', faceIndex: 0 }, look: null, onChange: (l) => got.push(l) });
  for (let i = 0; i < 100 && !byClass(c, 'look-note').length; i++) await wait();
  assert.match(byClass(c, 'look-note')[0].textContent, /Morrowind/);
  const pulls = byClass(c, 'look-row').map((r) => r.children[1]); assert.equal(pulls.length, 2);
  pulls[0].value = '1.08'; pulls[0].oninput(); assert.deepEqual(got.at(-1), { head: -1, hair: -1, height: 1.08, build: 1 });
  pulls[0].value = '1'; pulls[0].oninput(); assert.equal(got.at(-1), null, 'back to plain is no look at all');
});
