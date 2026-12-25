// RUMMY: the rules, and a regular who keeps them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCard } from '../../src/net/card/cardLaw.js';
import { meldOf, bestMelds, dealRummy, rummyAct, handPoints, meldFor } from '../../src/systems/rummy/rummyLaw.js';
import { regularAct, RummyTableSession, RUMMY_PAUSE_MS } from '../../src/systems/rummy/rummyTableSession.js';

const C = (s) => s.split(' ').filter(Boolean).map((x) => { const c = parseCard(x); assert.ok(c !== null, x); return c; });
const source = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0; }; };
const at = (o) => ({ hands: [[], []], stock: C('2c 3c'), discard: C('9d'), melds: [], turn: 0, step: 'draw', taken: null, recycles: 0, over: null, ...o });

test('melds: sets and runs, the ace at either end and never round the corner', () => {
  for (const ok of ['7c 7d 7h', '7c 7d 7h 7s', '4s 3s 5s', 'As 2s 3s', 'Ks As Qs']) assert.ok(meldOf(C(ok)), ok);
  for (const no of ['7c 7d', '7c 7d 8h', 'Ks As 2s', '3s 4s 5h', '3s 4s 6s']) assert.equal(meldOf(C(no)), null, no);
  assert.equal(meldOf([5, 5, 5]), null, 'a card twice');
});

test('the best melds share no card', () => {
  const hand = C('7c 7d 7h 8h 9h Th 2c');
  const got = bestMelds(hand);
  assert.equal(handPoints(got.flat()), 48, 'all but the deuce: 7c 7d 7h and 8h 9h Th');
  assert.equal(new Set(got.flat()).size, got.flat().length);
});

test('a turn: draw first, the card taken from the pile stays, the last card out wins', () => {
  const st = at({ hands: [C('5c 6c'), C('Kh Kd')], discard: C('9d 4c') });
  assert.equal(rummyAct(st, 0, { do: 'discard', card: C('5c')[0] }, source(1)), 'step');
  assert.equal(rummyAct(st, 1, { do: 'deck' }, source(1)), 'turn');
  assert.equal(rummyAct(st, 0, { do: 'take' }, source(1)), null);
  assert.equal(rummyAct(st, 0, { do: 'discard', card: C('4c')[0] }, source(1)), 'taken');
  assert.equal(rummyAct(st, 0, { do: 'lay', cards: C('4c 5c Kh') }, source(1)), 'cards', 'not a card of the other hand');
  assert.equal(rummyAct(st, 0, { do: 'lay', cards: C('6c 4c 5c') }, source(1)), null);
  assert.deepEqual(st.over, { winner: 0, by: 'out', points: [0, 20] });
});

test('a card is added to a meld on the table; the last card held may be the one just taken', () => {
  const st = at({ hands: [C('7s'), C('Kh')], melds: [C('7c 7d 7h')], discard: C('2d') });
  assert.equal(meldFor(st.melds, C('7s')[0]), 0);
  rummyAct(st, 0, { do: 'take' }, source(1));
  assert.equal(rummyAct(st, 0, { do: 'add', card: C('7s')[0] }, source(1)), null);
  assert.equal(rummyAct(st, 0, { do: 'discard', card: C('2d')[0] }, source(1)), null);
  assert.equal(st.over.winner, 0);
});

test('the deck run out: the pile made a deck once, then the hands counted, level a draw', () => {
  const st = at({ hands: [C('Ac 5d'), C('Kh')], stock: C('8c'), discard: C('9d 3h') });
  rummyAct(st, 0, { do: 'deck' }, source(1));
  rummyAct(st, 0, { do: 'discard', card: C('8c')[0] }, source(1));
  assert.deepEqual([st.recycles, st.stock.length, st.discard.length, st.over], [1, 2, 1, null]);
  const end = (theirs) => { const s = at({ hands: [C('Ac 5d'), C(theirs)], stock: C('8c'), recycles: 1 }); rummyAct(s, 0, { do: 'deck' }, source(1)); rummyAct(s, 0, { do: 'discard', card: C('8c')[0] }, source(1)); return s.over; };
  assert.deepEqual(end('Kh'), { winner: 0, by: 'count', points: [6, 10] });
  assert.equal(end('6h').winner, null);
  assert.equal(end('2h').winner, 1);
});

test('1000 games between regulars: every one lawful and ended, no card lost, the sharper regular ahead', () => {
  let sharp = 0, dull = 0;
  for (let seed = 1; seed <= 1000; seed++) {
    const r = source(seed), st = dealRummy(r);
    for (let n = 0; !st.over; n++) {
      assert.ok(n < 2000, `seed ${seed} never ends`);
      assert.equal(rummyAct(st, st.turn, regularAct(st, st.turn, st.turn === 0 ? 0 : 0.35, r), r), null);
      const all = [...st.hands.flat(), ...st.stock, ...st.discard, ...st.melds.flat()];
      assert.equal(new Set(all).size, 52);
      assert.equal(all.length, 52);
    }
    if (st.over.winner === 0) sharp++;
    if (st.over.winner === 1) dull++;
  }
  assert.ok(sharp > dull * 1.15, `${sharp} to ${dull}`);
});

test('the session: the regular waits their pause; giving up loses the stake, a win pays it twice', () => {
  const make = () => new RummyTableSession({ player: 'You', regular: { name: 'Ana', tier: { blunder: 0 } }, stake: 50, rand32: source(3), now: 0 });
  const s = make();
  s.state.turn = 1;
  assert.equal(s.tick(RUMMY_PAUSE_MS - 1), false);
  assert.equal(s.tick(RUMMY_PAUSE_MS), true);
  assert.ok(s.last);
  assert.equal(s.settlement(), null);
  s.forfeit();
  assert.deepEqual(s.settlement(), { pay: 0, net: -50 });
  const w = make();
  w.state.over = { winner: 0, by: 'out', points: [0, 9] };
  assert.deepEqual(w.settlement(), { pay: 100, net: 50 });
  w.state.over = { winner: null, by: 'count', points: [9, 9] };
  assert.deepEqual(w.settlement(), { pay: 50, net: 0 });
});
