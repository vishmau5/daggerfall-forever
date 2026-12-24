// @ts-check
// AN INVASION'S FIGHT ON A PLAYER'S OWN DEVICE: the cell's half of DFO's relay (server/src/invasionFights.js), for the one player of a
// single-player game or for everyone in a private co-op game, run by one of them (cityEvents.js says whose). It hears each
// fighter's `in` and `hit`, keeps the fight by the brain (net/invasion/invasionBrain.js) and answers in the cell's words.
import { newInvasionFight, joinInvasion, applyInvasionHit, stepInvasion, invasionStateOf, invasionResume, invasionEarned, invasionFrom, INVASION_TICK_MS, INVASION_NATIVE_PER_M } from '../../net/invasion/invasionBrain.js';
import { validInvasionIn } from '../../net/invasion/invasionWire.js';
import { mapPixelOfWire } from '../../net/wire.js';
import { cityEventBegun, familyOf, CITY_INVASION } from './cityEventLaw.js';

/** @typedef {{ sub: string, name: string, x: number, z: number, dd: boolean }} Body feet in native units */
/**
 * `event()` the event live now; `bodies()` every player this game knows; `say(word, to)` a word to one (`to` its id) or to all;
 * `fell(event, subs)` the boss down, `subs` who earned it; `boss(event)` it rises.
 * @param {{ event: () => any, bodies: () => Body[], say: (word: any, to?: string|null) => void, fell: (event: any, subs: string[]) => void, boss?: (event: any) => void, now: () => number, rand?: () => number }} o
 */
export function createInvasionCell({ event, bodies, say, fell, boss = () => {}, now, rand = Math.random }) {
  /** @type {any} */ let fight = null;
  /** @type {any} */ let last = null;   // the last state another player's game said, to take the fight up from
  let beatAt = -Infinity, bossSaid = false;
  const live = () => { const e = event(); return e?.tb === CITY_INVASION && cityEventBegun(e, now()) ? e : null; };
  const kinds = (/** @type {any} */ e) => { const f = /** @type {any} */ (familyOf(e)); return { id: e.id, mt: [...f.kinds], b: f.boss }; };
  const spot = (/** @type {Body} */ b) => ({ x: (b.x - fight.sx) / INVASION_NATIVE_PER_M, z: (b.z - fight.sz) / INVASION_NATIVE_PER_M });
  const settle = (/** @type {any} */ e) => {
    if (fight.boss && !bossSaid) { bossSaid = true; boss(e); }
    if (!fight.fell || fight.paid) return;
    fight.paid = true;
    say(invasionStateOf(fight));
    fell(e, Object.keys(fight.players).filter((sub) => invasionEarned(fight, sub)));
  };
  return {
    /** A fighter's word. @param {string} sub @param {any} word */
    hear(sub, word) {
      const m = validInvasionIn(word), e = live(), t = now();
      if (!m) return;
      if (!e || e.id !== m.id) { say({ k: 'no', id: m.id, m: 'gone' }, sub); return; }
      if (fight && fight.id !== e.id) fight = null;
      const body = bodies().find((b) => b.sub === sub && !b.dd) ?? null;
      if (fight) for (const said of invasionResume(fight, t)) say(said);
      if (m.k === 'in') {
        const [px, py] = body ? mapPixelOfWire(body.x, body.z) : [NaN, NaN];
        if (!body || px !== e.px || py !== e.py) { say(fight ? invasionStateOf(fight) : { k: 'no', id: e.id, m: 'far' }, sub); return; }
        if (!fight) { fight = last?.id === e.id && !last.fl ? invasionFrom(last, kinds(e), t) : newInvasionFight({ ev: kinds(e), sx: Math.round(body.x), sz: Math.round(body.z), now: t }); last = null; bossSaid = !!fight.boss; }
        joinInvasion(fight, sub, body.name, m.lv, t);
        say(invasionStateOf(fight), sub);
        return;
      }
      if (!fight?.players[sub] || fight.fell) return;
      applyInvasionHit(fight, sub, m.d, m.r, body ? spot(body) : null, t, m.i);
      settle(e);
    },
    /** A frame's beat. */
    tick() {
      const t = now(), e = live();
      if (!e) { fight = null; return; }
      if (!fight || fight.id !== e.id || fight.fell || (t - beatAt < INVASION_TICK_MS && t >= beatAt)) return;
      beatAt = t;
      if (t < fight.beatAt) fight.beatAt = t;
      const here = bodies().map((b) => ({ sub: b.sub, ...spot(b), dead: b.dd }));
      for (const said of stepInvasion(fight, t, here, rand)) say(said);
      settle(e);
    },
    /** A state another player's game said: what this one would take the fight up from. @param {any} state */
    heard(state) { if (state?.k === 'st') last = state; },
    drop() { fight = null; bossSaid = false; },
    fight: () => fight,
  };
}
