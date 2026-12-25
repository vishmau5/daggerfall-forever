// @ts-check
// RUMMY (Daggerfall Ultimate): A GAME AGAINST A TAVERN REGULAR - pure, DOM-free, clocked by the `now` it is handed. The
// player is side 0, the regular side 1. The regular sees only what a player at the table sees: their own hand, the pile's
// top and the melds. Their tier is The King's Gambit's (systems/gambit/gambitPatrons.js tierFor): its least stake, and its
// share of blunders. A win pays the stake back and as much again; level points at the count give it back.
import { dealRummy, rummyAct, bestMelds, meldFor, mayDiscard, handPoints, cardPoints } from './rummyLaw.js';
import { rankOf, suitOf } from '../../net/card/cardLaw.js';
import { GAMBIT_WIN_PAYS } from '../gambit/gambitTableSession.js';

/** The regular's pause before each act. */
export const RUMMY_PAUSE_MS = 1100;

/** @typedef {import('./rummyLaw.js').RummyState} RummyState */
/** @typedef {import('./rummyLaw.js').RummyAct} RummyAct */

/** The points a hand keeps once its melds are down. */
const loose = (/** @type {number[]} */ hand) => handPoints(hand) - bestMelds(hand).reduce((a, m) => a + handPoints(m), 0);

/** How near a card is to a meld: the others of its rank, and its suit within two ranks. */
const ties = (/** @type {number[]} */ hand, /** @type {number} */ c) =>
  hand.filter((x) => x !== c && (rankOf(x) === rankOf(c) || (suitOf(x) === suitOf(c) && Math.abs(rankOf(x) - rankOf(c)) <= 2))).length;

/** The regular's next act. @param {RummyState} st @param {number} side @param {number} blunder @param {() => number} rand32 @returns {RummyAct} */
export function regularAct(st, side, blunder, rand32) {
  const hand = st.hands[side];
  const slip = (rand32() >>> 0) / 2 ** 32 < blunder;
  if (st.step === 'draw') {
    const top = st.discard[st.discard.length - 1];
    const useful = top !== undefined && (meldFor(st.melds, top) >= 0 || loose([...hand, top]) < loose(hand) + cardPoints(top));
    return { do: useful && !slip ? 'take' : 'deck' };
  }
  const [meld] = bestMelds(hand);
  if (meld) return { do: 'lay', cards: meld };
  const add = hand.find((c) => meldFor(st.melds, c) >= 0);
  if (add !== undefined) return { do: 'add', card: add };
  const may = hand.filter((c) => mayDiscard(st, c));
  if (slip) return { do: 'discard', card: may[(rand32() >>> 0) % may.length] };
  const worth = (/** @type {number} */ c) => cardPoints(c) - 6 * ties(hand, c);
  return { do: 'discard', card: may.reduce((a, c) => (worth(c) > worth(a) ? c : a)) };
}

export class RummyTableSession {
  /** @param {{player: string, regular: {name: string, tier: {blunder: number}}, stake?: number, rand32: () => number, now: number}} p */
  constructor({ player, regular, stake = 0, rand32, now }) {
    /** The chairs, as the drawn regulars read them (world/card/cardRegulars.js regularsToStand). */
    this.seats = [
      { kind: 'player', name: player },
      { kind: 'patron', name: regular.name },
    ];
    this.blunder = regular.tier.blunder;
    this.stake = stake;
    this.rand32 = rand32;
    this.state = dealRummy(rand32);
    this.actAt = now + RUMMY_PAUSE_MS;
    /** @type {RummyAct & {card?: number}|null} the regular's last act, its card where the table saw it */ this.last = null;
    this.gaveUp = false;
  }
  playing() {
    return !this.state.over && !this.gaveUp;
  }
  /** Who won and how, or null while the game is on. */
  over() {
    if (this.gaveUp) return { winner: 1, by: 'forfeit' };
    return this.state.over;
  }
  /** The player's act: null, or why it was refused. @param {RummyAct} act @param {number} now */
  act(act, now) {
    if (!this.playing()) return 'over';
    const no = rummyAct(this.state, 0, act, this.rand32);
    if (!no) this.actAt = now + RUMMY_PAUSE_MS;
    return no;
  }
  /** The regular acts when their pause is up; answers whether they did. @param {number} now */
  tick(now) {
    if (!this.playing() || this.state.turn !== 1 || now < this.actAt) return false;
    const act = regularAct(this.state, 1, this.blunder, this.rand32);
    const top = this.state.discard[this.state.discard.length - 1];
    if (rummyAct(this.state, 1, act, this.rand32)) throw new Error('the regular broke the rules of rummy');
    this.last = act.do === 'take' ? { ...act, card: top } : act;
    this.actAt = now + RUMMY_PAUSE_MS;
    return true;
  }
  forfeit() {
    if (this.playing()) this.gaveUp = true;
  }
  /** What the gold does, once decided: `pay` to the player, `net` what the regular paid out. */
  settlement() {
    const o = this.over();
    if (!o) return null;
    if (o.winner === null) return { pay: this.stake, net: 0 };
    return o.winner === 0 ? { pay: this.stake * GAMBIT_WIN_PAYS, net: this.stake } : { pay: 0, net: -this.stake };
  }
}
