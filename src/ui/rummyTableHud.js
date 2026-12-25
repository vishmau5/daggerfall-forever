// @ts-check
// RUMMY (Daggerfall Ultimate): THE PANEL at the tavern's card table. It wears the Hold'em panel's own class and sheet
// (ui/card/cardTableHud.js, dressed by ui/card/cardPanelKit.js), so every skin and theme dresses it; its own words are the
// hand's and the melds'. Two halves: `rummyHudModel` is pure - every label and enabled flag decided there -
// and `createRummyTableHud` paints it and hands presses back.
//
// Not a DFU member: Daggerfall Unity has no card games.
import { t } from '../systems/textManager.js';
import { bestMelds, meldOf, meldFor, mayDiscard } from '../systems/rummy/rummyLaw.js';
import { rankOf, suitOf } from '../net/card/cardLaw.js';
import { paintFace, paintBack } from '../render/cardFaces.js';
import { cardFace, CARD_TABLE_CSS } from './card/cardTableHud.js';
import { dressCardPanel, foldWords } from './card/cardPanelKit.js';
import { swallowPresses } from './ownPresses.js';
import { GAMBIT_PRESS, GAMBIT_HEADS, pressStandCost, resultGold, resultHead, stakeLabel, stakeWhat, tierName } from './gambitTableWords.js';

export const playRummyWord = () => t('cards.rummy.press.play', 'Play Rummy');
const forFunWord = () => t('cards.kingsGambit.guide.onlineFun.head', 'For fun');
const cardsHeld = (/** @type {number} */ n) => t('cards.rummy.held', '{n, plural, one {# card} other {# cards}}', { n });
const nameOf = (/** @type {number} */ c) => cardFace(c).text;

/** The hand in its shown order: the melds it holds first, then by suit and rank. @param {number[]} hand */
export function handOrder(hand) {
  const melds = bestMelds(hand);
  const held = new Set(melds.flat());
  const rest = hand.filter((c) => !held.has(c)).sort((a, b) => suitOf(a) - suitOf(b) || rankOf(a) - rankOf(b));
  return [...melds, rest].filter((g) => g.length);
}

/** The regular's last act, said. @param {any} last @param {string} name */
export function lastLine(last, name) {
  switch (last?.do) {
    case 'deck':
      return t('cards.rummy.log.deck', '{name} draws from the deck.', { name });
    case 'take':
      return t('cards.rummy.log.take', '{name} takes {card}.', { name, card: nameOf(last.card) });
    case 'lay':
      return t('cards.rummy.log.lay', '{name} lays down {cards}.', { name, cards: last.cards.map(nameOf).join(', ') });
    case 'add':
      return t('cards.rummy.log.add', '{name} adds {card} to a meld.', { name, card: nameOf(last.card) });
    case 'discard':
      return t('cards.rummy.log.discard', '{name} discards {card}.', { name, card: nameOf(last.card) });
    default:
      return '';
  }
}

/**
 * The panel's model. At the setup: `foes` the regulars (`forFun`: no gold tonight), `foe` the one chosen, `stakes` their
 * picks, `stake` the gold chosen (0 for fun). At a game: `session` (systems/rummy/rummyTableSession.js) and the cards
 * `picked`.
 * @param {{session?: any, foes?: {name: string, tier: string}[], foe?: number, stakes?: {m: number, gold: number, enabled: boolean}[], stake?: number, picked?: Set<number>, log?: string[]}} m
 */
export function rummyHudModel({ session = null, foes = [], foe = 0, stakes = [], stake = 0, picked = new Set(), log = [] }) {
  const title = t('cards.rummy.title', 'Rummy');
  const holdem = { id: 'holdem', label: GAMBIT_PRESS.holdem, enabled: true };
  if (!session) {
    const name = foes[foe]?.name ?? '';
    return {
      phase: 'setup',
      title,
      message: t(
        'cards.rummy.rules',
        'Make sets of 3 or 4 cards of one rank, or runs of 3 or more in one suit. Each turn, draw a card, lay down what you can, then discard one. The first to empty their hand wins.',
      ),
      tone: null,
      choices: [
        { head: GAMBIT_HEADS.regulars, of: foes.map((f, i) => ({ id: 'foe', value: i, label: `${f.name} - ${tierName(f.tier)}`, chosen: i === foe, enabled: true })) },
        {
          head: GAMBIT_HEADS.stake,
          of: [
            { id: 'stake', value: 0, label: forFunWord(), chosen: stake === 0, enabled: true },
            ...stakes.map((s) => ({ id: 'stake', value: s.gold, label: stakeLabel(s.m, s.gold), chosen: stake === s.gold, enabled: s.enabled })),
          ],
        },
      ],
      what: stake > 0 ? stakeWhat(stake, name) : null,
      actions: [
        { id: 'deal', label: t('cards.rummy.press.deal', 'Deal'), enabled: !!name, kind: 'primary' },
        holdem,
        { id: 'stand', label: GAMBIT_PRESS.stand, enabled: true, kind: 'quiet' },
      ],
      log: [],
    };
  }
  const st = session.state;
  const over = session.over();
  const name = session.seats[1].name;
  const mine = !over && st.turn === 0;
  const drawing = mine && st.step === 'draw';
  const playing = mine && st.step === 'play';
  const cards = st.hands[0].filter((/** @type {number} */ c) => picked.has(c));
  const one = cards.length === 1 ? cards[0] : null;
  const barred = playing && one !== null && !mayDiscard(st, one);
  const canAdd = playing && one !== null && meldFor(st.melds, one) >= 0;
  const message = over
    ? [
        over.winner === null ? t('cards.iliac.verdict.drawn', 'A draw') : resultHead(over),
        over.by === 'count'
          ? t('cards.rummy.count', 'The deck ran out. Points left in hand: you {mine}, {name} {theirs}.', { mine: over.points[0], theirs: over.points[1], name })
          : '',
        resultGold(over, session.stake, name),
      ]
        .filter(Boolean)
        .map((s) => (/[.!?。！？]$/.test(s) ? s : `${s}.`))
        .join(' ')
    : drawing
      ? t('cards.rummy.step.draw', 'Your turn. Draw from the deck or take the top discard.')
      : barred && !canAdd
        ? t('cards.rummy.step.taken', 'You cannot discard the card you just took.')
        : playing
          ? t('cards.rummy.step.play', 'Choose cards to lay down or add to a meld, then discard one to end your turn.')
          : t('cards.rummy.step.wait', '{name} is thinking...', { name });
  const take = t('cards.rummy.press.take', 'Take the discard');
  const deck = t('cards.rummy.press.deck', 'Draw from the deck');
  return {
    phase: over ? 'over' : 'playing',
    title,
    message,
    tone: mine ? 'turn' : over ? null : 'wait',
    foe: { name, held: cardsHeld(st.hands[1].length), turn: !over && st.turn === 1, won: over?.winner === 1, cards: over ? handOrder(st.hands[1]).flat() : null },
    deck: { held: cardsHeld(st.stock.length), enabled: drawing, title: deck },
    pile: { card: st.discard[st.discard.length - 1] ?? null, enabled: drawing && st.discard.length > 0, title: take },
    melds: st.melds.map((/** @type {number[]} */ m) => m.slice()),
    hand: handOrder(st.hands[0]).map((g) => ({ meld: !!meldOf(g), cards: g.map((c) => ({ card: c, picked: picked.has(c) })) })),
    live: playing,
    actions: over
      ? [
          { id: 'again', label: GAMBIT_PRESS.again, enabled: true, kind: 'primary' },
          holdem,
          { id: 'stand', label: GAMBIT_PRESS.leave, enabled: true, kind: 'quiet' },
        ]
      : [
          ...(drawing
            ? [
                { id: 'deck', label: deck, enabled: true, kind: 'primary' },
                { id: 'take', label: take, enabled: st.discard.length > 0 },
              ]
            : [
                { id: 'lay', label: t('cards.rummy.press.lay', 'Lay down'), enabled: playing && !!meldOf(cards) },
                { id: 'add', label: t('cards.rummy.press.add', 'Add to a meld'), enabled: canAdd },
                { id: 'discard', label: t('cards.rummy.press.discard', 'Discard'), enabled: playing && one !== null && !barred, kind: 'primary' },
              ]),
          session.stake > 0
            ? { id: 'stand', label: pressStandCost(session.stake), enabled: true, kind: 'warn' }
            : { id: 'stand', label: GAMBIT_PRESS.stand, enabled: true, kind: 'quiet' },
        ],
    log: log.slice(-6),
  };
}

const STYLE_ID = 'dfrummy-style';
/** The hand's and the melds' own places, over the Hold'em sheet. */
export const RUMMY_CSS = `
.dfcards.dfrummy .rummy-choices{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 6px}
.dfcards.dfrummy .rummy-head{margin-top:6px;font-size:12px;color:var(--cp-dim)}
.dfcards.dfrummy .rummy-pile{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--cp-word)}
.dfcards.dfrummy .rummy-melds{display:flex;flex-wrap:wrap;gap:6px 12px;flex:1 1 100%}
.dfcards.dfrummy .rummy-melds:empty{display:none}
.dfcards.dfrummy .rummy-group{display:flex}
.dfcards.dfrummy .rummy-melds .card-face + .card-face{margin-left:-10px}
.dfcards.dfrummy .rummy-hand{display:flex;flex-wrap:wrap;gap:10px 12px;padding:10px 0 2px}
.dfcards.dfrummy .rummy-hand .rummy-group{flex-wrap:wrap;gap:4px}
.dfcards.dfrummy .rummy-hand .rummy-ready{box-shadow:0 3px 0 #c08a3e}
.dfcards.dfrummy .rummy-hand .card-face.painted,.dfcards.dfrummy .rummy-hand .card-face.painted canvas{width:44px;height:62px}
.dfcards.dfrummy .card-face:is(.rummy-live,.rummy-draw){cursor:pointer;touch-action:manipulation}
.dfcards.dfrummy .card-face:is(.rummy-live,.rummy-draw):focus-visible{outline:2px solid #f3cf86;outline-offset:2px}
.dfcards.dfrummy .card-face.rummy-draw{box-shadow:0 0 0 2px #f3cf86}
.dfcards.dfrummy .card-face.rummy-picked{transform:translateY(-8px);box-shadow:0 0 0 2px #f3cf86,2px 4px 0 rgba(0,0,0,.45)}
.dfcards.dfrummy.collapsed .rummy-hand{display:none}
@media (max-height:480px) and (max-width:599px){.dfcards.dfrummy .rummy-hand .card-face.painted,.dfcards.dfrummy .rummy-hand .card-face.painted canvas{width:36px;height:51px}}
`;

/**
 * The panel in the page. `onPress(id, value)`: 'foe' and 'stake' with the choice, 'pick' with a card, and the actions'
 * own ids. @param {{onPress: (id: string, value?: number) => void, doc?: any}} p
 */
export function createRummyTableHud({ onPress, doc = document }) {
  if (doc.getElementById && !doc.getElementById(STYLE_ID)) {
    const s = doc.createElement('style');
    s.id = STYLE_ID;
    s.textContent = CARD_TABLE_CSS + RUMMY_CSS;
    (doc.head ?? doc.body)?.append(s);
  }
  dressCardPanel(doc);
  const root = doc.createElement('div');
  root.className = 'dfcards dfrummy';
  swallowPresses(root);
  doc.body?.append(root);
  let alive = true,
    collapsed = false,
    /** @type {string|null} */ shown = null;
  const el = (/** @type {string} */ tag, /** @type {string} */ cls = '', /** @type {any} */ text = null) => {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  /** A press on something that is no button: the pointer, Enter and Space. */
  const pressable = (/** @type {any} */ n, /** @type {string} */ key, /** @type {() => void} */ go) => {
    n.setAttribute?.('role', 'button');
    n.setAttribute?.('tabindex', '0');
    n.setAttribute?.('data-key', key);
    n.addEventListener('click', go);
    n.addEventListener('keydown', (/** @type {any} */ e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault?.();
      e.stopPropagation?.();
      go();
    });
    return n;
  };
  const cardEl = (/** @type {number} */ c, cls = '', w = 32, h = 45) => {
    const face = cardFace(c);
    const cv = doc.createElement('canvas');
    const ctx = cv.getContext?.('2d');
    const n = el('span', `card-face${ctx ? ' painted' : ''}${face.back ? ' back' : ''}${cls}`, ctx ? null : face.text);
    n.title = face.title;
    n.setAttribute?.('aria-label', face.title);
    if (ctx) {
      cv.width = w * 2;
      cv.height = h * 2;
      if (face.back) paintBack(ctx, cv.width, cv.height);
      else paintFace(ctx, c, cv.width, cv.height);
      n.append(cv);
    }
    return n;
  };
  const foldToggle = () => {
    const fold = el('span', 'fold');
    const say = () => {
      root.className = ['dfcards', 'dfrummy', collapsed ? 'collapsed' : ''].filter(Boolean).join(' ');
      fold.textContent = collapsed ? '+' : '−';
      foldWords(fold, collapsed);
      fold.setAttribute?.('aria-expanded', String(!collapsed));
    };
    say();
    return pressable(fold, 'fold', () => {
      collapsed = !collapsed;
      say();
    });
  };
  return {
    root,
    /** @param {any} m rummyHudModel's */
    render(m) {
      if (!alive) return;
      const key = JSON.stringify(m);
      if (key === shown) return;
      shown = key;
      const focus = root.contains?.(doc.activeElement) ? doc.activeElement?.getAttribute?.('data-key') : null;
      const scroll = root.scrollTop;
      root.replaceChildren();
      const head = el('h3', 'tablehead');
      head.append(el('span', 'tabletitle', m.title), foldToggle());
      root.append(head);
      if (m.foe) {
        const seats = el('div', 'seats');
        const seat = el('div', `seat${m.foe.turn ? ' to-act' : ''}${m.foe.won ? ' won' : ''}`);
        seat.append(el('div', 'nm', m.foe.name), el('div', 'st', m.foe.held));
        if (m.foe.cards?.length) {
          const row = el('div', 'rummy-group');
          row.append(...m.foe.cards.map((/** @type {number} */ c) => cardEl(c)));
          seat.append(row);
        }
        seats.append(seat);
        root.append(seats);
        const board = el('div', 'board');
        const live = (/** @type {boolean} */ on) => (on ? ' rummy-draw' : '');
        const deck = el('div', 'rummy-pile');
        const back = cardEl(-1, live(m.deck.enabled));
        if (m.deck.enabled) {
          back.setAttribute?.('aria-label', m.deck.title);
          pressable(back, 'c-deck', () => onPress('deck'));
        }
        deck.append(back, el('span', '', m.deck.held));
        board.append(deck);
        if (m.pile.card !== null) {
          const top = cardEl(m.pile.card, live(m.pile.enabled));
          if (m.pile.enabled) pressable(top, 'c-pile', () => onPress('take'));
          const pile = el('div', 'rummy-pile');
          pile.append(top);
          board.append(pile);
        }
        const melds = el('div', 'rummy-melds');
        for (const meld of m.melds) {
          const g = el('div', 'rummy-group');
          g.append(...meld.map((/** @type {number} */ c) => cardEl(c)));
          melds.append(g);
        }
        board.append(melds);
        root.append(board);
      }
      for (const c of m.choices ?? []) {
        root.append(el('div', 'rummy-head', c.head));
        const row = el('div', 'rummy-choices');
        for (const o of c.of) {
          const b = el('button', '', o.label);
          if (o.chosen) b.dataset.kind = 'primary';
          b.setAttribute?.('aria-pressed', String(!!o.chosen));
          b.setAttribute?.('data-key', `${o.id}-${o.value}`);
          b.disabled = !o.enabled;
          b.addEventListener('click', () => o.enabled && onPress(o.id, o.value));
          row.append(b);
        }
        root.append(row);
      }
      if (m.what) root.append(el('div', 'tablenote', m.what));
      root.append(el('div', `msg${m.tone ? ` ${m.tone}` : ''}`, m.message));
      if (m.hand) {
        const hand = el('div', 'rummy-hand');
        for (const g of m.hand) {
          const box = el('div', `rummy-group${g.meld ? ' rummy-ready' : ''}`);
          for (const c of g.cards) {
            const n = cardEl(c.card, `${m.live ? ' rummy-live' : ''}${c.picked ? ' rummy-picked' : ''}`, 44, 62);
            if (m.live) {
              pressable(n, `h-${c.card}`, () => onPress('pick', c.card));
              n.setAttribute?.('aria-pressed', String(c.picked));
            }
            box.append(n);
          }
          hand.append(box);
        }
        root.append(hand);
      }
      const acts = el('div', 'tableacts');
      for (const a of m.actions) {
        const b = el('button', '', a.label);
        if (a.kind) b.dataset.kind = a.kind;
        b.setAttribute?.('data-key', a.id);
        b.disabled = !a.enabled;
        b.addEventListener('click', () => a.enabled && onPress(a.id));
        acts.append(b);
      }
      root.append(acts);
      if (m.log.length) {
        const log = el('div', 'log');
        log.append(...m.log.map((/** @type {string} */ line) => el('div', '', line)));
        root.append(log);
        log.scrollTop = log.scrollHeight ?? 0;
      }
      root.scrollTop = scroll;
      if (focus) root.querySelector?.(`[data-key="${focus}"]`)?.focus?.();
    },
    destroy() {
      if (!alive) return;
      alive = false;
      root.remove?.();
    },
  };
}
