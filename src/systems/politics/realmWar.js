// @ts-check
// THE REALM IN DANGER, FACTIONS, CIVIL WAR AND THE SUCCESSION (Daggerfall Ultimate): lords who have had enough find each other, ask, and then take. When a realm
// breaks, every house chooses: the crown, the rebels, or to wait and see who is winning. A dead ruler's land may be divided, or fought over, and the neighbours
// each have a favourite. strifeLaw.js holds the rules.
import { t } from '../textManager.js';
import { mix } from '../cityEvents/cityEventLaw.js';
import * as L from './townLaw.js';
import * as C from './courtLaw.js';
import * as R from './strifeLaw.js';

/** @param {any} z */
export function createCivil(z) {
  const { o, S, X, place, nameOf, today, rec, open_, men, mine, myTowns, lord, lordName, news, list, poor, addRep, setRep, tell, roll, inRegion, spend, addWar, me, tellWar } = z;
  const crown = () => z.crown(), house = () => z.house(), rule = () => z.rule(), lords = () => z.lords(), peace = () => z.peace(), dip = () => z.dip(), courts = () => z.courts();
  const region = o.regionName;
  const cw = () => X().cw;
  const rebel = (/** @type {string} */ k) => !!cw()?.k.includes(k);
  const own = () => myTowns().reduce((/** @type {number} */ s, /** @type {string} */ k) => s + men(k), 0);

  // ---- factions
  const AIM = () => ({ dues: t('dff.rs.aDues', 'lower dues, and a say in your wars'), free: t('dff.rs.aFree', 'to answer to nobody'), claim: t('dff.rs.aClaim', 'another in your place') });
  /** One of the blood who would rule instead: a brother or sister who does not love you, or one come home a stranger. */
  const pretender = () => (S().house?.kin ?? []).filter((/** @type {any} */ x) => !x.dead && ['brother', 'sister'].includes(x.rel) && !X().hg.some((/** @type {any} */ y) => y.id === x.id) && x.op < 45).sort((/** @type {any} */ a, /** @type {any} */ b) => a.op - b.op)[0] ?? null;
  const kinOf = (/** @type {any} */ f) => (f?.kin ? (S().house?.kin ?? []).find((/** @type {any} */ x) => x.id === f.kin && !x.dead) ?? null : null);
  const leader = (/** @type {any} */ f) => [...f.k].filter(place).sort((a, b) => men(b) - men(a))[0] ?? null;
  const claimant = (/** @type {any} */ f) => { const x = kinOf(f), k = leader(f); return x ? `${x.n} ${S().house.name}` : k ? z.whoAt(k) : '?'; };
  function might(/** @type {any} */ f) {
    const theirs = f.k.reduce((/** @type {number} */ s, /** @type {string} */ k) => s + men(k), 0);
    const ours = myTowns().filter((/** @type {string} */ k) => !f.k.includes(k)).reduce((/** @type {number} */ s, /** @type {string} */ k) => s + men(k), 0) + lords().all().filter((/** @type {any} */ x) => x.kind === 'vassal' && !f.k.includes(x.k) && lords().loyal(x) >= R.WAITS_AT).reduce((/** @type {number} */ s, /** @type {any} */ x) => s + men(x.k) * 0.5, 0);
    return theirs / Math.max(1, ours);
  }
  const dares = () => R.DARES_AT + X().dr / 250 + lords().gives('hand') / 100;
  function factionsDay(/** @type {number} */ d) {
    const x = X(), all = lords().all(), by = new Map(all.map((/** @type {any} */ y) => [y.k, y]));
    for (const f of x.f) {
      f.k = f.k.filter((/** @type {string} */ k) => { const y = by.get(k); return !!y && lords().loyal(y) < R.LEAVES_AT && !peace().holds(k); });
      if (f.kin && !kinOf(f)) delete f.kin;
    }
    x.f = x.f.filter((/** @type {any} */ f) => f.k.length);
    for (const y of all) {
      if (x.f.some((/** @type {any} */ f) => f.k.includes(y.k)) || lords().loyal(y) >= R.JOINS_AT || peace().holds(y.k) || roll() * 3 >= 1) continue;
      const kin = pretender(), aim = R.causeOf(y.p, lords().mood(y).w ?? '', y.kind, !!kin);
      let f = x.f.find((/** @type {any} */ q) => q.t === aim) ?? (x.f.length >= R.FACTION_MOST || (x.f.length && mix(y.p, 0x3f) % 3) ? [...x.f].sort((/** @type {any} */ p, /** @type {any} */ q) => q.k.length - p.k.length)[0] : null);   // better together than each for their own wish
      if (!f) { f = { t: aim, k: [], d, ...(aim === 'claim' && kin ? { kin: kin.id } : {}) }; x.f.push(f); }
      f.k.push(y.k);
      if (!lords().treason('whispers')) news(t('dff.rs.fJoins', '{who} of {town} has been seen with lords who want {aim}.', { who: lords().nameIs(y), town: nameOf(y.k), aim: /** @type {any} */ (AIM())[f.t] }), f.k.length >= 2, d);
    }
    for (const f of [...x.f]) {
      const n = might(f), ready = n >= dares() && (f.k.length >= 2 || n >= 1.4);
      if (f.u != null) { if (d - f.u >= R.ANSWER_DAYS) civil(f, d); continue; }
      if (!ready) { delete f.hot; continue; }
      f.hot ??= d;
      if (d - f.hot < R.DARE_DAYS) continue;
      f.u = d; z.queue({ t: 'ultimatum', a: f.t });
      news(t('dff.rs.fUltimatum', '{who} and {n} other lords have sent you a sealed letter. They want {aim}, and they give you {d} days.', { who: claimant(f), n: Math.max(0, f.k.length - 1), aim: /** @type {any} */ (AIM())[f.t], d: R.ANSWER_DAYS }), true, d);
    }
  }
  /** What they asked for, given. */
  function yields(/** @type {any} */ f, /** @type {boolean} */ beaten = false) {
    const x = X(), d = today(), names = f.k.map(nameOf).join(', ');
    x.f = x.f.filter((/** @type {any} */ y) => y !== f); rule().did('yield');
    if (f.t === 'dues') {
      x.low = d + 90;
      if (beaten) for (const k of f.k) if (!mine(k) && lord(k).me == null) vow(k);
      for (const y of lords().all()) if (f.k.includes(y.k)) lords().please(y, 24);
      news(t('dff.rs.yDues', 'You put your seal to it: for 90 days your lords pay half, and {names} go home content.', { names }), true); return;
    }
    const give = f.t === 'claim' ? share(claimantP(f), f) : [];
    for (const k of f.k) { if (S().ties[k]?.v || mine(k)) cut(k); S().cr.truce[k] = d + 60; if (S().ties[k]) delete S().ties[k].e; }
    news(f.t === 'free' ? t('dff.rs.yFree', '{names} answer to nobody now. There is a truce of 60 days.', { names }) : t('dff.rs.yClaim', 'The realm is divided. {who} rules {names}{more}, and you keep the rest.', { who: claimant(f), names, more: give.length ? `, ${give.map(nameOf).join(', ')}` : '' }), true);
  }
  const claimantP = (/** @type {any} */ f) => kinOf(f)?.seed ?? C.heirOf(house().person(leader(f) ?? '') ?? mix(today(), 3));
  /** A third of what is left, to one who would have had it all. */
  function share(/** @type {number} */ p, /** @type {any} */ f) {
    const lands = myTowns().filter((/** @type {string} */ k) => !f.k.includes(k)).map((/** @type {string} */ k) => ({ k, worth: C.landWorth(place(k)), home: k === lords().home() })), part = R.divide(lands, 3, 'partition')[1], kin = kinOf(f), top = part[0] ?? leader(f);
    for (const k of part) { const r = open_(k); crown().lost(k); r.l = { p, ...(kin ? { n: `${kin.n} ${S().house.name}` } : {}) }; if (k !== top) { r.own = top; r.od = today(); } else { delete r.own; delete r.od; } delete r.w; S().cr.truce[k] = today() + 60; tell(k); }
    return part;
  }
  /** One who served the player serves them no more. */
  function cut(/** @type {string} */ k) {
    const x = X(), y = lords().one(k), t_ = S().ties[k];
    for (const s of R.SEATS) if (x.cn[s] === k) { delete x.cn[s]; delete x.cf[s]; }
    if (mine(k)) { const p = y?.p ?? mix(L.seedOf(place(k)), 0xca9), r = open_(k); crown().lost(k); r.l = { p }; delete r.w; delete r.own; delete r.od; delete r.c; tell(k); }
    else if (t_) { delete t_.v; delete t_.a; delete S().cr.vd[k]; S().cr.lost[k] = today(); }
    delete x.m[k];
    return true;
  }
  function askUltimatum(/** @type {any} */ q) {
    const f = X().f.find((/** @type {any} */ y) => y.t === q.a && y.u != null);
    if (!f) return false;
    const k = leader(f), g = R.wantGold(place(k), o.level()) * 3, y = lords().one(k), odds = L.clamp(Math.round(20 + house().power() * 0.5 + X().dr * 0.3), 10, 85);
    z.pick([t('dff.rs.uHead', 'The letter is signed by {names}. They want {aim}.', { names: f.k.map(nameOf).join(', '), aim: /** @type {any} */ (AIM())[f.t] }) + (f.t === 'claim' ? ` ${t('dff.rs.uWho', 'Their choice is {who}.', { who: claimant(f) })}` : ''), t('dff.rs.uForce', 'They have {a} soldiers. You have {b} of your own.', { a: f.k.reduce((/** @type {number} */ s, /** @type {string} */ x) => s + men(x), 0), b: own() })], [
      [t('dff.rs.uYield', 'Give them what they want'), () => yields(f)],
      [t('dff.rs.uBuy', 'Buy {who} away from them ({g} gold)', { who: y ? lords().nameIs(y) : '?', g }), () => { if (!o.pay(g)) { poor(); return; } if (y) { lords().please(y, 30); lords().mood(y).w = null; } f.k = f.k.filter((/** @type {string} */ x) => x !== k); delete f.u; delete f.hot; if (!f.k.length) X().f = X().f.filter((/** @type {any} */ x) => x !== f); news(t('dff.rs.uBought', '{town} has remembered where its loyalty lies. The others curse, and wait.', { town: nameOf(k) }), true); }],
      [t('dff.rs.uSeize', 'Have {who} seized tonight ({n} in 100)', { who: y ? lords().nameIs(y) : '?', n: odds }), () => { if (roll() * 100 < odds && y) { lords().death(y); f.k = f.k.filter((/** @type {string} */ x) => x !== k); delete f.u; delete f.hot; if (!f.k.length) X().f = X().f.filter((/** @type {any} */ x) => x !== f); } else { news(t('dff.rs.uEscaped', 'The bed was empty and the horse was gone. Now it is war.'), true); civil(f, today()); } }],
      [t('dff.rs.uRefuse', 'Burn the letter: let them come'), () => civil(f, today())]]);
    return true;
  }

  // ---- the realm breaks
  function goOver(/** @type {string} */ k) { const p = lords().one(k)?.p; cut(k); dip().offend(k); setRep(k, Math.min(-20, z.rep(k))); return p; }
  function civil(/** @type {any} */ f, /** @type {number} */ d) {
    const x = X(), ks = f.k.filter(place);
    x.f = x.f.filter((/** @type {any} */ y) => y !== f);
    if (x.cw || !ks.length) return;
    const who = claimant(f), all = lords().all();
    const at = place(ks[0]).region, back = f.t !== 'dues' ? [at, ...crown().beside(at)].filter((/** @type {number} */ q) => courts()?.his(q) && crown().kingLikes(q) < -5 && !(courts().X().pp[q] > d)).sort((/** @type {number} */ a, /** @type {number} */ b) => crown().kingLikes(a) - crown().kingLikes(b))[0] : undefined;
    for (const k of ks) goOver(k);
    x.cw = { t: f.t, d, k: ks, n: 0, nx: d + 2, sd: {}, ...(f.kin ? { kin: f.kin } : {}), ...(back != null ? { back } : {}) };
    for (const y of all) if (!ks.includes(y.k) && y.kind === 'vassal') x.cw.sd[y.k] = Math.max(0, R.rides(lords().loyal(y), y.p, 0));
    z.annals()?.write('civil', { by: o.name(), who }, { k: ks[0], d });
    const w = Object.values(x.cw.sd);
    news(t('dff.rs.cwBegun', 'Civil war! {names} rise against you{for}. Of your other lords {a} ride for you, and {b} wait to see who wins.', { names: ks.map(nameOf).join(', '), for: f.t === 'claim' ? t('dff.rs.cwFor', ', for {who}', { who }) : '', a: w.filter((n) => n === 1).length, b: w.filter((n) => n === 0).length }) + (back != null ? ` ${t('dff.rs.cwBack', '{king} of {land} sends them soldiers.', { king: crown().king(back), land: region(back) })}` : ''), true, d);
  }
  /** Who rides for the crown with a march or a defence, and who finds the roads bad. */
  function banners(/** @type {'h'|'g'} */ side, /** @type {any} */ w, /** @type {number} */ d) {
    const x = cw(), parts = [], slow = [];
    for (const k of Object.keys(x.sd)) {
      if (x.sd[k] !== 1 || !S().ties[k]?.v || k === w.b || k === w.a || (w[side] ?? []).some((/** @type {any} */ y) => y.k === k)) continue;
      const n = Math.floor(men(k) * R.WAR_SEND), y = lords().one(k);
      if (n < 1 || !y) continue;
      if (R.late(lords().loyal(y), mix(L.seedOf(place(k)), d))) slow.push(k); else parts.push({ k, n });
    }
    if (parts.length) { dip().take(parts); w[side] = [...(w[side] ?? []), ...parts]; tellWar(w); news(t('dff.rs.bCome', '{names} ride to your banner with {n} soldiers.', { names: parts.map((y) => nameOf(y.k)).join(', '), n: L.total(parts) }), true, d); }
    if (slow.length) news(t('dff.rs.bLate', '{names} send word: the roads are bad, they will be late. They will be there when it is over.', { names: slow.map(nameOf).join(', ') }), true, d);
    return parts.length;
  }
  function civilDay(/** @type {number} */ d) {
    const x = cw();
    if (!x) return;
    // towns they have taken are theirs, and those taken back are not
    for (const k of Object.keys(S().rec)) if (!x.k.includes(k) && x.k.includes(rec(k)?.own) && !mine(k) && place(k)) x.k.push(k);
    for (const k of [...x.k]) if (!place(k) || mine(k) || lord(k).me || S().ties[k]?.v) x.k = x.k.filter((/** @type {string} */ y) => y !== k);
    if (!x.k.length || x.n >= R.CIVIL_WON) { won(); return; }
    if (x.n <= -R.CIVIL_WON) { X().cw = null; news(t('dff.rs.cwLost', 'You have lost the civil war. What they asked for in a letter, they take now.'), true, d); yields({ t: x.t, k: x.k, ...(x.kin ? { kin: x.kin } : {}) }, true); return; }
    if (d - x.d >= R.CIVIL_DAYS) { X().cw = null; for (const k of x.k) S().cr.truce[k] = d + 60; news(t('dff.rs.cwTired', 'Both sides are too tired to go on. {names} stay free of you, under a truce of 60 days.', { names: x.k.map(nameOf).join(', ') }), true, d); return; }
    if ((d - x.d) % 5 === 4) for (const k of Object.keys(x.sd)) {
      const y = lords().one(k);
      if (!y) { delete x.sd[k]; continue; }
      const n = R.rides(lords().loyal(y), y.p, x.n);
      if (n === x.sd[k] || (n === 0 && x.sd[k] === 1 && x.n > -20)) continue;
      const who = lords().nameIs(y);
      if (n < 0) { delete x.sd[k]; goOver(k); x.k.push(k); news(t('dff.rs.cwTurns', '{who} of {town} has waited, and counted, and joined the rebels.', { who, town: nameOf(k) }), true, d); }
      else { x.sd[k] = n; news(n ? t('dff.rs.cwRides', '{who} of {town} finds, now that you are winning, that they were for you all along.', { who, town: nameOf(k) }) : t('dff.rs.cwWaits', '{who} of {town} has taken their soldiers home, to wait.', { who, town: nameOf(k) }), true, d); }
    }
    if (d < x.nx || S().wars.some((/** @type {any} */ w) => w.cv === me())) return;
    x.nx = d + R.CIVIL_MARCH;
    const from = [...x.k].filter((k) => !S().wars.some((/** @type {any} */ w) => w.b === k)).sort((a, b) => men(b) - men(a)), a = from[0], to = a && L.reachOf(place(a), myTowns().map(place)).map(L.keyOf).filter((/** @type {string} */ q) => !S().wars.some((/** @type {any} */ w) => w.b === q))[0], n = a ? Math.floor(men(a) * 0.7) : 0;
    if (!a || !to || n < 2) return;
    const h = from.slice(1, 3).map((k) => ({ k, n: Math.floor(men(k) * 0.4) })).filter((y) => y.n > 0);
    if (x.back != null) { const k = crown().seat(x.back), m = k ? Math.floor(men(k) * 0.15) : 0; if (k && m > 0 && !mine(k)) h.push({ k, n: m }); }
    const w = { a, b: to, day: d + L.MARCH_DAYS + 1, n, cv: me(), ...(h.length ? { h } : {}), ...(lords().treason('war') ? { m: 1.15 } : {}) };
    if (!addWar(w)) return;
    spend(a, n); tell(a); dip().take(h); banners('g', w, d);
    if (lords().treason('war')) news(t('dff.rs.cwKnew', 'They come by the one road you left open. Somebody told them which.'), false, d);
  }
  function blow(/** @type {number} */ n) { const x = cw(); if (x) x.n = L.clamp(x.n + n, -100, 100); }
  function won() {
    const x = cw();
    if (!x) return;
    X().cw = null;
    const left = x.k.filter((/** @type {string} */ k) => place(k) && !mine(k));
    for (const w of [...S().wars]) if (w.cv === me()) z.callOff(w.a);
    news(t('dff.rs.cwWon', 'The civil war is won. {n} lords wait in your hall to hear what you will do with them.', { n: left.length }), true);
    for (const y of lords().all()) if (x.sd[y.k] === 1) lords().please(y, 8); else if (x.sd[y.k] === 0) lords().please(y, -4);
    if (left.length) z.queue({ t: 'won', k: left, kin: x.kin ?? '' });
  }
  const vow = (/** @type {string} */ k) => { const y = (S().ties[k] ??= {}); y.v = 1; y.a = 1; delete y.e; S().cr.vd[k] = today(); delete S().cr.lost[k]; if (z.rep(k) < 0) setRep(k, 0); };
  function askWon(/** @type {any} */ q) {
    const left = (q.k ?? []).filter((/** @type {string} */ k) => place(k) && !mine(k) && lord(k).me == null);
    if (!left.length) return false;
    const names = left.map(nameOf).join(', '), kin = (S().house?.kin ?? []).find((/** @type {any} */ x) => x.id === q.kin && !x.dead), top = leader({ k: left });
    const settle = (/** @type {number} */ n) => { for (const k of left) { vow(k); } for (const y of lords().all()) if (left.includes(y.k)) lords().please(y, n); };
    z.pick([t('dff.rs.wHead', 'They kneel: {names}. Everyone in the hall is watching your face.', { names }), ...(kin ? [t('dff.rs.wKin', 'Your own {n} kneels with them.', { n: kin.n })] : [])], [
      [t('dff.rs.wPardon', 'Pardon them all: they serve you again'), () => { settle(18); rule().did('pardon'); news(t('dff.rs.wPardoned', 'You raise them up one by one. Some of them weep. Some of them count the days.'), true); }],
      [t('dff.rs.wPunish', 'Put {who} to death, and keep the rest', { who: z.whoAt(top) }), () => { house().unseat(top, house().person(top)); settle(-10); rule().did('execute'); rule().quarrel(top, 'death'); news(t('dff.rs.wPunished', 'The square is very quiet afterwards. Nobody will try that again soon.'), true); }],
      [t('dff.rs.wTake', 'Take all their lands for yourself'), () => { for (const k of left) { z.cede(k, true); rule().given(k, 'won'); S().cr.ae[place(k).region] = L.clamp((S().cr.ae[place(k).region] ?? 0) + 6, 0, 100); } rule().did('punish'); for (const y of lords().all()) lords().please(y, -6); }],
      ...(kin ? [/** @type {[string, () => void]} */ ([t('dff.rs.wKinDies', 'Pardon the lords. {n} must die', { n: kin.n }), () => { settle(8); house().kinDies(kin, t('dff.rs.byYou', ', by your order')); rule().did('kin'); }])] : [])]);
    return true;
  }
  /** In the middle of it: what can be said to the rebels. */
  function table() {
    const x = cw();
    if (!x) return;
    const n = Math.round(x.n), rows = /** @type {[string, () => void][]} */ ([]);
    rows.push([t('dff.rs.tOffer', 'Offer a pardon to all who lay down their arms (needs score {n})', { n: 30 }), () => { if (Math.round(cw()?.n ?? 0) < 30) { o.say(t('dff.rs.tNo', 'They send your rider back with no horse.')); return; } won(); }]);
    rows.push([t('dff.rs.tYield', 'End it: give them what they want'), () => { X().cw = null; for (const w of [...S().wars]) if (w.cv === me()) z.callOff(w.a); yields({ t: x.t, k: x.k, ...(x.kin ? { kin: x.kin } : {}) }, true); }]);
    rows.push([t('dff.rs.tCall', 'Call your banners to a march of yours'), () => {
      const w = S().wars.find((/** @type {any} */ y) => y.by === me() && rebel(y.b)), key = 'banners cw';
      if (!w) { o.say(t('dff.rs.tCallNo', 'March on a rebel town first. They cannot ride to nothing.')); return; }
      if (today() - (S().did[key] ?? -99) < 5) { o.say(t('dff.rs.tCallRest', 'You have only just called. Wait a few days.')); return; }
      S().did[key] = today(); if (!banners('h', w, today())) o.say(t('dff.rs.tCallNone', 'Nobody new comes.'));
    }]);
    for (const k of Object.keys(x.sd).filter((y) => x.sd[y] === 0).slice(0, 5)) {
      const y = lords().one(k), g = R.wantGold(place(k), o.level()), odds = y ? L.clamp(Math.round(lords().loyal(y) + o.speech() * 0.3 + x.n * 0.4), 5, 95) : 0;
      if (y) rows.push([t('dff.rs.tWin', 'Win over {who} of {town}, who waits ({g} gold, {n} in 100)', { who: lords().nameIs(y), town: nameOf(k), g, n: odds }), () => { if (!z.once(k, 'win')) return; if (!o.pay(g)) { poor(); return; } z.doing(k, 'win'); lords().please(y, 5); if (roll() * 100 < odds) { x.sd[k] = 1; news(t('dff.rs.tWon', '{town} rides for you.', { town: nameOf(k) }), true); } else o.say(t('dff.rs.tWaits', 'They take the gold, and say that they are thinking about it.')); }]);
    }
    list([t('dff.rs.tHead', 'The civil war: {n} of {m} to win it. {d} days.', { n, m: R.CIVIL_WON, d: today() - x.d }), t('dff.rs.tHow', 'Battles and towns move it. Those who wait go to whoever is winning.')], rows);
  }
  function kinslay(/** @type {any} */ f) {
    const x = kinOf(f);
    if (!x) return;
    list([t('dff.rs.ksAsk', '{n} is your own blood. It would end their cause tonight. Nobody would ever forgive it.', { n: x.n })], [[t('dff.rs.ksYes', 'Let it be done'), () => { house().kinDies(x, t('dff.rs.byYou', ', by your order')); rule().did('kin'); delete f.kin; f.t = 'free'; delete f.u; delete f.hot; }]]);
  }

  // ---- who follows the player, and what is left for them
  const heirs = () => { const own_ = (o.heirs?.() ?? []).map((/** @type {any} */ x) => String(x)); return own_.length ? own_ : (S().house?.kin ?? []).filter((/** @type {any} */ x) => !x.dead && x.id !== S().house.head && ['brother', 'sister'].includes(x.rel)).map((/** @type {any} */ x) => x.n); };
  const LAW = () => ({ partition: t('dff.rs.lPart', 'the lands are divided among the heirs'), eldest: t('dff.rs.lEldest', 'one heir takes all'), vote: t('dff.rs.lVote', 'the lords choose who takes all') });
  const lands = () => myTowns().map((/** @type {string} */ k) => ({ k, worth: C.landWorth(place(k)), home: k === lords().home() }));
  function lawPage() {
    list([t('dff.rs.lawNow', 'By your law, {law}. To change it angers somebody, whichever you choose.', { law: /** @type {any} */ (LAW())[X().law] })], R.LAWS.filter((x) => x !== X().law).map((x) => [cap(/** @type {any} */ (LAW())[x]), () => {
      X().law = x;
      for (const y of lords().all()) lords().please(y, x === 'vote' ? 5 : x === 'eldest' ? -6 : -2);
      for (const y of S().house?.kin ?? []) if (!y.dead && ['brother', 'sister'].includes(y.rel)) y.op = L.clamp(y.op + (x === 'partition' ? 10 : x === 'eldest' ? -15 : -4), -100, 100);
      news(t('dff.rs.lawSet', 'It is read out at the gates: when you die, {law}.', { law: /** @type {any} */ (LAW())[x] }), true);
    }]));
  }
  /** The head of the house is gone, or the player has come after another: everybody looks to see whether it holds. */
  function shaken() {
    X().un = today();
    const x = lords().sits('hand');
    if (x && !peace().holds(x.k) && lords().loyal(x) < 50 && (C.traitsOf(x.p).includes(10) || lords().treason('hand'))) coup(x);
  }
  function coup(/** @type {any} */ x) {
    if (cw()) return;
    const rich = myTowns().filter((/** @type {string} */ k) => k !== lords().home() && k !== x.k).sort((/** @type {string} */ a, /** @type {string} */ b) => (rec(b)?.g ?? 0) - (rec(a)?.g ?? 0))[0], ks = [x.k, ...(rich ? [rich] : []), ...lords().all().filter((/** @type {any} */ y) => y.k !== x.k && y.k !== rich && lords().loyal(y) < R.JOINS_AT).map((/** @type {any} */ y) => y.k)];
    news(t('dff.rs.coup', 'In the night {who}, your first counsellor, had the gates shut and the guard changed. By morning half your council had sworn to them.', { who: lords().nameIs(x) }), true);
    const f = { t: 'claim', k: ks, d: today() }; X().f = X().f.filter((/** @type {any} */ y) => { y.k = y.k.filter((/** @type {string} */ k) => !ks.includes(k)); return y.k.length; }); civil(f, today());
  }
  /** What a dead ruler leaves: read by the one who comes after. */
  const will = () => ({ who: me(), name: o.name(), day: today(), s: JSON.parse(JSON.stringify(S())) });
  /** The player comes after another of the line: the lands by the law, and the rest to those who were not chosen. */
  function inherit(/** @type {any} */ w, /** @type {any} */ s) {
    const law = X().law, all = Object.keys(s.rec).filter((k) => s.rec[k]?.l?.me === w.who && place(k)), vass = Object.keys(s.ties).filter((k) => s.ties[k]?.v), heads = Math.max(1, Math.min(3, 1 + (w.others ?? []).length)), list_ = all.map((k) => ({ k, worth: C.landWorth(place(k)), home: s.house?.k === k }));
    const parts = R.divide(list_, heads, law), d = today(), names = (w.others ?? []).map(String);
    for (const k of parts[0]) { const r = open_(k); r.l = { me: me(), name: o.name() }; }
    parts.slice(1).forEach((ks, i) => ks.forEach((k, j) => { const r = open_(k), p = mix(mix(L.seedOf(place(ks[0])), 0x4e1), i); r.l = { p, n: names[i] ?? o.person(p, place(k).region), kin: 1 }; delete r.w; delete r.g; if (j) { r.own = ks[0]; r.od = d; } else { delete r.own; delete r.od; } S().ties[k] = { a: 1 }; S().court.claim[k] = 1; delete X().rt[k]; tell(k); }));
    for (const k of parts[0]) { if (!['born', 'charter', 'vote'].includes(X().rt[k] ?? '')) X().rt[k] = 'born'; tell(k); }
    X().h = L.clamp(50 + (X().h - 50) * 0.5, 0, 100); X().dr *= 0.3; X().lb = law === 'eldest' && heads > 1 ? -6 : law === 'vote' ? 6 : 0;
    for (const w_ of S().wars) for (const f of ['by', 'hm', 'gm']) if (w_[f] === w.who) w_[f] = me();
    X().un = d;
    news(t('dff.rs.inherited', '{was} is dead, and you come after. {n} towns and {v} vassals are yours{more}. Every lord is waiting to see what you are made of.', { was: w.name, n: parts[0].length, v: vass.length, more: parts.slice(1).some((x) => x.length) ? t('dff.rs.inheritedRest', '; {names} hold the rest, and you keep a claim to it', { names: names.slice(0, heads - 1).join(', ') || '?' }) : '' }), true);
    const hand = lords().sits('hand'); if (hand) shaken();
  }

  // ---- the kings' own successions
  const near = (/** @type {number} */ r) => r === o.region() || crown().beside(o.region()).includes(r) || myTowns().some((/** @type {string} */ k) => place(k).region === r);
  const WHY = () => ({ blood: t('dff.rs.yBlood', 'the heir'), arms: t('dff.rs.yArms', 'who has the most soldiers'), old: t('dff.rs.yOld', 'who has an old claim') });
  const named = (/** @type {number} */ r, /** @type {any} */ c) => o.person(c.p, r);
  const sayIt = (/** @type {number} */ r) => z.share()?.king({ su: { [r]: X().su[r] ?? null } });
  /** A crown falls vacant, or its heir is shamed: who would have it, who stands with whom, and which neighbour pays for it. */
  function dispute(/** @type {number} */ r, /** @type {number} */ d, shamed = false) {
    const seat = crown().seat(r), x = X();
    if (!seat || x.su[r] || !near(r) || lord(seat).me) return false;
    const n = R.claimants(r, d, shamed), great = inRegion(r).filter((/** @type {any} */ p) => p.type <= 1 && !p.wild).map(L.keyOf).filter((/** @type {string} */ k) => k !== seat && !lord(k).me && !lord(k).ch && !S().ties[k]?.v).sort((/** @type {string} */ a, /** @type {string} */ b) => men(b) - men(a));
    if (n < 2 || !great.length) return false;
    const c = [{ k: seat, p: lord(seat).p, why: 'blood', s: 0 }, ...great.slice(0, n - 1).map((/** @type {string} */ k, /** @type {number} */ i) => ({ k, p: lord(k).p, why: i ? 'old' : 'arms', s: 0 }))], sd = /** @type {Record<string, number>} */ ({});
    for (const k of inRegion(r).filter((/** @type {any} */ p) => !p.wild).map(L.keyOf).filter((/** @type {string} */ k) => !c.some((y) => y.k === k) && !lord(k).me && !S().ties[k]?.v).sort((/** @type {string} */ a, /** @type {string} */ b) => men(b) - men(a)).slice(0, 12)) {
      const p = lord(k).p, like = c.map((y, i) => (z.realm?.()?.think(p, y.p) ?? C.lordsThink(p, y.p)) + (i ? 0 : shamed ? -30 : 10)), best = like.indexOf(Math.max(...like));
      sd[k] = like[best] >= 12 ? best : 3;
    }
    const taken = new Set();
    for (const y of /** @type {any[]} */ (c)) { const q = crown().beside(r).filter((/** @type {number} */ b) => courts()?.his(b) && !taken.has(b)).map((/** @type {number} */ b) => [b, (z.realm?.()?.think(crown().kingP(b), y.p) ?? C.lordsThink(crown().kingP(b), y.p))]).sort((/** @type {any} */ a, /** @type {any} */ b) => b[1] - a[1])[0]; if (q && q[1] > 5) { y.back = q[0]; taken.add(q[0]); } }
    x.su[r] = { d, u: d + R.KING_STRIFE_DAYS, nx: d + 2, c, sd, ...(shamed ? { bs: 1 } : {}) };
    z.annals()?.hold(r, d + R.KING_STRIFE_DAYS + 2); sayIt(r);
    news(t('dff.rs.suBegun', 'Who shall rule {land}? {names}. Houses choose their side, or wait.', { land: region(r), names: c.map((/** @type {any} */ y) => `${named(r, y)} of ${nameOf(y.k)}${y.back != null ? ` (${t('dff.rs.suWith', 'with {who}', { who: region(y.back) })})` : ''}`).join(t('dff.rs.suOr', ', or ')) }), true, d);
    return true;
  }
  function kingDead(/** @type {number} */ r, /** @type {number} */ d) { if (!z.share() || z.share().rolls(r)) dispute(r, d); }
  function disputeDay(/** @type {number} */ r, /** @type {number} */ d) {
    const x = X().su[r], sh = z.share();
    if (!x || (sh && !sh.rolls(r))) { if (x && d > x.u + 20) delete X().su[r]; return; }
    const seat = crown().seat(r), top = [...x.c].sort((a, b) => b.s - a.s);
    if (!seat || lord(seat).me) { delete X().su[r]; sayIt(r); z.annals()?.hold(r, d); return; }   // a player wears it now
    if (d >= x.u || (top[0].s >= R.KING_STRIFE_WON && top[0].s - top[1].s >= 20)) { crownOne(r, d); return; }
    const lead = x.c.indexOf(top[0]);
    if (top[0].s - top[1].s >= 20 && (d - x.d) % 4 === 0) { const k = Object.keys(x.sd).find((y) => x.sd[y] === 3); if (k) { x.sd[k] = lead; news(t('dff.rs.suJoins', '{town} has waited long enough, and comes in for {who}.', { town: nameOf(k), who: named(r, top[0]) }), false, d); } }
    if (d < x.nx || S().wars.some((/** @type {any} */ w) => w.su === r)) return;
    x.nx = d + R.KING_STRIFE_EVERY;
    const i = mix(mix(r, d), 3) % x.c.length, j = (i + 1 + (mix(mix(r, d), 4) % (x.c.length - 1))) % x.c.length, of = (/** @type {number} */ q) => [x.c[q].k, ...Object.keys(x.sd).filter((k) => x.sd[k] === q)].filter((k) => place(k) && !lord(k).me && !S().wars.some((/** @type {any} */ w) => w.b === k));
    const a = of(i).sort((p, q) => men(q) - men(p))[0], b = a && of(j).sort((p, q) => L.apart(place(p), place(a)) - L.apart(place(q), place(a)))[0], n = a ? Math.floor(men(a) * 0.6) : 0;
    if (!a || !b || a === b || n < 2) return;
    const q = x.c[i].back, k = q != null ? crown().seat(q) : null, m = k && !lord(k).me ? Math.floor(men(k) * 0.12) : 0, h = m > 0 && k !== b ? [{ k, n: m }] : [];
    if (addWar({ a, b, day: d + L.MARCH_DAYS, n, su: r, si: i, sj: j, ...(h.length ? { h } : {}) })) { spend(a, n); tell(a); dip().take(h); }
    sayIt(r);
  }
  function crownOne(/** @type {number} */ r, /** @type {number} */ d) {
    const x = X().su[r], seat = crown().seat(r), rank = [...x.c].sort((a, b) => b.s - a.s), w = rank[0], l = rank[1], i = x.c.indexOf(w), j = x.c.indexOf(l), split = (R.divides(r) || w.s - l.s < 15) && l.k !== seat;
    delete X().su[r];
    const s = open_(seat);
    s.l = { p: w.p }; delete s.own; delete s.od; s.w = { ...L.lawsOfPerson(w.p), vote: 0 }; tell(seat);
    if (split) for (const k of Object.keys(x.sd).filter((y) => x.sd[y] === j && place(y) && !lord(y).me).slice(0, 6)) { const q = open_(k); q.own = l.k; q.od = d; tell(k); }
    z.annals()?.hold(r, d, true); sayIt(r);
    news(split ? t('dff.rs.suSplit', '{a} is crowned in {land}, but not all of it: {b} keeps {town} and those who fought there. The land is two now.', { a: named(r, w), land: region(r), b: named(r, l), town: nameOf(l.k) }) : t('dff.rs.suOver', '{a} is crowned in {land}. Those who chose {b} are very quiet.', { a: named(r, w), land: region(r), b: named(r, l) }), true, d);
    if (x.me == null) return;
    if (x.me === i) { const g = 400 + o.level() * 60; o.give(g); crown().earn(w.p, 50, 20); house().opinionAdd(w.p, 35); news(t('dff.rs.suPaid', 'The new ruler of {land} does not forget who came first. {g} gold, and the crown owes you much more than that.', { land: region(r), g }), true, d); }
    else { house().opinionAdd(w.p, -40); courts()?.did('against', r); }
  }
  /** A battle of a disputed crown, or of the civil war, is over. */
  function fought(/** @type {any} */ w, /** @type {boolean} */ win) {
    if (w.su != null) { const x = X().su[w.su]; if (!x) return; const i = x.c[w.si], j = x.c[w.sj]; if (i) i.s = L.clamp(i.s + (win ? 22 : -6), 0, 200); if (j) j.s = L.clamp(j.s + (win ? -8 : 15), 0, 200); if ((x.me === w.si || x.me === w.sj) && (w.hm === me() || w.gm === me())) x.c[x.me].s = L.clamp(x.c[x.me].s + 10, 0, 200); sayIt(w.su); return; }
    if (w.cv === me() && win) blow(-22);   // one beaten off is counted where it is fought
    if (w.co != null && w.cm === me() && win && X().co[w.co]) X().co[w.co].n = L.clamp(X().co[w.co].n - 22, -100, 100);
  }
  function disputePage(/** @type {number} */ r) {
    const x = X().su[r];
    if (!x) return;
    const g = 150 + o.level() * 40;
    list([t('dff.rs.suHead', 'The crown of {land} is in dispute. It will be settled in {d} days, or sooner by arms.', { land: region(r), d: Math.max(0, x.u - today()) }), ...x.c.map((/** @type {any} */ c, /** @type {number} */ i) => `${named(r, c)}, ${nameOf(c.k)}: ${/** @type {any} */ (WHY())[c.why] ?? ''}. ${t('dff.rs.suStand', 'Strength {n}, {m} houses{with}.', { n: Math.round(c.s), m: Object.values(x.sd).filter((y) => y === i).length, with: c.back != null ? t('dff.rs.suPaidBy', ', paid by {who}', { who: region(c.back) }) : '' })}`)],
      x.me != null ? [[t('dff.rs.suMore', 'Send {who} {g} gold more', { who: named(r, x.c[x.me]), g }), () => back(r, x.me, g)]] : x.c.map((/** @type {any} */ c, /** @type {number} */ i) => [t('dff.rs.suBack', 'Declare for {who} ({g} gold)', { who: named(r, c), g }), () => back(r, i, g)]));
  }
  function back(/** @type {number} */ r, /** @type {number} */ i, /** @type {number} */ g) {
    const x = X().su[r];
    if (!x || !z.once(`su${r}`, 'back')) return;
    if (!o.pay(g)) { poor(); return; }
    z.doing(`su${r}`, 'back');
    if (x.me == null) { x.me = i; for (const c of x.c) house().opinionAdd(c.p, c === x.c[i] ? 20 : -20); news(t('dff.rs.suYou', 'You have declared for {who}. Meet their soldiers on the road and march with them, and it will count for more than gold.', { who: named(r, x.c[i]) }), true); }
    x.c[i].s = L.clamp(x.c[i].s + 10, 0, 200);
  }
  /** What the page of a king has of this: the truth about the heir. */
  function courtRows(/** @type {number} */ r) {
    const rows = /** @type {[string, () => void][]} */ ([]), p = crown().kingP(r), g = 120 + o.level() * 30;
    if (X().su[r]) { rows.push([t('dff.rs.crDispute', 'The crown is in dispute: who wants it'), () => disputePage(r)]); return rows; }
    if (X().bd[r] !== 1) rows.push([t('dff.rs.crSeek', 'Find out whose child the heir is ({g} gold, {n} in 100)', { g, n: L.clamp(20 + Math.round(house().power() * 0.6) + lords().gives('whispers'), 10, 90) }), () => {
      const odds = L.clamp(20 + Math.round(house().power() * 0.6) + lords().gives('whispers'), 10, 90);
      if (!z.once(`heir${r}`, 'seek')) return;
      if (!o.pay(g)) { poor(); return; }
      z.doing(`heir${r}`, 'seek');
      if (roll() * 100 >= odds) { news(t('dff.rs.crLost', 'The nurse you paid has left {land}, and will not say why.', { land: region(r) }), true); return; }
      if (R.bastard(p)) { X().bd[r] = 1; news(t('dff.rs.crFound', 'There is a letter, and a stable master with the same eyes. The heir of {land} is no child of the king\'s. You alone know it.', { land: region(r) }), true); } else news(t('dff.rs.crTrue', 'The heir of {land} is exactly who they say. A pity.', { land: region(r) }), true);
    }]);
    else {
      rows.push([t('dff.rs.crTell', 'Tell the world that the heir is a bastard'), () => list([t('dff.rs.crSure', 'The pacts and marriages made for that heir will be worth nothing. There will be war over the crown of {land}. It cannot be taken back.', { land: region(r) })], [[t('dff.town.yes', 'Yes'), () => bombshell(r)]])]);
      rows.push([t('dff.rs.crKeep', 'Keep it quiet, for a favour'), () => { S().court.hooks[p] = { s: 1 }; crown().earn(p, 40, -10); house().opinionAdd(p, -20); delete X().bd[r]; news(t('dff.rs.crKept', 'The king reads your letter twice, and burns it. Then he asks what you want. He owes you favours now, and hates you for it.'), true); }]);
    }
    return rows;
  }
  function bombshell(/** @type {number} */ r) {
    const x = courts()?.X(), p = crown().kingP(r);
    if (x) for (const k of Object.keys(x.ties)) if (k.split('-').map(Number).includes(r)) delete x.ties[k];
    house().opinionAdd(p, -70); rule().did('expose'); delete X().bd[r];
    news(t('dff.rs.crBomb', 'It is read aloud in every market of {land}. By evening three sworn kings have sent their oaths back.', { land: region(r) }), true);
    if (!dispute(r, today(), true)) news(t('dff.rs.crQuiet', 'But nobody in {land} is strong enough to reach for the crown. The heir stays, and blushes.', { land: region(r) }), true);
    courts()?.did('meddled', r);
  }

  function day(/** @type {number} */ d) { if (cw()) civilDay(d); else if (d % 2 === 0) factionsDay(d); for (const r of Object.keys(X().su)) disputeDay(Number(r), d); }
  const cap = (/** @type {string} */ s) => s.charAt(0).toUpperCase() + s.slice(1);

  // ---- the pages
  function view() {
    const x = X(), c = cw(), blind = lords().treason('whispers'), blocks = /** @type {any[]} */ ([]), su = Object.keys(x.su).map(Number);
    if (c) {
      const w = Object.entries(c.sd);
      blocks.push({ type: 'group', wide: true, items: [{ type: 'stats', h: t('dff.rs.hCivil', 'Civil war'), items: [{ label: t('dff.rs.cwScore', 'Who is winning'), value: (c.n + 100) / 2, max: 100, text: `${c.n > 0 ? '+' : ''}${Math.round(c.n)}`, ink: c.n >= 0 ? '#46b85c' : '#e24040' }] },
        { type: 'rows', items: [...c.k.filter(place).map((/** @type {string} */ k) => ({ stance: 'enemy', name: nameOf(k), meta: t('dff.rs.cwRebel', 'rebel, {n} soldiers', { n: men(k) }) })), ...w.map(([k, n]) => ({ stance: n ? 'ally' : 'neutral', name: nameOf(k), meta: n ? t('dff.rs.cwOurs', 'rides for you') : t('dff.rs.cwWait', 'waits to see who wins') }))] },
        { type: 'acts', items: [{ label: t('dff.rs.cwTable', 'Talk, call banners, win over those who wait'), kind: 'main', act: table }] }] });
    }
    blocks.push({ type: 'group', items: [{ type: 'rows', h: t('dff.rs.hFactions', 'Who plots together'), items: blind ? [{ name: t('dff.rs.fBlind', 'Your master of whispers says that all is well.') }] : x.f.length ? x.f.map((/** @type {any} */ f) => ({ stance: 'enemy', name: cap(t('dff.rs.fWant', 'They want {aim}', { aim: /** @type {any} */ (AIM())[f.t] })), meta: t('dff.rs.fMeta', '{n} lords, {p}% of what they need', { n: f.k.length, p: Math.min(100, Math.round((might(f) / dares()) * 100)) }), act: () => list([t('dff.rs.fIs', '{names} want {aim}.', { names: f.k.map(nameOf).join(', '), aim: /** @type {any} */ (AIM())[f.t] }) + (f.t === 'claim' ? ` ${t('dff.rs.uWho', 'Their choice is {who}.', { who: claimant(f) })}` : ''), t('dff.rs.fHow', 'Give what they want to any of them, or frighten them, and they may leave it.')], [...f.k.slice(0, 6).map((/** @type {string} */ k) => /** @type {[string, () => void]} */ ([t('dff.rs.fSpeak', 'Deal with {town}', { town: nameOf(k) }), () => lords().page(k)])), ...(kinOf(f) ? [/** @type {[string, () => void]} */ ([t('dff.rs.fKin', 'Be rid of {n}', { n: kinOf(f).n }), () => kinslay(f)])] : []), ...(f.u != null ? [/** @type {[string, () => void]} */ ([t('dff.rs.fAnswer', 'Answer their letter'), () => askUltimatum({ a: f.t })])] : [])]) })) : [{ name: t('dff.rs.fNone', 'Nobody, that you know of') }] }] });
    const who = heirs(), parts = R.divide(lands(), Math.max(1, Math.min(3, 1 + Math.max(0, who.length - 1))), x.law);
    blocks.push({ type: 'group', items: [{ type: 'text', h: t('dff.rs.hAfter', 'After you'), lines: [t('dff.rs.lawIs', 'By your law, {law}.', { law: /** @type {any} */ (LAW())[x.law] }), ...(who.length ? parts.map((ks, i) => `${who[i] ?? '?'}: ${ks.map(nameOf).join(', ') || t('dff.rs.nothing', 'nothing')}`).slice(0, x.law === 'partition' ? 3 : 1) : [t('dff.rs.noHeir', 'You have no heir. When you die, they will fight over it.')])] }, { type: 'acts', items: [{ label: t('dff.rs.lawAsk', 'Change the law'), act: lawPage }] }] });
    if (su.length) blocks.push({ type: 'rows', h: t('dff.rs.hDisputes', 'Crowns in dispute'), items: su.map((r) => ({ stance: x.su[r].me != null ? 'ally' : 'enemy', name: region(r), meta: t('dff.rs.suRow', '{n} would rule, {d} days', { n: x.su[r].c.length, d: Math.max(0, x.su[r].u - today()) }), act: () => disputePage(r) })) });
    return blocks;
  }
  const heard = (/** @type {any} */ m) => { for (const [r, y] of Object.entries(m ?? {})) { if (!/^\d+$/.test(r)) continue; const w = R.cleanDispute(y), had = X().su[r]; if (!w) { delete X().su[r]; continue; } if (had?.me != null) w.me = had.me; X().su[r] = w; if (!had && near(Number(r))) news(t('dff.rs.suHeard', 'The crown of {land} is in dispute.', { land: region(Number(r)) }), true); } };
  return { rebel, cw, pretender, might, factionsDay, yields, askUltimatum, civil, civilDay, banners, blow, won, askWon, table, kinslay, lawPage, shaken, coup, will, inherit, dispute, kingDead, disputeDay, crownOne, fought, disputePage, back, courtRows, bombshell, day, view, heard, heirs, leader };
}
