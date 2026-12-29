// @ts-check
// CITY EVENTS (Daggerfall Ultimate): WHEN AND WHERE AN INVASION OR A DRAGON ATTACK COMES, WHO RUNS IT, AND WHAT IT PAYS.
//
// WHEN: one every CITY_EVENT_EVERY_DAYS game days (cityEventLaw.js), told once the player stands outdoors with a city within reach.
// WHO: single player, this game. In private co-op one of the players' games - it tells the event and runs its fight, the others
// send it their words and where they stand (coopBus.js, never a public server's relay). If that player leaves, the lowest id
// left takes it up.
// Not here: the fight on the screen (scenes/invasionField.js, scenes/dragonHost.js).
import { coopId, coopLowest, coopOn, coopHas, coopNameOf, coopPeers, coopOnJoin, coopOnWord, coopSend, coopSendNow, coopUpFor } from '../online/coopBus.js';
import { createInvasionCell } from './invasionCell.js';
import { createDragonCell } from './dragonCell.js';
import { validInvasionOut } from '../../net/invasion/invasionWire.js';
import { validDragonOut } from '../../net/wire.js';
import { CITY_EVENT_EVERY_DAYS, CITY_INVASION, CITY_DRAGON, DWEMER_FAMILY, cityEventBegun, cityEventOver, nearestCity, newCityEvent, validCityEvent } from './cityEventLaw.js';
import { cityEventNews, cityEventMark, cityEventRow } from './cityEventWords.js';

const KEEP = 'dff.cityEvent';
const LISTEN_MS = 8000;      // a game just come listens this long before it tells an event of its own
const SEND_MS = 200;         // co-op: words go out together this often
const POSE_GONE_MS = 6000;   // a player unheard this long stands nowhere
const STAGE_MS = 1000;
const CALL_MS = 3 * 60 * 1000;   // a called attack comes sooner
const WORD_MAX = 6000;
const seed32 = (/** @type {() => number} */ rand) => Math.floor(rand() * 0x100000000) >>> 0;

/**
 * `solo` single player (else private co-op); `on()` the player's setting; `now()` the events' clock (ms); `day()` the game day; `ready()`
 * whether the player stands outdoors in the street; `pixel()` their map pixel; `cities()` every city `{name, region, px, py}`; `feet()`
 * their native point; `field(word)`, `dragon(word)` the screens'; `pay(kind, what)` my reward: an invasion's seed, a dragon's
 * receipt; `say(text, id)` a line of news; `cue()` the boss's laugh.
 * @param {any} o
 */
export function createCityEvents(o) {
  const { solo, now, rand = Math.random, clock = () => performance.now() } = o;
  /** @type {import('./cityEventLaw.js').CityEvent|null} */ let ev = null;
  let by = '', term = 0, slotDone = -1, doneAt = -Infinity, state = /** @type {any} */ (null), loadedFor = /** @type {string|null} */ (null);
  let stageAt = -Infinity, sentAt = -Infinity, bound = false, inFight = -Infinity;
  const said = new Set(), paid = new Set();
  /** @type {Map<string, any>} */ const poses = new Map();
  /** @type {any[]} */ let out = [];
  /** @type {Array<[string|null, string, any]>} */ let fans = [];
  const me = () => (solo ? o.who() : coopId());
  const mine = () => !!ev && (solo || by === me());

  const myBody = () => { const f = o.feet?.(); return f ? { sub: me(), name: String(o.name?.() ?? '').slice(0, 24), x: f.x, z: f.z, dd: !!o.dead?.() } : null; };
  const bodies = () => {
    const t = clock(), list = [];
    const own = myBody();
    if (own) list.push(own);
    if (!solo) for (const [id, p] of poses) if (t - p.at < POSE_GONE_MS && coopHas(id)) list.push({ sub: id, name: coopNameOf(id), x: p.x, z: p.z, dd: p.dd });
    return list;
  };

  function news(/** @type {string} */ moment) {
    if (!ev || said.has(`${ev.id}:${moment}`)) return;
    said.add(`${ev.id}:${moment}`);
    const text = cityEventNews(ev, moment, now());
    if (text) o.say?.(text, `city:${ev.id}`);
    if (moment === 'boss') { const p = o.pixel?.(); if (p && Math.max(Math.abs(p.x - ev.px), Math.abs(p.y - ev.py)) <= 1) o.cue?.(); }
  }
  /** My reward, once an event. */
  function pay(/** @type {string} */ id, /** @type {number} */ kind, /** @type {any} */ what) {
    if (paid.has(id)) return;
    paid.add(id);
    try { o.pay?.(kind, what); } catch (e) { console.warn('[city event] reward', /** @type {any} */ (e)?.message ?? e); }
  }
  /** A cell's word: to this screen, and to the others'. */
  const say = (/** @type {'i'|'d'} */ lane) => (/** @type {any} */ word, /** @type {string|null} */ to = null) => {
    if (to === null || to === me()) hearCell(lane, word);
    if (solo || to === me()) return;
    if (lane === 'i' && word.k === 'st' && to === null) fans = fans.filter((f) => !(f[0] === null && f[1] === 'i' && f[2].k === 'st'));   // the newest whole state alone
    fans.push([to, lane, word]);
  };
  function hearCell(/** @type {string} */ lane, /** @type {any} */ word) {
    if (lane === 'i') {
      const w = validInvasionOut(word);
      if (!w) return;
      if (w.k === 'st') { state = w; inFight = clock(); if (w.ph >= 1) news('boss'); }
      o.field?.(w);
    } else { const w = validDragonOut(word); if (w) { inFight = clock(); o.dragon?.(w); } }
  }
  const invasion = createInvasionCell({ event: () => (mine() ? ev : null), bodies, say: say('i'), now, rand, fell: (e, subs) => won(e, subs.map((sub) => [sub, seed32(rand)])) });
  const dragon = createDragonCell({ event: () => (mine() ? ev : null), bodies, say: say('d'), now, rand, fell: (e, rows) => won(e, rows) });
  /** Its end, told: the rewards to who earned them, and the event over. */
  function won(/** @type {any} */ e, /** @type {Array<[string, any]>} */ rows) {
    for (const [sub, what] of rows) {
      if (sub === me()) pay(e.id, e.tb, what);
      else if (!solo) coopSend('cepay', { id: e.id, to: sub, k: e.tb, w: what });
    }
    if (ev?.id === e.id) close('won');
  }
  function close(/** @type {'won'|'fled'} */ why) {
    news(why);
    slotDone = Math.max(slotDone, ev?.slot ?? -1);
    doneAt = now();
    const had = ev;
    ended = why === 'won' ? had : null; endedAt = clock();
    ev = null; term++;
    invasion.drop(); dragon.drop(); keep();
    if (had && !solo) tell(why);
  }
  /** The event just won, held a while: its boss falls and its dragon's remains lie after it is over. */
  let ended = /** @type {any} */ (null), endedAt = -Infinity;
  const shown = () => ev ?? (ended && clock() - endedAt < 120_000 ? ended : null);

  function keep() { if (solo) { try { o.store?.setItem?.(`${KEEP}|${me()}`, JSON.stringify({ s: slotDone, d: Number.isFinite(doneAt) ? doneAt : null, e: ev })); } catch { /* storage full: this session's alone */ } } }
  /** A character's own event, as its game was left. */
  function load() {
    const who = me();
    if (loadedFor === who) return;
    loadedFor = who; ev = null; state = null; slotDone = -1; doneAt = -Infinity; ended = null;
    invasion.drop(); dragon.drop();
    try {
      const v = JSON.parse(o.store?.getItem?.(`${KEEP}|${who}`) ?? 'null');
      if (Number.isSafeInteger(v?.s)) slotDone = v.s;
      if (Number.isFinite(v?.d)) doneAt = v.d;
      ev = validCityEvent(v?.e);
    } catch { /* none kept */ }
  }

  const tell = (/** @type {string} */ why = '') => { if (!solo) coopSendNow('cev', { b: by, t: term, s: slotDone, e: ev, y: why }); };
  function bind() {
    if (bound || solo) return;
    bound = true;
    coopOnWord('cev', (from, m) => {
      if (!m || !Number.isSafeInteger(m.t) || !Number.isSafeInteger(m.s) || typeof m.b !== 'string') return;
      const e = validCityEvent(m.e);
      if (m.t < term || (m.t === term && ev && (!e || by <= m.b))) { if (mine() && (m.t < term || !e || e.id !== ev?.id)) tell(); return; }
      if (e?.id !== ev?.id) {
        if (ev && !e) news(m.y === 'won' ? 'won' : 'fled');
        if (ev && !e && m.y === 'won') { ended = ev; endedAt = clock(); }
        state = null; invasion.drop(); dragon.drop();
      }
      ev = e; by = m.b; term = m.t; slotDone = Math.max(slotDone, m.s);
    });
    coopOnWord('cew', (from, m) => {
      if (!m || !Array.isArray(m.p) || ![m.p[0], m.p[1]].every(Number.isFinite)) return;
      poses.set(from, { x: m.p[0], z: m.p[1], dd: !!m.p[2], at: clock() });
      if (!mine() || !Array.isArray(m.w)) return;
      for (const [lane, word] of m.w.slice(0, 24)) (lane === 'i' ? invasion : dragon).hear(from, word);
    });
    coopOnWord('ceo', (from, m) => {
      if (from !== by || !Array.isArray(m)) return;
      for (const [to, lane, word] of m) if (to === null || to === me()) { hearCell(lane, word); if (lane === 'i') invasion.heard(validInvasionOut(word)); }
    });
    coopOnWord('cepay', (from, m) => { if (m?.to === me() && typeof m.id === 'string' && (m.k === CITY_INVASION || m.k === CITY_DRAGON)) pay(m.id, m.k, m.w); });
    coopOnJoin(() => { if (term) tell(); });
  }

  /** A new event, when its time has come and it is this game's to tell. */
  function stage() {
    if (clock() - stageAt < STAGE_MS) return;
    stageAt = clock();
    if (!o.ready?.() || (!solo && (!coopOn() || coopUpFor(clock()) < LISTEN_MS || !coopLowest()))) return;
    const slot = Math.floor(o.day() / CITY_EVENT_EVERY_DAYS);
    if (!(slot >= 0) || slot === slotDone) return;
    const here = o.pixel?.(), city = here ? nearestCity(here, o.cities?.() ?? []) : null;
    const made = city ? newCityEvent({ slot, city, at: now(), rand }) : null;
    if (!made) return;
    ev = made; by = me(); term++; state = null; slotDone = slot;
    keep(); tell();
  }

  return {
    /** A frame, in every mode. */
    frame() {
      if (solo) load(); else bind();
      if (!solo && !coopOn()) { return; }
      const t = now();
      if (ev && solo && (t < ev.at - 1000 || !o.on())) { if (t < ev.at - 1000) slotDone = -1; ev = null; state = null; invasion.drop(); dragon.drop(); keep(); }   // an older save: its time is not yet
      if (solo && !ev && t < doneAt - 1000) { slotDone = -1; doneAt = -Infinity; }   // a save from before its end: it comes again
      if (solo && slotDone > Math.floor(o.day() / CITY_EVENT_EVERY_DAYS)) slotDone = -1;
      if (ev && !solo && by !== me() && !coopHas(by) && coopLowest() && coopUpFor(clock()) > LISTEN_MS) { by = me(); term++; tell(); }   // the one who ran it is gone
      if (ev && cityEventOver(ev, t) && mine()) close('fled');
      if (!ev) { if (o.on()) stage(); }
      else news(cityEventBegun(ev, t) ? 'go' : 'told');
      if (mine()) { invasion.tick(); dragon.tick(); }
      if (solo || clock() - sentAt < SEND_MS) return;
      if (fans.length) {
        sentAt = clock();
        const text = JSON.stringify(fans).length;
        (text > WORD_MAX ? coopSend : coopSendNow)('ceo', fans);
        fans = [];
      } else if (ev && !mine() && (out.length || clock() - inFight < 5000)) {
        const b = myBody();
        if (b) { sentAt = clock(); coopSendNow('cew', { p: [Math.round(b.x), Math.round(b.z), b.dd ? 1 : 0], w: out }); out = []; }
      }
    },
    /** A word of mine to the fight's cell. @param {'i'|'d'} lane @param {any} word */
    send(lane, word) {
      if (!ev) return false;
      if (mine()) { (lane === 'i' ? invasion : dragon).hear(me(), word); return true; }
      if (out.length < 24) out.push([lane, word]);
      return true;
    },
    /** The Dwemer's machines called to the city nearest the player (systems/dwemer/dwemerDesk.js): `{ city, already }`, or null where none may come.
     *  It comes in place of an event told of and not begun. */
    call() {
      if (ev?.tb === CITY_INVASION && ev.fm === DWEMER_FAMILY) return { city: ev.nm, already: true };
      if ((ev && (cityEventBegun(ev, now()) || (!solo && !mine()))) || !o.on() || !o.ready?.() || (!solo && !coopOn())) return null;
      const here = o.pixel?.(), city = here ? nearestCity(here, o.cities?.() ?? []) : null;
      const made = city ? newCityEvent({ slot: Math.max(0, slotDone), city, at: now(), rand, what: { tb: CITY_INVASION, fm: DWEMER_FAMILY }, wait: CALL_MS }) : null;
      if (!made) return null;
      if (ev) { invasion.drop(); dragon.drop(); }
      ev = made; by = me(); term++; state = null;
      keep(); tell();
      return { city: made.nm, already: false };
    },
    /** The invasion to draw; the dragon called. */
    invasions: () => { const e = shown(); return e?.tb === CITY_INVASION ? [e] : []; },
    dragons: () => { const e = shown(); return e?.tb === CITY_DRAGON ? [e] : []; },
    marks: () => (ev ? [cityEventMark(ev, now(), state)] : []),
    rows: () => (ev ? [cityEventRow(ev, now(), state)] : []),
    /** Test seams. */
    _event: () => ev, _cells: { invasion, dragon }, _mine: mine, _peers: coopPeers,
  };
}
