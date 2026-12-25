// RUMMY: the panel's model, the gold, and the game played by its presses on a fake page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCard } from '../../src/net/card/cardLaw.js';
import { openRummyTableGame } from '../../src/scenes/rummyTableGame.js';
import { regularAct } from '../../src/systems/rummy/rummyTableSession.js';
import { rummyHudModel, handOrder } from '../../src/ui/rummyTableHud.js';
import { goldAmount } from '../../src/systems/court.js';
import { gambitNightPaid } from '../../src/systems/gambit/gambitTableSession.js';

const C = (s) => s.split(' ').map(parseCard);
const node = (tag) => ({
  tag, children: [], on: {}, dataset: {}, style: {}, attrs: {}, className: '', textContent: '', removed: false,
  append(...n) { this.children.push(...n); }, replaceChildren() { this.children = []; }, remove() { this.removed = true; },
  addEventListener(t, f) { (this.on[t] ??= []).push(f); }, setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k] ?? null; },
  fire(t, e = {}) { for (const f of this.on[t] ?? []) f({ stopPropagation() {}, preventDefault() {}, ...e }); },
});
const fakeDoc = () => ({ body: node('body'), head: node('head'), createElement: node, getElementById: () => null, activeElement: null });
const all = (n) => [n, ...n.children.flatMap(all)];
function rig({ gold = 1000, friendly = false, seed = 5 } = {}) {
  let a = seed;
  const doc = fakeDoc(), said = [], entity = { name: 'Mac', goldPieces: gold, items: [] };
  const clock = { now: 0, stood: 0, holdem: 0, freed: 0 };
  const game = openRummyTableGame({
    entity, doc, say: (x) => said.push(x), holdCursor: () => () => { clock.freed++; return true; }, rand32: () => (a = (Math.imul(a, 1664525) + 1013904223) >>> 0),
    now: () => clock.now, day: () => 3, key: 'inn', friendly, regulars: [{ name: 'Ana', seed: 11, chair: 2 }, { name: 'Bo', seed: 12, chair: 3 }],
    onHoldem: () => clock.holdem++, onStand: () => clock.stood++,
  });
  const panel = () => doc.body.children[0];
  const button = (label) => all(panel()).find((n) => n.tag === 'button' && n.textContent.startsWith(label));
  return { game, entity, said, clock, panel, button, press: (label) => { const b = button(label); assert.ok(b && !b.disabled, label); b.fire('click'); } };
}
const least = (r) => r.game.g.session?.stake ?? Number(all(r.panel()).find((n) => n.attrs['data-key']?.startsWith('stake-') && n.attrs['data-key'] !== 'stake-0').attrs['data-key'].slice(6));

test('the hand is shown melds first; only what the rules take is offered', () => {
  assert.deepEqual(handOrder(C('Kd 7c 2c 7d 7h')), [C('7c 7d 7h').sort((a, b) => a - b), C('2c Kd')]);
  const st = { hands: [C('7c 7d 7h 2c 9s'), C('Kh')], stock: C('3c'), discard: C('4c'), melds: [C('3s 4s 5s')], turn: 0, step: 'play', taken: C('9s')[0], over: null };
  const session = { state: st, stake: 0, over: () => st.over, seats: [{}, { name: 'Ana' }] };
  const on = (picked) => Object.fromEntries(rummyHudModel({ session, picked: new Set(C(picked)) }).actions.map((x) => [x.id, x.enabled]));
  assert.deepEqual(on('7c 7d 7h'), { lay: true, add: false, discard: false, stand: true });
  assert.deepEqual(on('2c'), { lay: false, add: false, discard: true, stand: true });
  assert.equal(on('9s').discard, false, 'just taken');
  assert.match(rummyHudModel({ session, picked: new Set(C('9s')) }).message, /just took/);
  assert.doesNotMatch(JSON.stringify(rummyHudModel({ session })), new RegExp(`"card":${C('Kh')[0]}\\b`), 'their hand is never in the model while the game is on');
});

test('a staked game: the gold held at the deal, the save waiting, a win paid and booked to the regular\'s night', () => {
  const r = rig();
  const stake = least(r);
  r.press('×1');
  r.press('Deal');
  assert.equal(goldAmount(r.entity), 1000 - stake);
  assert.ok(r.game.staked());
  assert.equal(r.game.seated().chair, 2);
  Object.assign(r.game.g.session.state, { turn: 0, step: 'draw', hands: [C('2c'), C('Kh')], stock: C('9c 5d') });
  r.game.press('deck');
  assert.match(all(r.panel()).find((n) => n.className.startsWith('msg')).textContent, /Choose cards/);
  Object.assign(r.game.g.session.state, { hands: [C('5d'), C('Kh')] });
  r.game.press('pick', C('5d')[0]);
  r.press('Discard');
  assert.equal(r.game.g.session.over().winner, 0);
  assert.equal(goldAmount(r.entity), 1000 + stake);
  assert.equal(gambitNightPaid(r.entity.gambitPurses, 'inn', 3, 'Ana'), stake);
  assert.ok(!r.game.staked());
  r.press('Play again');
  assert.ok(r.button('Deal'));
  r.game.close();
  assert.equal(goldAmount(r.entity), 1000 + stake, 'paid once');
});

test('leaving mid-game loses the stake; a load settles nothing; the cursor is let go once', () => {
  const r = rig();
  const stake = least(r);
  r.press('×1');
  r.press('Deal');
  r.press('Stand up and lose');
  assert.equal(r.clock.stood, 1);
  r.game.close();
  r.game.close();
  assert.equal(goldAmount(r.entity), 1000 - stake);
  assert.equal(gambitNightPaid(r.entity.gambitPurses, 'inn', 3, 'Ana'), -stake);
  assert.equal(r.clock.freed, 1);
  assert.ok(r.panel().removed);
  const l = rig();
  l.press('×1');
  l.press('Deal');
  l.game.close({ concede: false });
  assert.deepEqual([l.said.length, l.entity.gambitPurses], [0, undefined]);
});

test('no purse and no regular\'s gold: only a game for fun', () => {
  assert.equal(rig({ gold: 0 }).button('×1').disabled, true);
  const r = rig({ friendly: true });
  assert.equal(r.button('×1'), undefined);
  r.press('Deal');
  r.game.close();
  assert.equal(goldAmount(r.entity), 1000);
});

test('a whole game by the presses alone, the regular playing in the frame', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const r = rig({ seed });
    r.press('Deal');
    const s = r.game.g.session;
    for (let n = 0; s.playing(); n++) {
      assert.ok(n < 3000);
      if (s.state.turn === 1) { r.clock.now += 2000; r.game.frame(r.clock.now); continue; }
      const act = regularAct(s.state, 0, 0, () => 0xffffffff);
      for (const c of act.cards ?? (act.card !== undefined ? [act.card] : [])) all(r.panel()).find((x) => x.attrs['data-key'] === `h-${c}`).fire('click');
      r.press({ deck: 'Draw from', take: 'Take the', lay: 'Lay down', add: 'Add to', discard: 'Discard' }[act.do]);
    }
    assert.ok(r.button('Play again'), 'the end offers another');
    r.press("Play Hold'em instead");
    assert.equal(r.clock.holdem, 1);
  }
});

test('the seat opens, steps, saves behind and closes it (scenes/worldModes.js)', () => {
  const W = readFileSync(new URL('../../src/scenes/worldModes.js', import.meta.url), 'utf8');
  assert.match(W, /id === 'rummy'\) \{ openRummyGame\(\)/);
  assert.match(W, /closeRummyGame\(\{ concede: cashOut \}\)/);
  assert.match(W, /rummyGame\?\.frame\(/);
  assert.match(W, /gambitStaked: .*rummyGame\?\.staked\(\)/);
});
