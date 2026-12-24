// @ts-check
// SOLO-SERPENT (Daggerfall Ultimate): THE SEA SERPENT IN SINGLE PLAYER - the relay's half of its fight (server/src/index.js _serpentIn,
// _serpentFrame, _serpentTick, _serpentFall) run on this device, as the Oblivion Gate's is (systems/gate/solo/soloGateRoom.js).
//
// The fight's own screen code (scenes/serpentHost.js) and its link (net/serpent/serpentLink.js) are left as they are: this room takes the words
// the host would send the relay and answers with the words the relay would send back. The serpent is the same pure brain
// (net/serpent/serpentBrain.js). The clock is the game's own, so a paused game pauses the fight, and it rises at 05:00 game time.
//
// Left out: many ships and their seats, the hull counted twice, the hub, the account service. The receipt is minted unsigned - it carries the
// seed the hoard is rolled from on this device.
import { SERPENT_SEAM } from '../../../net/bossSeam.js';
import { ADMIT_R, ENGAGE_R, FAN_R, SERPENT_TICK_MS, SERPENT_SLEEP_MS, serpentResume, serpentWreck, coilWord, serpentEarnedBy } from '../../../net/serpent/serpentBrain.js';
import { serpentAt, serpentAdmits, serpentHolds, serpentBossOf, serpentRiseYaw, SERPENT_DIVE_MS } from '../../../net/serpent/serpentLaw.js';
import { mintSerpentReceipt } from '../../../net/serpent/serpentReceipt.js';
import { validSerpentIn, validSerpentOut } from '../../../net/wire.js';

const FELL_KEY = 'dff.soloSerpent.fell';
const FELL_KEEP = 12;
const rand01 = () => Math.random();
const rand32 = () => (Math.random() * 4294967296) >>> 0;

/**
 * @param {{
 *   now: () => number,                                     the game's clock, as relay milliseconds
 *   word: (w: any) => void,                                a word to the link
 *   at: (sx: number, sz: number) => ({x: number, z: number}|null),   the player in the site's frame, metres
 *   dead: () => boolean, name: () => string, sub: () => string,
 *   store?: any, wallS?: () => number, rng?: () => number,
 * }} o
 */
export function createSoloSerpentRoom({ now: clock, word, at, dead, name, sub, store = null, wallS = () => Math.floor(Date.now() / 1000), rng = rand01 }) {
  const now = () => Math.floor(clock());
  /** @type {any} */ let f = null;
  let lastBeat = -Infinity, bornAt = 0;
  /** @type {any[]} */ const out = [];
  const key = (day) => `${sub()}|${day}`;
  /** @type {Record<string, number>} */
  let falls = {};
  try { const v = JSON.parse(store?.getItem?.(FELL_KEY) ?? 'null'); if (v && typeof v === 'object' && !Array.isArray(v)) falls = v; } catch { /* none kept */ }
  const keepFalls = () => {
    falls = Object.fromEntries(Object.entries(falls).slice(-FELL_KEEP));
    try { store?.setItem?.(FELL_KEY, JSON.stringify(falls)); } catch { /* storage full: this session's alone */ }
  };

  const say = (/** @type {any} */ fr) => {
    const w = validSerpentOut({ t: 'serpent', ...fr, ...(f && fr.sx === undefined ? { sx: f.sx, sz: f.sz } : {}) });
    if (w) out.push(w);
  };
  const fan = (/** @type {any[]} */ frames) => { for (const fr of frames ?? []) if (fr.k !== 'fell') say(fr); };
  const body = () => {
    const p = f ? at(f.sx, f.sz) : null;
    return p && Number.isFinite(p.x) && Number.isFinite(p.z) ? { sub: sub(), x: p.x, z: p.z, dead: !!dead(), ts: now() } : null;
  };

  function fall() {
    if (!f?.fell || f.said) return;
    f.said = true;
    const me = sub(), g = f;
    falls[key(g.day)] = g.fell.at;
    keepFalls();
    say({ k: 'fell', d: g.day, at: g.fell.at, top: g.fell.top, n: g.fell.n, ...(g.fell.dm ? { dm: g.fell.dm } : {}) });
    if (!SERPENT_SEAM.earned(g, me)) return;
    const p = g.players[me];
    mintSerpentReceipt({ d: g.day, b: g.boss, s: me, c: rand32(), x: serpentEarnedBy(g, me), h: p.hl, l: p.lv }, null, { subtle: globalThis.crypto?.subtle, nowS: wallS() })
      .then((r) => { g.rc = r; if (f === g) say({ k: 'rcpt', r }); })
      .catch((e) => console.warn('[solo serpent] receipt refused', e?.message ?? e));
  }

  /** The relay's `in`: its waters entered - the fight born at the first, the ship joined to it. */
  function enter(/** @type {any} */ m) {
    const t = now(), day = serpentAt(t).day, me = sub();
    const no = (why) => say({ k: 'no', m: why });
    if (m.d !== day || !serpentHolds(day, t)) { no('the serpent is gone'); return; }
    if (falls[key(day)] !== undefined && !(f?.day === day && f.said)) { no('it is already slain'); return; }
    if (dead()) return;
    const p = at(m.sx, m.sz);
    if (!p) return;
    const off = Math.hypot(p.x, p.z);
    if (off > ADMIT_R) { no('too far from its waters'); return; }
    if (!f || f.day !== day || f.sx !== m.sx || f.sz !== m.sz) {
      if (!serpentAdmits(day, t)) { no('the serpent is gone'); return; }
      f = SERPENT_SEAM.new({ day, now: t, soundAt: serpentAt(t).soundAt, boss: serpentBossOf(day).id, sx: m.sx, sz: m.sz, yaw: serpentRiseYaw(day) });
      lastBeat = bornAt = t;
    }
    const ok = SERPENT_SEAM.join(f, me, (name() || 'You').slice(0, 24), m.lv, t, new Set([me]), { hl: m.hl, admits: serpentAdmits(day, t), near: off <= ENGAGE_R });
    say(SERPENT_SEAM.stateOf(f));
    if (!ok) no(f.fell ? 'it is already slain' : 'the serpent is gone');
    else if (f.rc) say({ k: 'rcpt', r: f.rc });
  }

  return {
    /** What the host sends the relay, answered as the relay's cell answers it. True: the word was taken. */
    send(/** @type {any} */ frame) {
      const m = validSerpentIn(frame);
      if (!m) return false;
      try {
        if (m.k === 'in') { enter(m); return true; }
        const me = sub();
        if (!f?.players?.[me] || m.k === 'vt' || m.k === 'site') return true;
        const t = now();
        fan(serpentResume(f, t));
        if (m.k === 'hit') {
          const b = body();
          fan(SERPENT_SEAM.hit(f, me, m.d, m.r, b && !b.dead ? { x: b.x, z: b.z } : null, t, null, { z: m.z }));
          if (f.fell) fall();
        } else if (m.k === 'wr') {
          /** @type {any[]} */ const said = [];
          serpentWreck(f, me, m.w, t, said);
          fan(said);
        } else fan(coilWord(f, me, m.k, m.i, m.x, m.z, t));
      } catch (e) { console.warn('[solo serpent] word', /** @type {any} */ (e)?.message ?? e); }
      return true;
    },
    /** A frame: the words owed said, the brain's beat while the player is about its waters. */
    tick() {
      if (out.length) for (const w of out.splice(0)) { try { word(w); } catch (e) { console.warn('[solo serpent] said', /** @type {any} */ (e)?.message ?? e); } }
      if (!f) return;
      const t = now();
      if (t < bornAt - 1000 || t >= f.soundAt + SERPENT_DIVE_MS) { f = null; return; }   // its day over - or a load that turned the clock back
      if (f.fell || f.gone || t - lastBeat < SERPENT_TICK_MS) return;
      const b = body();
      if (!b || Math.hypot(b.x, b.z) > FAN_R) return;   // nobody to see it: it sleeps, and is taken up where it was
      try {
        if (t - lastBeat > SERPENT_SLEEP_MS) fan(serpentResume(f, t));
        lastBeat = t;
        fan(SERPENT_SEAM.step(f, t, [b], rng));
        if (f.fell) fall();
      } catch (e) { console.warn('[solo serpent] beat', /** @type {any} */ (e)?.message ?? e); }
    },
    /** When this character's serpent of `day` fell, or null. */
    fellAt: (/** @type {number} */ day) => falls[key(day)] ?? null,
    /** Another save, another world: the fight let go. */
    reset() { f = null; out.length = 0; },
    /** The fight, for tests. */
    fight: () => f,
  };
}
