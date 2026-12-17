// Daggerfall Ultimate - OFFLINE OBLIVION GATES. The relay's gate room (server/src/index.js _gateFrame, _gateTick, _gateFall)
// run on this device, so a single-player game gets the gate, the Burning Court and its boss.
//
// The court's own screen code (scenes/gate/gateCourt.js) and its link (net/gate/gateLink.js) are left exactly as they
// are: this room takes the words the court would send the relay (`hit`, `xhit`, `ahit`) and answers with the words the
// relay would send back, folded by the same gateLink. The boss is the same pure brain the relay runs
// (net/gate/gateBrain.js). The clock is the game's own (systems/gate/solo/soloGateClock.js), so the gate rises at
// 19:00 game time, opens 20:00-22:00 and its Wrath comes at midnight, and a paused game pauses the fight.
//
// What the relay did for many fighters and the hub is left out: one fighter (the player), no account service, no
// Discord herald, no rite. The receipt is minted unsigned (the relay does that too without a key) - it only carries the
// seed the spoils are rolled from on this device.
import { newFight, joinFight, applyHit, stepBrain, stateOf, earned, applyCrystalHit, applyHostHit, earnedBy, receiptPortents, COURT_CENTRE, BRAIN_TICK_MS } from '../../../net/gate/gateBrain.js';
import { gateAdmits, gateHolds, gateTimes, gateBossOf, gateModsOf, gatePortentsOf, gateTitheOf, GATE_COLLAPSE_MS } from '../../../net/gate/gateLaw.js';
import { validGateIn, validGateOut } from '../../../net/wire.js';
import { mintReceipt } from '../../../net/gate/gateReceipt.js';

/** The player's peer id in a solo court (the brain names its marked blows' targets by it). */
export const SOLO_PEER_ID = 'soloplayer';
/** How often the court hears its health even when the brain says nothing (the court casts a silent fight out). */
const HEARTBEAT_MS = 1000;
/** The falls kept on the device, so a reload does not stand a gate whose master already fell. */
const FELL_KEY = 'dff.soloGates.fell';
const FELL_KEEP = 12;

const rand01 = () => Math.random();
const rand32 = () => (Math.random() * 4294967296) >>> 0;

/** A fighter's account id the receipt law accepts (4-40 of A-Z a-z 0-9 _ -). */
export function soloSub(characterId) {
  const s = String(characterId ?? '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 34);
  return s.length >= 1 ? `solo-${s}` : 'solo-player';
}

function readFalls(store) {
  try { const v = JSON.parse(store?.getItem?.(FELL_KEY) ?? 'null'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; }
}
function writeFalls(store, falls) {
  try {
    const days = Object.keys(falls).map(Number).sort((a, b) => b - a).slice(0, FELL_KEEP);
    const kept = {};
    for (const d of days) kept[d] = falls[d];
    store?.setItem?.(FELL_KEY, JSON.stringify(kept));
  } catch { /* storage full or blocked: the fall is still said this session */ }
}

/**
 * @param {{
 *   now: () => number,                 the gate clock (relay-clock ms the game's clock maps to)
 *   word: (g: any) => void,            a word to the court's link (gateLink.word)
 *   pos: () => (number[]|null),        the player's feet in the court's dungeon frame, or null
 *   dead: () => boolean,
 *   level: () => number,
 *   name: () => string,
 *   sub: () => string,                 the fighter's account id (soloSub)
 *   store?: Storage|null,
 *   wallS?: () => number,              real epoch seconds, for the receipt's life
 * }} o
 */
export function createSoloGateRoom({ now: clock, word, pos, dead, level, name, sub, store = null, wallS = () => Math.floor(Date.now() / 1000) }) {
  const now = () => Math.floor(clock());   // the relay's clock is whole milliseconds, and the wire holds it to that
  /** @type {Map<number, any>} */ const fights = new Map();
  const out = [];
  let joinedDay = null, lastBeat = -Infinity, lastSaid = -Infinity, primed = false, refusedDay = null;
  const falls = readFalls(store);

  const say = (fr) => {
    const g = validGateOut({ t: 'gate', ...fr });
    if (g) { out.push(g); lastSaid = now(); }
  };
  const fan = (frames) => {
    for (const fr of frames ?? []) {
      if (fr.to != null) { const { to, ...w } = fr; if (to === sub()) say(w); continue; }   // a word for one fighter: the player's alone
      say(fr);
    }
  };
  const body = () => {
    const p = pos();
    if (!p) return null;
    return { sub: sub(), id: SOLO_PEER_ID, x: p[0] - COURT_CENTRE[0], z: p[2] - COURT_CENTRE[2], dead: !!dead() };
  };
  const at = () => { const b = body(); return b && !b.dead ? { x: b.x, z: b.z } : null; };

  function fall(f) {
    if (f.said) return;
    f.said = true;
    const me = sub();
    f.rc = {};
    // the kill said at once (the court's own word, then the hub's for the gate outside); the receipt follows it
    say({ k: 'fell', at: f.fell.at, top: f.fell.top, n: f.fell.n, ...(f.fell.dm ? { dm: f.fell.dm } : {}) });
    say({ k: 'fell', d: f.day, at: f.fell.at, top: f.fell.top, n: f.fell.n });
    falls[f.day] = { at: f.fell.at, top: f.fell.top, n: f.fell.n };
    writeFalls(store, falls);
    if (!earned(f, me)) return;
    mintReceipt({ d: f.day, b: f.boss, s: me, c: rand32(), x: earnedBy(f, me), l: f.players[me].lv, ...(receiptPortents(f) ? { p: receiptPortents(f) } : {}) }, null, { subtle: globalThis.crypto?.subtle, nowS: wallS() })
      .then((r) => { f.rc[me] = r; say({ k: 'rcpt', r }); })
      .catch((e) => console.warn('[solo gate] receipt refused', e?.message ?? e));
  }

  function join(day) {
    const t = now();
    if (!gateHolds(day, t)) { if (refusedDay !== day) { refusedDay = day; say({ k: 'no', m: 'the gate is closed' }); } return false; }
    let f = fights.get(day);
    if (!f) {
      f = newFight(day, t, gateTimes(day).wrathAt, gateBossOf(day).id, gateModsOf(day), gatePortentsOf(day), gateTitheOf(day));
      f.cn = 0;
      fights.set(day, f);
    }
    if (!joinFight(f, sub(), (name() || 'You').slice(0, 24), Math.max(1, level() | 0), t, gateAdmits(day, t), null)) {
      if (refusedDay !== day) {
        refusedDay = day;
        say({ k: 'no', m: f.fell || f.wrath ? 'the gate is closing' : 'the gate is sealed' });
      }
      return false;
    }
    say({ ...stateOf(f), me: 1 });
    const r = f.rc?.[sub()];
    if (r) say({ k: 'rcpt', r });
    lastBeat = t;
    return true;
  }

  return {
    peer: { id: SOLO_PEER_ID },
    /** What the court sends the relay - answered as the relay's gate room answers it. */
    send(frame) {
      const m = validGateIn(frame);
      if (!m) return false;
      if (m.k === 'in' || m.k === 'vt' || m.k === 'heal' || m.k === 'spent' || m.k === 'site') return true;   // the join is the room's own; no count, no allies, no hub
      const f = joinedDay != null ? fights.get(joinedDay) : null;
      if (!f || !f.players[sub()]) return false;
      const t = now(), p = dead() ? null : at();
      try {
        if (m.k === 'xhit') fan(applyCrystalHit(f, sub(), m.c, m.d, m.r, p, t, m.q));
        else if (m.k === 'ahit') fan(applyHostHit(f, sub(), m.i, m.d, m.r, p, t, m.q, rand01));
        else applyHit(f, sub(), m.d, m.r, p, t, m.q, m.b === 1 ? { b: 1 } : undefined);
        if (f.fell && !f.said) fall(f);
      } catch (e) { console.warn('[solo gate] blow', e?.message ?? e); }
      return true;
    },
    /** A frame: the words owed said, the player joined to the court it stands in, the brain's beat. */
    tick(courtDay) {
      if (!primed) {
        primed = true;
        for (const [d, w] of Object.entries(falls)) { const g = validGateOut({ t: 'gate', k: 'fell', d: Number(d), at: w.at, top: w.top, n: w.n }); if (g) out.push(g); }
      }
      if (out.length) { const ws = out.splice(0); for (const g of ws) { try { word(g); } catch (e) { console.warn('[solo gate] word', e?.message ?? e); } } }
      const t = now();
      for (const [d, f] of fights) if (t >= gateTimes(d).wrathAt + GATE_COLLAPSE_MS || (f.said && d !== courtDay)) fights.delete(d);
      if (courtDay == null) { joinedDay = null; refusedDay = null; return; }
      if (joinedDay !== courtDay) { if (!join(courtDay)) return; joinedDay = courtDay; }
      const f = fights.get(courtDay);
      if (!f) return;
      if (t - lastBeat >= BRAIN_TICK_MS) {
        lastBeat = t;
        const b = body();
        try { fan(stepBrain(f, t, b ? [b] : [], rand01)); } catch (e) { console.warn('[solo gate] beat', e?.message ?? e); }
        if (f.fell && !f.said) fall(f);
      }
      if (!f.fell && t - lastSaid >= HEARTBEAT_MS) say({ k: 'hp', h: Math.round(f.hp), m: Math.round(f.max) });
    },
    /** A day's fall as this device keeps it, or null. */
    fellAt: (day) => falls[day]?.at ?? null,
    /** The fight of a day, for tests. */
    fightOf: (day) => fights.get(day) ?? null,
  };
}
