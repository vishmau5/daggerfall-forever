// @ts-check
// RUMMY (Daggerfall Ultimate): THE RULES of the tavern's rummy - pure, DOM-free. Two players, ten cards each, one deck.
// A turn: draw from the deck or the discard pile, lay down melds (a set, or a run with the ace low or high), add cards to
// any meld on the table, discard one. An empty hand wins. The card just taken from the pile is not discarded that turn,
// unless it is the last one held. The deck run out is remade from the pile RECYCLES_MAX times, then the hands are counted
// (ace 1, courts 10): the fewest points win, level points a draw.
// Not a DFU member: Daggerfall Unity has no card games.
import { rankOf, suitOf, isCard, shuffleDeck } from '../../net/card/cardLaw.js';
import { drawBelow } from '../../net/dice.js';

export const RUMMY_HAND = 10;
export const RECYCLES_MAX = 1;
const ACE = 12;

/** @typedef {{hands: number[][], stock: number[], discard: number[], melds: number[][], turn: number, step: 'draw'|'play', taken: number|null, recycles: number, over: {winner: number|null, by: 'out'|'count', points: number[]}|null}} RummyState */
/** @typedef {{do: 'deck'}|{do: 'take'}|{do: 'lay', cards: number[]}|{do: 'add', card: number, meld?: number}|{do: 'discard', card: number}} RummyAct */

export const cardPoints = (/** @type {number} */ c) => (rankOf(c) === ACE ? 1 : Math.min(10, rankOf(c) + 2));
export const handPoints = (/** @type {number[]} */ hand) => hand.reduce((a, c) => a + cardPoints(c), 0);

/** The cards as a meld in its order, or null when they are none. @param {number[]} cards @returns {number[]|null} */
export function meldOf(cards) {
  if (!Array.isArray(cards) || cards.length < 3 || !cards.every(isCard) || new Set(cards).size !== cards.length) return null;
  if (cards.every((c) => rankOf(c) === rankOf(cards[0]))) return cards.slice().sort((a, b) => suitOf(a) - suitOf(b));
  if (!cards.every((c) => suitOf(c) === suitOf(cards[0]))) return null;
  for (const low of [true, false]) {
    const at = (/** @type {number} */ c) => (low && rankOf(c) === ACE ? -1 : rankOf(c));
    const run = cards.slice().sort((a, b) => at(a) - at(b));
    if (run.every((c, i) => i === 0 || at(c) === at(run[i - 1]) + 1)) return run;
  }
  return null;
}

/** The first meld on the table `card` may join, or -1. @param {number[][]} melds @param {number} card */
export const meldFor = (melds, card) => melds.findIndex((m) => !!meldOf([...m, card]));

/** Every meld a hand holds. @param {number[]} hand */
function meldsIn(hand) {
  /** @type {number[][]} */ const out = [];
  for (let r = 0; r < 13; r++) {
    const set = hand.filter((c) => rankOf(c) === r);
    if (set.length >= 3) out.push(set);
    if (set.length === 4) for (const c of set) out.push(set.filter((x) => x !== c));
  }
  for (let s = 0; s < 4; s++) {
    // the ace stands at both ends: -1 and 12
    const at = new Map(hand.filter((c) => suitOf(c) === s).map((c) => [rankOf(c), c]));
    if (at.has(ACE)) at.set(-1, /** @type {number} */ (at.get(ACE)));
    for (let from = -1; from <= 10; from++) {
      const run = [];
      for (let r = from; at.has(r) && run.length < 13; r++) {
        run.push(/** @type {number} */ (at.get(r)));
        if (run.length >= 3) out.push(run.slice());
      }
    }
  }
  return out;
}

/** The melds that leave a hand the fewest points, none sharing a card. @param {number[]} hand @returns {number[][]} */
export function bestMelds(hand) {
  const all = meldsIn(hand);
  /** @type {number[][]} */ let best = [];
  let most = 0;
  const walk = (/** @type {number} */ i, /** @type {number[][]} */ got, /** @type {Set<number>} */ used, /** @type {number} */ pts) => {
    if (pts > most) {
      most = pts;
      best = got;
    }
    for (let k = i; k < all.length; k++) {
      if (all[k].some((c) => used.has(c))) continue;
      walk(k + 1, [...got, all[k]], new Set([...used, ...all[k]]), pts + handPoints(all[k]));
    }
  };
  walk(0, [], new Set(), 0);
  return best;
}

/** A game dealt: ten cards each, one turned up, the first turn by the table's coin. @param {() => number} rand32 @returns {RummyState} */
export function dealRummy(rand32) {
  const deck = shuffleDeck(rand32);
  return {
    hands: [deck.splice(0, RUMMY_HAND), deck.splice(0, RUMMY_HAND)],
    discard: deck.splice(0, 1),
    stock: deck,
    melds: [],
    turn: drawBelow(2, rand32),
    step: 'draw',
    taken: null,
    recycles: 0,
    over: null,
  };
}

/** Whether the side to act may discard `card` now. @param {RummyState} st @param {number} card */
export const mayDiscard = (st, card) =>
  st.step === 'play' && st.hands[st.turn].includes(card) && (card !== st.taken || st.hands[st.turn].length === 1);

/**
 * One act of `side`: null when taken (the state changed in place), else why it was refused (nothing changed).
 * @param {RummyState} st @param {number} side @param {RummyAct} act @param {() => number} rand32
 * @returns {null|'over'|'turn'|'step'|'cards'|'taken'}
 */
export function rummyAct(st, side, act, rand32) {
  if (st.over) return 'over';
  if (side !== st.turn) return 'turn';
  const hand = st.hands[side];
  const drop = (/** @type {number[]} */ cards) => (st.hands[side] = hand.filter((c) => !cards.includes(c)));
  const out = () => {
    if (st.hands[side].length) return false;
    st.over = { winner: side, by: 'out', points: st.hands.map(handPoints) };
    return true;
  };
  if (act.do === 'deck' || act.do === 'take') {
    if (st.step !== 'draw') return 'step';
    const c = (act.do === 'deck' ? st.stock : st.discard).pop();
    if (c === undefined) return 'cards';
    hand.push(c);
    st.taken = act.do === 'take' ? c : null;
    st.step = 'play';
    return null;
  }
  if (st.step !== 'play') return 'step';
  if (act.do === 'lay') {
    const meld = meldOf(act.cards);
    if (!meld || !meld.every((c) => hand.includes(c))) return 'cards';
    drop(meld);
    st.melds.push(meld);
    out();
    return null;
  }
  if (act.do === 'add') {
    const k = act.meld ?? meldFor(st.melds, act.card);
    const meld = hand.includes(act.card) && st.melds[k] ? meldOf([...st.melds[k], act.card]) : null;
    if (!meld) return 'cards';
    drop([act.card]);
    st.melds[k] = meld;
    out();
    return null;
  }
  if (act.do !== 'discard' || !hand.includes(act.card)) return 'cards';
  if (!mayDiscard(st, act.card)) return 'taken';
  drop([act.card]);
  st.discard.push(act.card);
  if (out()) return null;
  st.turn = 1 - side;
  st.step = 'draw';
  st.taken = null;
  if (!st.stock.length) {
    if (st.recycles < RECYCLES_MAX && st.discard.length > 1) {
      st.recycles++;
      st.stock = shuffleDeck(rand32, st.discard.splice(0, st.discard.length - 1));
    } else {
      const points = st.hands.map(handPoints);
      st.over = { winner: points[0] === points[1] ? null : points[0] < points[1] ? 0 : 1, by: 'count', points };
    }
  }
  return null;
}
