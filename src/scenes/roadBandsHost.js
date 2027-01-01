// @ts-check
// THE GANGS AND THE ARMIES (Daggerfall Ultimate), MET: systems/livingWorld/gangs.js says where each is; this hands those near to the roads' layer
// (scenes/livingWorld/livingRoads.js), which walks, camps and draws them as it does a caravan, and says what comes of meeting one. A gang asks its toll
// and fights if it is refused; creep, and it may be followed or passed. An army at war with the player draws at once, and what it loses on the road it
// has not at the walls. The dead are kept (S), so a gang half beaten walks on with who is left.
import { t } from '../systems/textManager.js';
import { registerModSaveData } from '../systems/modSaveData.js';
import { coopHas, coopNameOf, coopOnJoin, coopOnWord, coopSend } from '../systems/online/coopBus.js';
import { handsOn, membersAt } from '../systems/livingWorld/trips.js';
import * as G from '../systems/livingWorld/gangs.js';

export const ROAD_BANDS_VENDOR = 'dff-roadbands', SEEN_M = 24, CREEP_M = 9, ARMY_M = 38, HAIL_M = 11;
const WORD = 'dffroad';
const clean = (/** @type {any} */ d) => {
  const o = (/** @type {any} */ v, /** @type {(x: any) => any} */ f) => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).slice(-400).map(([k, x]) => [k.slice(0, 80), f(x)]).filter((e) => e[1] != null));
  const n = (/** @type {any} */ x) => (Number.isFinite(x) ? x : null);
  return { dead: o(d?.dead, n), gone: o(d?.gone, n), met: o(d?.met, (x) => (['paid', 'fight', 'hailed'].includes(x) ? x : null)), track: typeof d?.track === 'string' ? d.track.slice(0, 80) : null };
};
let _s = clean(null);
registerModSaveData(ROAD_BANDS_VENDOR, { newSaveData: () => clean(null), getSaveData: () => JSON.parse(JSON.stringify(_s)), restoreSaveData: (/** @type {any} */ d) => { _s = clean(d); } });
export const roadRecord = () => _s;

/** @param {{ on: () => boolean, solo: boolean, clock: () => number, world: any, hideouts: (x: number, z: number, r: number) => any[], bandAt: (h: any, t: number) => any, towns: (h: any) => [any, any] | null, pace: () => number,
 *  name: (seed: number, female: boolean) => string, wars: () => any[], level: () => number, gold: () => number, pay: (n: number) => boolean, give: (n: number) => void, speech: () => number, sneaking: () => boolean, busy: () => boolean,
 *  choose: (lines: string[], options: any[]) => void, say: (s: string) => void, beaten: (trip: any) => void, armyHit: (army: any, byMe?: boolean) => number, armyMeet?: (army: any) => { say: string, join: boolean } | null, armyJoin?: (army: any) => boolean, roll?: () => number }} d */
export function createRoadBands(d) {
  const roll = d.roll ?? Math.random, S = () => _s;
  const kept = /** @type {Map<string, { trip: any, ask: number }>} */ (new Map());
  const theirs = /** @type {Map<string, Set<string>>} */ (new Map());   // the bodies a friend stands
  let asking = /** @type {string|null} */ (null), told = '', swept = 0;

  const later = (/** @type {number} */ now) => now + 45;
  const later_ = (/** @type {string} */ words) => setTimeout(() => d.say(words), 80);   // the window closes first, or it would hold the words and wait for a press
  function gangs(/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ now, /** @type {number} */ r) {
    const out = [], x = (px + 0.5) * 32768, z = (499.5 - py) * 32768;
    for (const h of d.hideouts(x, z, r + 8)) {
      let k = kept.get(h.key);
      if (!k || (k.trip ? now >= k.trip.backT1 || now < k.trip.outT0 : now >= k.ask || now < k.ask - 60)) {
        const trip = G.gangOf(h, (m) => d.bandAt(h, m), d.world, now, { pace: d.pace(), name: d.name, towns: d.towns, dry: d.world.dryAt ?? null });
        kept.set(h.key, k = { trip: trip ?? null, ask: trip === undefined ? now + 2 : later(now) });
        if (kept.size > 300) kept.clear();
      }
      if (k.trip) out.push(k.trip);
    }
    return out;
  }
  function armies(/** @type {number} */ now) {
    return d.wars().map((w) => {
      const id = `army:${w.a}>${w.b}@${w.day}`, k = kept.get(id);
      if (k?.trip && k.trip.army.n >= w.n) return k.trip;
      if (k && !k.trip && now < k.ask && now > k.ask - 60) return null;
      const trip = w.from && w.to ? G.armyOf(w, { ...w, name: d.name, dry: d.world.dryAt ?? null }, d.world) : null;
      kept.set(id, { trip: trip ?? null, ask: trip === undefined ? now + 2 : later(now) });
      return trip;
    }).filter(Boolean);
  }
  /** Those on the road within `r` map squares, each less its dead. */
  function near(/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ now, r = 6) {
    if (!d.on()) return [];
    if (Math.abs(now - swept) > 1440) { swept = now; sweep(now); }
    const out = [];
    for (const trip of [...gangs(px, py, now, r), ...armies(now)]) {
      if (S().gone[trip.id] != null) continue;
      const p = G.nearNow(trip, px, py, now, r);
      if (p) out.push({ trip: handsOn(trip, (/** @type {any} */ m) => S().dead[m.id] ?? null), at: p.at });
    }
    return out;
  }

  const head = (/** @type {any} */ trip) => t('dff.rb.head', '{gang}, {n} strong', { gang: trip.title, n: membersAt(trip, d.clock()).length });
  function meet(/** @type {any} */ trip) {
    const men = membersAt(trip, d.clock()).length, toll = G.tollOf(d.level(), d.gold(), men), odds = G.talkPast(d.speech(), men), id = trip.id;
    asking = id;
    const end = (/** @type {'paid'|'fight'} */ how, /** @type {string} */ words) => () => { asking = null; S().met[id] = how; later_(words); };
    const who = String(trip.leader.name).split(' ')[0], poor = d.gold() < toll;
    d.choose([head(trip), t('dff.rb.halt', '"Far enough," says {who}. "This is our road. {n} gold, and you walk on."', { who, n: toll })], [
      { code: 'Digit1', label: `1 - ${t('dff.rb.pay', 'Pay {n} gold', { n: toll })}`, action: () => { if (poor || !d.pay(toll)) { asking = null; S().met[id] = 'fight'; later_(t('dff.rb.poor', 'You turn out your purse. It is not enough for them.')); return; } end('paid', t('dff.rb.paid', '"Pleasure doing business." They let you by.'))(); } },
      { code: 'Digit2', label: `2 - ${t('dff.rb.talk', 'Talk your way past ({n} in 100)', { n: odds })}`, action: () => (roll() * 100 < odds ? end('paid', t('dff.rb.talked', '{who} laughs. "Go on, then. We never saw you."', { who })) : end('fight', t('dff.rb.noTalk', '"Enough talk," says {who}, and draws.', { who })))() },
      { code: 'Digit0', label: `0 - ${t('dff.rb.fight', 'Draw your weapon')}`, action: end('fight', t('dff.rb.drawn', 'Steel all around you!')) }]);
  }

  /** An army that is not at war with the player: its captain, in passing. Asked once; walk away and it goes on. */
  function hail(/** @type {any} */ trip) {
    const word = d.armyMeet?.(trip.army);
    S().met[trip.id] = 'hailed';
    if (!word) return;
    asking = trip.id;
    const n = Math.max(1, Math.round(trip.army.n)), end = (/** @type {() => void} */ act) => () => { asking = null; act(); };
    d.choose([t('dff.rb.host', '{who}, under a banner. The captain lifts a hand to you.', { who: cap(trip.title) }), word.say], [
      ...(word.join ? [{ code: 'Digit1', label: `1 - ${t('dff.rb.join', 'March with them')}`, action: end(() => { if (d.armyJoin?.(trip.army)) later_(t('dff.rb.joined', 'You fall in beside the column.')); }) }] : []),
      { code: 'Digit2', label: `2 - ${t('dff.rb.ambush', 'Attack them ({n} soldiers; their crown will hear of it)', { n })}`, action: end(() => { S().met[trip.id] = 'fight'; later_(t('dff.rb.drawn', 'Steel all around you!')); }) },
      { code: 'Digit0', label: `0 - ${t('dff.rb.pass', 'Let them pass')}`, action: end(() => {}) }]);
  }

  /** The roads' layer asks of each armed one near on the ground: do they draw? `say` the leader's word as they do. */
  function raider(/** @type {any} */ res, /** @type {any} */ trip, /** @type {number} */ far) {
    if (!trip.quiet || S().dead[res.id] != null || S().gone[trip.id] != null || elsewhere(res.id)) return null;   // the roads are read once a second: one down is not stood again meanwhile
    if (trip.army && !trip.army.foe) {
      const st = S().met[trip.id];
      if (st === 'fight') return far <= ARMY_M ? { say: res.slot === 0 ? t('dff.rb.army2', 'Treason! Form up, form up!') : '' } : null;
      if (st || asking || res.slot !== 0 || far > HAIL_M || d.sneaking() || d.busy()) return null;
      hail(trip);
      return null;
    }
    if (trip.army) return trip.army.foe && far <= (d.sneaking() ? ARMY_M / 3 : ARMY_M) ? { say: res.slot === 0 ? t('dff.rb.army', 'An enemy of our lord! Cut them down!') : '' } : null;
    const st = S().met[trip.id];
    if (st === 'fight') return { say: res.slot === 0 ? t('dff.rb.kill', 'Leave nothing but bones!') : '' };
    if (st === 'paid' || asking || d.busy() || far > (d.sneaking() ? CREEP_M : SEEN_M)) return null;
    if ([...theirs.keys()].some((id) => coopHas(id)) && [...theirs.values()].some((l) => [...l].some((x) => x.startsWith(trip.party[0].id.slice(0, -1))))) return null;   // a friend has them in hand
    meet(trip);
    return null;
  }
  /** One of them is down: mine, a friend's or a beast's doing. True where it was one of these. */
  function fell(/** @type {any} */ res, /** @type {any} */ trip, /** @type {number} */ now, byMe = false) {
    if (!res?.quiet) return false;
    if (S().dead[res.id] == null) { S().dead[res.id] = now; if (!d.solo) coopSend(WORD, { dead: { [res.id]: now } }); }
    if (!trip) return true;
    if (S().met[trip.id] !== 'fight') S().met[trip.id] = 'fight';
    if (trip.army) { const left = d.armyHit(trip.army, byMe); if (left > 0) d.say(t('dff.rb.armyLess', 'About {n} soldiers are left to march.', { n: left })); }
    if (trip.party.some((/** @type {any} */ m) => S().dead[m.id] == null)) return true;
    S().gone[trip.id] = now;
    if (trip.raid) {
      if (byMe) { const g = G.lootOf(trip); d.give(g); d.say(t('dff.rb.beaten', '{gang} rob no more. You find {n} gold on them.', { gang: cap(trip.title), n: g })); }
      if (byMe) d.beaten(trip);
    }
    return true;
  }
  const cap = (/** @type {string} */ s) => s.charAt(0).toUpperCase() + s.slice(1);

  // ---- two players on one road: the bodies one stands, the other sees as bodies and not as travellers
  const elsewhere = (/** @type {string} */ id) => { for (const [who, l] of theirs) if (l.has(id) && coopHas(who)) return true; return false; };
  function standing(/** @type {string[]} */ ids) {
    if (d.solo) return;
    const l = ids.filter((x) => /^(O|army:)/.test(x)).sort(), key = l.join();
    if (key === told) return;
    told = key; coopSend(WORD, { s: l });
  }
  if (!d.solo) {
    coopOnWord(WORD, (/** @type {string} */ from, /** @type {any} */ m) => {
      if (Array.isArray(m?.s)) { const l = m.s.filter((/** @type {any} */ x) => typeof x === 'string').slice(0, 40); if (l.length) { if (!theirs.has(from)) d.say(t('dff.rb.friend', '{name} is fighting on the road!', { name: coopNameOf(from) })); theirs.set(from, new Set(l)); } else theirs.delete(from); }
      for (const [k, v] of Object.entries(m?.dead ?? {}).slice(0, 200)) if (Number.isFinite(v) && S().dead[k] == null) S().dead[k.slice(0, 80)] = /** @type {number} */ (v);
    });
    coopOnJoin(() => { if (Object.keys(S().dead).length) coopSend(WORD, { dead: Object.fromEntries(Object.entries(S().dead).slice(-100)) }); });
  }
  /** What is older than a month is forgotten. */
  function sweep(/** @type {number} */ now) { for (const k of /** @type {const} */ (['dead', 'gone'])) for (const [id, at] of Object.entries(S()[k])) if (now - at > 43200) { delete S()[k][id]; delete S().met[id]; } }

  return { near, raider, fell, standing, elsewhere, sweep, meet, clear() { kept.clear(); asking = null; } };
}
