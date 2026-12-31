// @ts-check
// THE ANNALS (Daggerfall Ultimate): THE WORLD WRITES ITS OWN HISTORY AND LIVES WITH IT. Towns starve, fall to outlaws, empty and are settled
// again; crowns are left without a head, and somebody takes them; each thing that happens is written down with what it came of, for the Legends
// page of the town window. annalsLaw.js holds the rules and the years before the game; townPolitics.js owns the settlements and lends what this
// needs. S().an is kept. The lands the player is not in go on too, by their numbers, a few a day (alone: friends share only the lands they are in).
import { t } from '../textManager.js';
import { mix } from '../cityEvents/cityEventLaw.js';
import { coopLowest, coopOnJoin, coopOnWord, coopSend } from '../online/coopBus.js';
import * as L from './townLaw.js';
import * as C from './courtLaw.js';
import * as A from './annalsLaw.js';

const FAR_LANDS = 3, WORD = 'dffannal', NEAR = 14;

/** @param {any} c what townPolitics.js lends */
export function createAnnals(c) {
  const { o, S, place, nameOf, today, rep, addRep, mine, men, rec, open_, tell, news, list, lord, lordName, isWild, inRegion, regions, me, roll, fall, spend, acts, poor } = c;
  const on = () => o.story?.() === true, X = () => (S().an ??= A.freshAnnals()), crown = () => c.crown(), share = () => c.share();
  const state = (/** @type {string} */ k) => (on() ? rec(k)?.ws ?? null : null), is = (/** @type {string} */ k, /** @type {string} */ s) => state(k)?.s === s;
  const you = () => String(o.name());

  // ---- writing it down
  let index = /** @type {Map<string, any>} */ (new Map()), of = /** @type {any} */ (null), size = -1;
  const byId = (/** @type {string|undefined} */ id) => {
    if (!id) return null;
    if (/^p\d+\./.test(id)) return past(Number(id.slice(1).split('.')[0])).events.find((e) => e.id === id) ?? null;
    const ev = X().ev; if (of !== ev || size !== ev.length) { of = ev; size = ev.length; index = new Map(ev.map((e) => [e.id, e])); }
    return index.get(id) ?? null;
  };
  /** The last thing at a settlement this could have come of, not older than half a year. */
  function cause(/** @type {string} */ kind, /** @type {string|undefined} */ k, /** @type {number} */ d) {
    const from = A.COMES_OF[kind], ev = X().ev;
    if (from && k) for (let i = ev.length - 1; i >= 0 && d - ev[i].d < 180; i--) if (ev[i].k === k && from.includes(ev[i].t)) return ev[i].id;
    return undefined;
  }
  function take(/** @type {any} */ e) { const x = X(); if (x.ev.some((y) => y.id === e.id)) return false; x.ev.push(e); if (x.ev.length > A.EVENTS_MOST) x.ev.splice(0, x.ev.length - A.EVENTS_MOST); size = -1; return true; }
  /** @returns {string|null} the event's id */
  function write(/** @type {string} */ kind, /** @type {any} */ x, /** @type {{ k?: string, r?: number, c?: string, d?: number }} */ a = {}) {
    if (!on()) return null;
    const d = a.d ?? today(), r = a.r ?? (a.k ? place(a.k)?.region : undefined), c_ = a.c ?? cause(kind, a.k, d);
    const e = A.cleanEvent({ id: `${d}.${kind}.${a.k ?? r ?? ''}`, d, t: kind, x, k: a.k, r, c: c_ });
    if (!e) return null;
    if (take(e)) { if (share()) coopSend(WORD, { ev: [e] }); c.born?.(e); }
    return e.id;
  }
  if (!o.solo) {
    coopOnWord(WORD, (/** @type {string} */ _from, /** @type {any} */ m) => {
      for (const e of (Array.isArray(m?.ev) ? m.ev : []).slice(0, 80)) { const y = A.cleanEvent(e); if (y && take(y)) heard(y); }
      if (m?.th) X().th = { ...X().th, ...A.cleanAnnals({ th: m.th }).th };
      for (const r of Array.isArray(m?.no) ? m.no : []) delete X().th[r];
    });
    coopOnJoin(() => { if (coopLowest() && X().ev.length) coopSend(WORD, { ev: X().ev.slice(-60), th: X().th }); });
  }

  /** Something a friend's game wrote: news here too, where it is of this land. */
  const TOLD = new Set(['hunger', 'fed', 'chief', 'freed', 'empty', 'yousettled', 'kingdead', 'crowned', 'usurped', 'executed', 'lorddead', 'sgfree', 'dfrobbed', 'sgoath', 'sgslain', 'sgspared']);
  function heard(/** @type {any} */ e) { if (on() && TOLD.has(e.t) && today() - e.d <= 1) news(A.textOf(e), (e.r === o.region() && (!e.k || close(e.k))) || /^df|^kingdead/.test(e.t), e.d); }

  // ---- the years before
  const pasts = /** @type {Map<string, any>} */ (new Map());
  const yearNow = () => o.date?.(today())?.year ?? 405, yearOf = (/** @type {any} */ e) => e.y ?? o.date?.(e.d)?.year ?? 405;
  /** @returns {ReturnType<typeof A.pastOf>} */
  function past(/** @type {number} */ r) {
    const x = X();
    if (!x.sd) x.sd = o.solo ? 1 + Math.floor(roll() * 1e6) : 1;
    const ruler = o.ruler?.(r) ?? null, key = `${r}|${x.sd}|${ruler ?? ''}`;
    let p = pasts.get(key);
    if (!p) {
      const seat = crown().seat(r), towns = inRegion(r).map((/** @type {any} */ q) => ({ k: L.keyOf(q), name: q.name, type: q.type }));
      p = A.pastOf({ seed: x.sd, region: r, name: o.regionName(r), year: 405, lands: crown().beside(r).filter((/** @type {number} */ q) => crown().seat(q)).map((/** @type {number} */ q) => ({ r: q, name: o.regionName(q) })), towns, seatName: seat ? nameOf(seat) : null, person: (s) => o.person(s, r), ruler });
      pasts.set(key, p);
    }
    return p;
  }

  // ---- what befalls a settlement
  const free = (/** @type {string} */ k) => !!place(k) && !isWild(k) && !state(k) && !rec(k)?.l?.me && !rec(k)?.own && S().house?.k !== k && !S().wars.some((/** @type {any} */ w) => w.a === k || w.b === k);
  const isSeat = (/** @type {string} */ k) => crown().seat(place(k)?.region) === k;
  function hunger(/** @type {string} */ k, /** @type {number} */ d) {
    const p = place(k), r = open_(k), n = A.foodWanted(L.folkOf(p));
    r.ws = { s: 'hunger', d, u: d + A.HUNGER_DAYS + (mix(L.seedOf(p), d) % 15), n, e: write('hunger', { town: p.name }, { k, d }) ?? undefined };
    if (r.st) r.st = { ...r.st, fruit: 0 };
    tell(k);
    news(t('dff.an.nHunger', 'Famine in {town}! Its people have nothing left to eat. Bring food, or pay for grain.', { town: p.name }), mine(k) || close(k), d);
  }
  /** Outlaws rule it, under a chief. */
  function seize(/** @type {string} */ k, /** @type {number} */ d, /** @type {{ p?: number, c?: string }} */ by = {}) {
    const p = place(k), r = open_(k), was = lordName(lord(k), p.region), seed = by.p ?? mix(L.seedOf(p), d);
    r.l = { p: seed, ch: 1 }; r.own = 'sword'; r.od = d; r.w = { tax: 2, curfew: 0, arms: 0, levy: 0, vote: 0 };
    r.s = Math.max(5, Math.ceil(L.menOf(p) * 0.8)); delete r.c; delete r.q; delete r.el; delete r.hr;
    r.ws = { s: 'chief', d, e: write('chief', { by: lordName(r.l, p.region), town: p.name, was }, { k, d, c: by.c }) ?? undefined };
    tell(k);
    news(t('dff.an.nChief', '{chief} and a band of outlaws have seized {town}. {was} is gone.', { chief: lordName(r.l, p.region), town: p.name, was }), close(k), d);
  }
  function leave(/** @type {string} */ k, /** @type {number} */ d) {
    const p = place(k), r = open_(k);
    delete r.own; delete r.od; delete r.l; delete r.w; delete r.c; delete r.q;
    r.v = 0; r.s = 0; r.ws = { s: 'empty', d, u: d + A.EMPTY_DAYS + (mix(L.seedOf(p), d) % 30), e: write('empty', { town: p.name }, { k, d }) ?? undefined };
    tell(k);
    news(t('dff.an.nEmpty', '{town} is abandoned. Only a handful have stayed.', { town: p.name }), close(k), d);
  }
  function resettle(/** @type {string} */ k, /** @type {number} */ d, byMe = false) {
    const p = place(k), r = open_(k);
    delete r.ws; r.v = Math.ceil(L.folkOf(p) * (byMe ? 0.35 : 0.2)); r.s = 0;
    write(byMe ? 'yousettled' : 'settled', { town: p.name, by: you() }, { k, d });
    tell(k);
    if (!byMe) news(t('dff.an.nSettled', 'Settlers have come back to {town}.', { town: p.name }), false, d);
  }
  function sated(/** @type {string} */ k, /** @type {number} */ d, byMe = false) {
    const p = place(k), r = open_(k);
    delete r.ws; write(byMe ? 'fed' : 'hungerend', { town: p.name, by: you() }, { k, d });
    tell(k);
    if (!byMe) news(t('dff.an.nHungerEnd', 'There is bread again in {town}.', { town: p.name }), mine(k), d);
  }
  /** Near enough that the player hears of it at once. */
  function close(/** @type {string} */ k) { const p = place(k), q = o.pixel?.(); return !!p && !!q && p.region === o.region() && L.apart(p, /** @type {any} */ (q)) <= NEAR; }

  // ---- crowns
  const throne = (/** @type {number} */ r) => (on() ? X().th[r] ?? null : null);
  function kingDies(/** @type {number} */ r, /** @type {string} */ king, /** @type {string} */ how, /** @type {number} */ d, /** @type {string|null} */ from = null) {
    const k = crown().seat(r);
    if (!on() || !k || throne(r) || rec(k)?.l?.me) return;
    X().th[r] = { d, u: d + A.THRONE_DAYS, e: write('kingdead', { king, land: o.regionName(r), how }, { k, d, c: from ?? undefined }) ?? undefined };
    if (share()) coopSend(WORD, { th: { [r]: X().th[r] } });
    news(t('dff.an.nKing', '{king} of {land} is dead: {how}. No one sits on the throne, and every lord is counting his soldiers.', { king, land: o.regionName(r), how }), r === o.region(), d);
  }
  function fillThrone(/** @type {number} */ r, /** @type {number} */ d) {
    const x = X().th[r], k = crown().seat(r), land = o.regionName(r);
    delete X().th[r];
    if (share()) coopSend(WORD, { no: [r] });
    if (!k || rec(k)?.l?.me) { if (k && rec(k)?.l?.me) write('crowned', { king: crown().king(r), land }, { k, d, c: x.e }); return; }
    const top = inRegion(r).map(L.keyOf).filter((/** @type {string} */ q) => q !== k && !lord(q, d).me && !lord(q, d).ch && !S().wars.some((/** @type {any} */ w) => w.a === q || w.b === q)).sort((/** @type {string} */ a, /** @type {string} */ b) => men(b) - men(a))[0];
    if (top && men(top) > 8 && mix(d, r) % 100 < 45) {
      const n = Math.max(3, Math.floor(men(top) * 0.4));
      spend(top, n); tell(top); hush(() => fall(k, null, top, n));
      const s = open_(k); delete s.own; delete s.od; s.w = { ...L.lawsOfPerson(s.l.p), vote: 0 };   // the crown is kept: no vote and no rising takes it back
      const king = crown().king(r);
      write('usurped', { by: nameOf(top), town: nameOf(k), king, land }, { k, d, c: x.e });
      news(t('dff.an.nUsurped', '{king}, with the soldiers of {town}, has taken the empty throne of {land}.', { king, town: nameOf(top), land }), r === o.region(), d);
      return;
    }
    const king = crown().king(r);
    write('crowned', { king, land }, { k, d, c: x.e });
    news(t('dff.an.nCrowned', '{king} is crowned in {land}.', { king, land }), r === o.region(), d);
  }
  let quiet = false;
  function hush(/** @type {() => void} */ f) { const was = quiet; quiet = true; try { f(); } finally { quiet = was; } }

  // ---- the days
  const HOW = () => [t('dff.an.how1', 'a fever'), t('dff.an.how2', 'a fall from a horse'), t('dff.an.how3', 'a knife in the dark'), t('dff.an.how4', 'old age'), t('dff.an.how5', 'a bad oyster')];
  /** One day of one land. `far` nobody is there. */
  function land(/** @type {number} */ r, /** @type {number} */ d, far = false) {
    const all = inRegion(r).filter((/** @type {any} */ p) => !p.wild), dice = mix(mix(d, r + 1), 0xa77), torn = throne(r) ? 3 : 1, here = far ? null : o.pixel?.();
    if (!all.length) return;
    const around = here ? all.filter((/** @type {any} */ p) => L.apart(p, here) <= NEAR) : [];
    /** Somewhere it may happen, half the time not far from the player. */
    const pick = (/** @type {number} */ i, /** @type {(k: string, p: any) => boolean} */ fit) => { const pool = around.length > 2 && mix(dice, i) % 2 ? around : all; for (let j = 0; j < 6; j++) { const p = pool[mix(dice, i * 10 + j) % pool.length], k = L.keyOf(p); if (free(k) && fit(k, p)) return k; } return null; };
    const odds = (far ? 4 : 1) * Math.min(1, all.length / 60);   // a land seen one day in many has more to tell, a small one less
    if (mix(dice, 1) % 100 < 9 * odds) { const k = pick(1, (k) => !isSeat(k)); if (k) hunger(k, d); }
    if (mix(dice, 2) % 100 < 5 * odds * torn) { const k = pick(2, (k, p) => p.type >= 1 && !isSeat(k) && men(k) <= 14); if (k) seize(k, d); }
    // an old quarrel taken up again
    if (mix(dice, 3) % 100 < 3 * odds * torn) {
      const f = past(r).feuds, x = f.length ? f[mix(dice, 4) % f.length] : null, a = x && (mix(dice, 5) % 2 ? x.a : x.b), b = x && (a === x.a ? x.b : x.a), n = a ? Math.floor(men(a) * 0.7) : 0;
      if (a && b && free(a) && free(b) && n > 2) {
        write('feudwar', { a: nameOf(a), b: nameOf(b) }, { k: b, d, c: x.e });
        if (far) { spend(a, n); clash(a, b, n, d); } else if (c.addWar({ a, b, day: d + L.MARCH_DAYS, n })) { spend(a, n); tell(a); }
      }
    }
    if (far) { const w = L.warOfDay(r, all, d, rec); if (w && !rec(w.b)?.l?.me && !state(w.b)) { spend(w.a, w.n); clash(w.a, w.b, w.n, d); } }
  }
  /** A march nobody of flesh saw, over in a line. */
  function clash(/** @type {string} */ a, /** @type {string} */ b, /** @type {number} */ n, /** @type {number} */ d) {
    const out = L.reckon(n, men(b), mix(mix(L.seedOf(place(a)), L.seedOf(place(b))), d)), stay = out.win ? Math.floor(out.n / 2) : 0;
    hush(() => { c.home(a, out.n - stay); if (out.win) fall(b, null, a, stay); else { open_(b).s = out.d; write('held', { a: nameOf(a), b: nameOf(b) }, { k: b, d }); } });
  }
  function day(/** @type {number} */ d, /** @type {number[]} */ near) {
    if (!on()) return;
    const x = X(), sh = share();
    for (const r of Object.keys(x.th)) if (d >= x.th[r].u && (!sh || sh.rolls(Number(r)))) fillThrone(Number(r), d);
    for (const r of near) if (!sh || sh.rolls(r)) land(r, d);
    if (sh) return;
    const all = regions();
    for (const r of all) if (mix(mix(d, r + 7), 0x51d) % 600 === 0 && crown().seat(r) && !o.ruler?.(r)) { const p = crown().king(r); heir(/** @type {string} */ (crown().seat(r))); kingDies(r, p, HOW()[mix(d, r) % 5], d); }
    if (S().rec && Object.keys(S().rec).length < 400) for (let i = 0; i < FAR_LANDS; i++) { const r = all[(d * FAR_LANDS + i) % all.length]; if (!near.includes(r)) hush(() => land(r, d, true)); }
  }
  /** The next in a seat, where its lord died with nobody to blame. */
  function heir(/** @type {string} */ k) { const r = open_(k), l = lord(k); if (!l.me) { r.l = { p: C.heirOf(l.p ?? 0) }; delete r.w; tell(k); } }
  /** One day of a settlement in its state. Answers false where nothing else may be done with it today. */
  function dayOf(/** @type {string} */ k, /** @type {any} */ r, /** @type {number} */ d) {
    const w = r.ws;
    if (!w) return true;
    if (!on()) return w.s !== 'empty';
    const p = place(k), age = d - w.d, sh = share(), say = !sh || sh.keep(k);   // among friends one game says what becomes of it, and the rest hear
    if (w.s === 'hunger') {
      r.v = Math.max(0, L.folkNow(p, r) - (Math.floor(L.folkOf(p) * 0.013 * age) - Math.floor(L.folkOf(p) * 0.013 * (age - 1))));
      if (r.st) r.st = { ...r.st, fruit: 0 };
      if (mine(k)) addRep(k, -0.5);
      if (d < (w.u ?? 0) || !say) return true;
      const dice = mix(L.seedOf(p), d) % 100, may = !r.l?.me && !r.own && S().house?.k !== k && !isSeat(k) && !S().wars.some((/** @type {any} */ y) => y.b === k || y.a === k);
      if (may && p.type === 2 && dice < 35) leave(k, d); else if (may && p.type >= 1 && dice < 60) seize(k, d); else sated(k, d);
    } else if (w.s === 'empty') { if (say && (d >= (w.u ?? 0) || age > 200)) resettle(k, d); return false; }
    else if (w.s === 'chief') {
      if (!r.l?.ch) delete r.ws;
      else if (age % 7 === 6 && say) { r.v = Math.max(3, L.folkNow(p, r) - Math.ceil(L.folkOf(p) * 0.05)); if (sh) tell(k); }   // some slip away each week
    }
    return true;
  }

  // ---- told by the rest of the politics
  const kin = (/** @type {any} */ by) => (by.me === me() ? you() : String(by.name ?? '?'));
  /** A town has changed hands. */
  function fell(/** @type {string} */ k, /** @type {any} */ by, /** @type {string|null} */ a, /** @type {string} */ was) {
    const r = rec(k);
    if (r?.ws && r.ws.s !== 'hunger') delete r.ws;
    if (!on()) return;
    const x = { town: nameOf(k), was, by: by ? kin(by) : nameOf(a ?? k), now: lordName(lord(k), place(k)?.region ?? 0) };
    write(by ? 'youtook' : 'fell', x, { k });
  }
  /** What can be done for a settlement in its state, as rows of its page. */
  function help(/** @type {string} */ k) {
    const w = state(k), rows = /** @type {[string, () => void][]} */ ([]), p = place(k);
    if (w?.s === 'hunger') {
      const n = w.n ?? 1, have = Math.min(n, o.food?.count() ?? 0), gold = n * A.GRAIN_PRICE;
      const give = (/** @type {number} */ g) => {
        const r = open_(k); if (r.ws?.s !== 'hunger') return;
        addRep(k, Math.min(25, g * 1.5)); r.ws.n = (r.ws.n ?? 1) - g;
        if (r.ws.n <= 0) { sated(k, today(), true); addRep(k, 15); news(t('dff.an.youFed', 'You have ended the famine in {town}. Its people will tell their children your name.', { town: p.name }), true); }
        else { tell(k); o.say(t('dff.an.fedSome', '{town} eats tonight. It still needs {n} food.', { town: p.name, n: r.ws.n })); }
      };
      if (have > 0) rows.push([t('dff.an.giveFood', 'Give {n} food from your pack (they need {m})', { n: have, m: n }), () => { const g = o.food.take(have); if (g > 0) give(g); }]);
      rows.push([t('dff.an.payGrain', 'Send for grain: {g} gold', { g: gold }), () => { if (!o.pay(gold)) { poor(); return; } give(n); }]);
    } else if (w?.s === 'empty') {
      const fee = Math.round(L.kindOf(p).fee * 0.75);
      rows.push([t('dff.an.paySettlers', 'Bring settlers and be their lord: {g} gold', { g: fee }), () => {
        if (!o.pay(fee)) { poor(); return; }
        resettle(k, today(), true); c.cede(k, true); addRep(k, 25);
      }]);
    }
    return rows;
  }
  /** A line on the state a settlement is in, or null. */
  function line(/** @type {string} */ k) {
    const w = state(k), p = place(k), th = p && isSeat(k) ? throne(p.region) : null;
    if (w?.s === 'hunger') return t('dff.an.lHunger', 'Famine: {town} is starving. It needs {n} food.', { town: p.name, n: w.n ?? 1 });
    if (w?.s === 'chief') return t('dff.an.lChief', 'Outlaws rule here under {chief}. Drive them out and nobody will call it a crime.', { chief: lordName(lord(k), p.region) });
    if (w?.s === 'empty') return t('dff.an.lEmpty', '{town} is abandoned. Settlers would come, if somebody paid their way.', { town: p.name });
    if (th) return t('dff.an.lThrone', 'The throne of {land} is empty for {d} more days. Whoever takes {town} takes the crown.', { land: o.regionName(p.region), d: Math.max(0, th.u - today()), town: p.name });
    return null;
  }
  /** Of a hundred talks some are of this: a thing near and new, or an old story of the land. */
  function rumor(/** @type {any} */ session = {}) {
    if (!on() || !session || !(session.isSpyMaster || (session.numAnswersGivenTellMeAboutOrRumors | 0) < 1) || roll() > 0.35) return null;
    const said = gossip();
    if (said) session.numAnswersGivenTellMeAboutOrRumors = (session.numAnswersGivenTellMeAboutOrRumors | 0) + 1;
    return said;
  }
  function gossip() {
    const r = o.region(), d = today(), late = X().ev.filter((e) => e.r === r && d - e.d < 90);
    if (late.length && roll() < 0.7) return t('dff.an.rumorNew', 'Have you heard? {text}', { text: A.textOf(late[late.length - 1 - Math.floor(roll() * Math.min(5, late.length))]) });
    const old = r >= 0 ? past(r).events : [], e = old[Math.floor(roll() * old.length)];
    return e ? t('dff.an.rumorOld', 'My grandmother used to tell it. In 3E {y}: {text}', { y: e.y, text: A.textOf(e) }) : null;
  }

  // ---- the Legends page
  let leaf = 'now', land_ = -1;
  const when = (/** @type {any} */ e) => { if (e.y != null) return `3E ${e.y}`; const n = today() - e.d; return n <= 0 ? t('dff.town.todayCap', 'Today') : n === 1 ? t('dff.an.yesterday', 'Yesterday') : n < 400 ? t('dff.town.ago', '{d} days ago', { d: n }) : `3E ${yearOf(e)}`; };
  /** An event, all that led to it and what came of it. */
  function told(/** @type {any} */ e) {
    const back = /** @type {any[]} */ ([]), seen = new Set([e.id]);
    for (let x = byId(e.c); x && !seen.has(x.id) && back.length < 6; x = byId(x.c)) { seen.add(x.id); back.unshift(x); }
    const after = [...(e.r != null ? past(e.r).events : []), ...X().ev].filter((x) => x.c === e.id).slice(0, 5), row = (/** @type {any} */ x) => `${when(x)}: ${A.textOf(x)}`;
    return [{ type: 'text', h: A.titleOf(e), lines: [row(e)] }, ...(back.length ? [{ type: 'text', h: t('dff.an.hBefore', 'What led to it'), lines: back.map(row) }] : []), ...(after.length ? [{ type: 'text', h: t('dff.an.hAfter', 'What came of it'), lines: after.map(row) }] : [])];
  }
  function chronicle(/** @type {any[]} */ all, /** @type {string|null} */ picked, /** @type {string} */ none, /** @type {string} */ h) {
    if (!all.length) return [{ type: 'text', wide: true, lines: [none] }];
    const e = all.find((x) => x.id === picked) ?? all[0];
    return [{ type: 'rows', h, items: all.map((x) => ({ key: x.id, on: x === e, name: A.titleOf(x), meta: when(x) })) }, { type: 'stick', items: told(e) }];
  }
  function nowBlocks() {
    const d = today(), here = o.region(), q = o.pixel?.(), far = (/** @type {string} */ k) => (q ? L.apart(place(k), q) : 0) + (place(k).region === here ? 0 : 1000);
    const towns = Object.keys(S().rec).filter((k) => place(k) && rec(k).ws).sort((a, b) => far(a) - far(b)), of_ = (/** @type {string} */ s) => towns.filter((k) => rec(k).ws.s === s);
    const at = (/** @type {string} */ k) => `${nameOf(k)}, ${o.regionName(place(k).region)}`, days = (/** @type {string} */ k) => t('dff.an.since', 'for {d} days', { d: Math.max(0, d - rec(k).ws.d) });
    const rows = (/** @type {string} */ h, /** @type {string[]} */ l, /** @type {string} */ stance, /** @type {string} */ none, /** @type {(k: string) => string} */ meta = days) => ({ type: 'rows', h: `${h} (${l.length})`, items: l.length ? l.slice(0, 7).map((k) => ({ stance, name: at(k), meta: meta(k) })) : [{ name: none }] });
    const lives = c.lives?.() ?? [];
    const th = Object.keys(X().th).map(Number).filter((r) => crown().seat(r)).sort((a, b) => Number(b === here) - Number(a === here));
    return [
      ...(lives.length ? [{ type: 'rows', wide: true, h: t('dff.sg.hLives', 'People to watch'), items: lives }] : []),
      { type: 'rows', h: `${t('dff.an.hThrones', 'Empty thrones')} (${th.length})`, items: th.length ? th.slice(0, 7).map((r) => ({ stance: 'enemy', name: o.regionName(r), meta: t('dff.an.thLeft', '{d} days left', { d: Math.max(0, X().th[r].u - d) }) })) : [{ name: t('dff.an.noThrone', 'Every crown has a head under it') }] },
      rows(t('dff.an.hHunger', 'Famine'), of_('hunger'), 'hostile', t('dff.an.noHunger', 'Nobody is starving'), (k) => t('dff.an.needs', 'needs {n} food', { n: rec(k).ws.n ?? 1 })),
      rows(t('dff.an.hChief', 'Ruled by outlaws'), of_('chief'), 'wild', t('dff.an.noChief', 'No town is in the hands of outlaws'), (k) => lordName(lord(k), place(k).region)),
      rows(t('dff.an.hEmpty', 'Abandoned'), of_('empty'), 'neutral', t('dff.an.noEmpty', 'No town stands empty')),
      { type: 'text', wide: true, lines: [t('dff.an.nowHow', 'Bring food to a famine, drive out a chief, or pay settlers: stand in the town and open its page.')] }];
  }
  function people(/** @type {number} */ r) {
    const by = /** @type {Map<string, any[]>} */ (new Map());
    for (const e of [...past(r).events, ...X().ev.filter((x) => x.r === r)]) for (const f of ['king', 'who', 'by', 'was', 'now', 'of', 'foe', 'chief']) {
      const n = e.x[f];
      if (typeof n !== 'string' || !/ /.test(n) || (f === 'by' && ['razed', 'fell', 'usurped', 'sack', 'sgclaim'].includes(e.t)) || (f === 'who' && ['sack', 'land'].includes(e.t))) continue;
      const l = by.get(n) ?? []; if (l[l.length - 1] !== e) l.push(e); by.set(n, l);
    }
    return [...by].sort((a, b) => b[1].length - a[1].length || yearOf(b[1][0]) - yearOf(a[1][0]));
  }
  function view(/** @type {string|null} */ k, /** @type {string|null} */ picked) {
    const r = land_ >= 0 ? land_ : Math.max(0, o.region()), page = (/** @type {string} */ id, /** @type {string} */ label) => ({ label, kind: leaf === id ? 'main' : '', act: () => { leaf = id; } });
    const other = () => list([t('dff.an.whichLand', 'Whose history?')], [r, ...regions().filter((/** @type {number} */ x) => crown().seat(x) && x !== r).sort((/** @type {number} */ a, /** @type {number} */ b) => o.regionName(a).localeCompare(o.regionName(b)))].map((x) => [o.regionName(x), () => { land_ = x; }]));
    const blocks = /** @type {any[]} */ ([{ type: 'acts', wide: true, items: [page('now', t('dff.an.pNow', 'Now')), page('late', t('dff.an.pLate', 'Your time')), page('past', t('dff.an.pPast', 'Past')), page('folk', t('dff.an.pFolk', 'People')), ...(k ? [page('town', t('dff.an.pTown', 'This town'))] : []),
      ...(leaf === 'past' || leaf === 'folk' ? [{ label: t('dff.an.otherLand', 'Land: {land}', { land: o.regionName(r) }), act: other }] : [])] }]);
    if (leaf === 'town' && !k) leaf = 'now';
    if (leaf === 'late') blocks.push(...chronicle([...X().ev].reverse().slice(0, 60), picked, t('dff.an.noLate', 'Nothing yet. What happens from now on is written here.'), t('dff.an.hLate', 'Newest first')));
    else if (leaf === 'past') blocks.push(...chronicle([...past(r).events].reverse(), picked, t('dff.an.noPast', 'Nobody wrote anything down here.'), o.regionName(r)));
    else if (leaf === 'town' && k) blocks.push(...chronicle([...past(place(k).region).events.filter((e) => e.k === k), ...X().ev.filter((e) => e.k === k)].reverse(), picked, t('dff.an.noTown', 'No great thing has ever happened in {town}. Its people are proud of that.', { town: nameOf(k) }), nameOf(k)));
    else if (leaf === 'folk') {
      const all = people(r).slice(0, 40), it = all.find((x) => x[0] === picked) ?? all[0];
      blocks.push(...(it ? [{ type: 'rows', h: o.regionName(r), items: all.map((x) => ({ key: x[0], on: x === it, name: x[0], meta: x[1][0].y != null ? `3E ${x[1][0].y}` : when(x[1][0]) })) }, { type: 'stick', items: [{ type: 'text', h: it[0], lines: it[1].map((/** @type {any} */ e) => `${when(e)}: ${A.textOf(e)}`) }] }] : [{ type: 'text', wide: true, lines: [t('dff.an.noPast', 'Nobody wrote anything down here.')] }]));
    } else blocks.push(...nowBlocks());
    return blocks;
  }

  return {
    on, state, is, free, write, day, dayOf, fell, help, line, rumor, view, throne, kingDies, past, heir, hunger, seize, leave, told,
    get quiet() { return quiet; },
    price: (/** @type {string} */ k) => A.statePrice(state(k)),
    share: (/** @type {string} */ k) => { const p = place(k), r = rec(k); return on() && p && r && !isWild(k) && (r.ws || r.v != null) ? A.streetShare(L.folkNow(p, r), L.folkOf(p), r.ws) : 1; },
  };
}
