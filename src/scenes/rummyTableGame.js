// @ts-check
// RUMMY (Daggerfall Ultimate): THE GAME ON THE SEAT of a tavern's card table (scenes/worldModes.js opens and closes it, as
// it does the table's other games). A regular's tier, least stake and night are The King's Gambit's: one book
// (`entity.gambitPurses`, which the save already keeps) for both games, so a regular pays out one night's gold and no
// more. The stake is taken at the deal and held by the table; the save waits on it (`staked`). Where the regulars play for
// fun (`friendly`), no gold moves. A load's road settles nothing: the save predates the deal.
//
// Not a DFU member: Daggerfall Unity has no card games.
import { RummyTableSession } from '../systems/rummy/rummyTableSession.js';
import { rummyHudModel, createRummyTableHud, lastLine } from '../ui/rummyTableHud.js';
import { tierFor } from '../systems/gambit/gambitPatrons.js';
import { GAMBIT_STAKE_MULTS, gambitNightLeft, gambitPursesAfter, stakeOf } from '../systems/gambit/gambitTableSession.js';
import { resultGold } from '../ui/gambitTableWords.js';
import { goldAmount, deductGold, addGold } from '../systems/court.js';

/**
 * @param {{entity: any, say: (x: string) => void, holdCursor: () => () => boolean, relock?: () => void, rand32: () => number,
 *   now: () => number, day: () => number, key: string, friendly: boolean, regulars: {name: string, seed: number, chair: number}[],
 *   onHoldem: () => void, onStand: () => void, doc?: any}} d
 */
export function openRummyTableGame(d) {
  const regs = d.regulars.map((r) => ({ ...r, tier: tierFor(r.seed) }));
  /** @type {{session: RummyTableSession|null, foe: number, stake: number, picked: Set<number>, log: string[], settled: boolean, closed: boolean}} */
  const g = { session: null, foe: 0, stake: 0, picked: new Set(), log: [], settled: false, closed: false };
  const foe = () => regs[g.foe];
  /** The stakes the regular plays for, each open while the purse and the regular's night cover it. */
  const stakes = () => {
    const r = foe();
    if (d.friendly || !r) return [];
    const most = Math.min(goldAmount(d.entity), gambitNightLeft(d.entity.gambitPurses, d.key, d.day(), r.name, r.tier));
    return GAMBIT_STAKE_MULTS.map((m) => ({ m, gold: stakeOf(r.tier, m), enabled: stakeOf(r.tier, m) <= most }));
  };
  const release = d.holdCursor();
  const hud = createRummyTableHud({ onPress: (id, v) => press(id, v), ...(d.doc ? { doc: d.doc } : {}) });
  const paint = () =>
    hud.render(
      rummyHudModel({
        session: g.session,
        foes: regs.map((r) => ({ name: r.name, tier: r.tier.key })),
        foe: g.foe,
        stakes: g.session ? [] : stakes(),
        stake: g.stake,
        picked: g.picked,
        log: g.log,
      }),
    );
  /** The gold, once and as the game is decided. */
  function settle() {
    const s = g.session,
      over = s?.over(),
      gold = s?.settlement();
    if (!s || !over || !gold || g.settled) return;
    g.settled = true;
    const r = foe();
    if (gold.pay > 0) addGold(d.entity, gold.pay);
    if (gold.net) d.entity.gambitPurses = gambitPursesAfter(d.entity.gambitPurses, d.key, d.day(), r.name, gold.net);
    d.say(resultGold(over, s.stake, r.name));
  }
  function deal() {
    const r = foe();
    if (!r) return;
    // the purse and the night are read again at the press: either may have shrunk since the stake was chosen
    if (g.stake > 0 && !stakes().some((s) => s.gold === g.stake && s.enabled)) {
      g.stake = 0;
      return;
    }
    if (g.stake > 0) deductGold(d.entity, g.stake);
    g.session = new RummyTableSession({ player: d.entity.name || '', regular: r, stake: g.stake, rand32: d.rand32, now: d.now() });
    g.settled = false;
    g.picked.clear();
    g.log = [];
  }
  function press(/** @type {string} */ id, /** @type {number} */ value = 0) {
    if (g.closed) return;
    if (id === 'stand') return d.onStand();
    const s = g.session;
    if (id === 'holdem' && !s?.playing()) return d.onHoldem();
    if (!s) {
      if (id === 'foe' && regs[value]) {
        g.foe = value;
        g.stake = 0;
      } else if (id === 'stake' && (value === 0 || stakes().some((x) => x.gold === value && x.enabled))) g.stake = value;
      else if (id === 'deal') deal();
    } else if (id === 'again') {
      if (!s.playing()) {
        g.session = null;
        if (!stakes().some((x) => x.gold === g.stake && x.enabled)) g.stake = 0;
      }
    } else if (id === 'pick') {
      if (!g.picked.delete(value) && s.state.hands[0].includes(value)) g.picked.add(value);
    } else {
      const cards = s.state.hands[0].filter((c) => g.picked.has(c));
      /** @type {import('../systems/rummy/rummyLaw.js').RummyAct|null} */
      const act =
        id === 'deck' || id === 'take' ? { do: id } : id === 'lay' ? { do: 'lay', cards } : (id === 'add' || id === 'discard') && cards.length === 1 ? { do: id, card: cards[0] } : null;
      if (act && s.act(act, d.now()) === null) g.picked.clear();
      settle();
    }
    paint();
  }
  paint();
  return {
    g,
    press,
    /** The regular's turn of the table. @param {number} now */
    frame(now) {
      const s = g.session;
      if (g.closed || !s?.tick(now)) return;
      g.log = [...g.log, lastLine(s.last, foe().name)].slice(-6);
      settle();
      paint();
    },
    /** The game's regular as the chairs draw them: the session and their chair, or null between games. */
    seated: () => (g.session && !g.closed ? { session: g.session, chair: foe().chair } : null),
    /** Whether gold is down on the table. */
    staked: () => !g.closed && !!g.session?.playing() && g.session.stake > 0,
    /** The game closes, one under way given up. `concede` false is a load's road: nothing settles. Once. */
    close({ concede = true } = {}) {
      if (g.closed) return;
      if (concede && g.session?.playing()) {
        g.session.forfeit();
        settle();
      }
      g.closed = true;
      hud.destroy();
      if (release?.()) d.relock?.();
    },
  };
}
