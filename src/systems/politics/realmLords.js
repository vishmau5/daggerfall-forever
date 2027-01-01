// @ts-check
// THE REALM IN DANGER, THE LORDS WHO SERVE (Daggerfall Ultimate): every vassal, and every captain who holds a town for the player, wants something of their own;
// how loyal each is and why; and the small council, whose four seats buy loyalty and hand a greedy lord the keys. strifeLaw.js holds the rules.
import { t } from '../textManager.js';
import { mix } from '../cityEvents/cityEventLaw.js';
import * as L from './townLaw.js';
import * as C from './courtLaw.js';
import * as R from './strifeLaw.js';

/** @param {any} z */
export function createLords(z) {
  const { o, S, X, place, nameOf, today, rep, rec, open_, men, mine, myTowns, lord, lordName, news, list, poor, tell, roll } = z;
  const crown = () => z.crown(), house = () => z.house(), rule = () => z.rule(), war = () => z.war(), peace = () => z.peace();

  // ---- who they are
  /** The town the player sits in: no captain is needed there. */
  const home = () => { const h = S().house?.k; return h && mine(h) ? h : myTowns()[0] ?? null; };
  const captainP = (/** @type {string} */ k) => rec(k)?.cp?.s ?? mix(L.seedOf(place(k)), 0xca9);
  /** @returns {{ k: string, p: number, kind: 'vassal'|'captain' }[]} */
  const all = () => [...house().vassals().filter((/** @type {string} */ k) => house().person(k) != null).map((/** @type {string} */ k) => ({ k, p: house().person(k), kind: /** @type {const} */ ('vassal') })), ...myTowns().filter((/** @type {string} */ k) => k !== home()).map((/** @type {string} */ k) => ({ k, p: captainP(k), kind: /** @type {const} */ ('captain') }))];
  const one = (/** @type {string} */ k) => all().find((x) => x.k === k) ?? null;
  const nameIs = (/** @type {{ k: string, p: number, kind: string }} */ x) => (x.kind === 'vassal' ? lordName(lord(x.k), place(x.k).region) : t('dff.rs.captain', 'Captain {name}', { name: o.person(x.p, place(x.k).region) }));
  function mood(/** @type {{ k: string, p: number }} */ x) {
    const m = X().m[x.k];
    if (m?.p === x.p) return m;
    return (X().m[x.k] = { p: x.p, w: null, d: today() - R.WANT_REST + 2 + (mix(x.p, 5) % 14), n: 0, i: 0 });
  }
  const please = (/** @type {{ k: string, p: number }} */ x, /** @type {number} */ n) => { const m = mood(x); m.n = L.clamp(m.n + n, -60, 60); };
  const seatOf = (/** @type {string} */ k) => R.SEATS.find((s) => X().cn[s] === k) ?? null;
  const strain = () => R.strainOf(myTowns().length, house().vassals().length);
  let memo = /** @type {any} */ ({});
  function loyal(/** @type {{ k: string, p: number, kind: string }} */ x) {
    if (memo.d !== today() || memo.h !== X().h || memo.l !== X().dr) memo = { d: today(), h: X().h, l: X().dr, lg: rule().lg(), un: rule().unsure() };
    return R.loyaltyOf({ p: x.p, kind: x.kind, opinion: x.kind === 'vassal' ? house().opinion(x.k) : 0, trust: crown().trust(x.p), rep: rep(x.k), mood: mood(x).n + (S().court.hooks[x.p] ? 12 : 0), strain: strain(), lg: memo.lg, dread: X().dr, seat: !!seatOf(x.k), unsure: memo.un, hostage: peace().holds(x.k), kin: !!rec(x.k)?.l?.kin, winter: z.winter().grumble(x.k) });
  }
  const word = (/** @type {number} */ n) => (n >= 75 ? t('dff.rs.ly5', 'would die for you') : n >= R.WAITS_AT ? t('dff.rs.ly4', 'loyal') : n >= R.LEAVES_AT ? t('dff.rs.ly3', 'keeps the oath') : n >= R.JOINS_AT ? t('dff.rs.ly2', 'grumbles') : t('dff.rs.ly1', 'ready to rise'));

  // ---- what they want
  const WANT = () => ({ gold: t('dff.rs.wGold', 'wants gold'), dues: t('dff.rs.wDues', 'wants its dues forgiven'), office: t('dff.rs.wOffice', 'wants a seat on your council'), land: t('dff.rs.wLand', 'wants land'), glory: t('dff.rs.wGlory', 'wants a battle won under your banner'), peace: t('dff.rs.wPeace', 'wants peace'), crown: t('dff.rs.wCrown', 'wants your place') });
  function met(/** @type {any} */ x, /** @type {number} */ n, /** @type {string} */ say = '') { const m = mood(x); m.w = null; m.d = today(); please(x, n); if (say) o.say(say); }
  /** A battle of the player's is won: those who wanted one have it. */
  function glory() { for (const x of all()) if (mood(x).w === 'glory') { met(x, 14); news(t('dff.rs.gloryHad', '{who} of {town} rode under your banner and won. That is all they asked.', { who: nameIs(x), town: nameOf(x.k) }), false); } }
  function fief(/** @type {string} */ k, /** @type {number} */ p) {
    const r = open_(k);
    r.l = { p }; delete r.w; delete r.g; delete r.own; delete r.od; S().ties[k] = { a: 1, v: 1 }; delete X().rt[k]; delete X().m[k]; z.home_?.(k); tell(k);
    S().cr.vd[k] = today();
  }
  function wantRows(/** @type {{ k: string, p: number, kind: string }} */ x) {
    const m = mood(x), rows = /** @type {[string, () => void][]} */ ([]), g = R.wantGold(place(x.k), o.level()), thanks = t('dff.rs.thanks', '{who} thanks you, and means it.', { who: nameIs(x) });
    if (m.w === 'gold' || m.w === 'dues') { const n = m.w === 'gold' ? g : Math.round(g * 0.7); rows.push([m.w === 'gold' ? t('dff.rs.giveGold', 'Give them {g} gold', { g: n }) : t('dff.rs.giveDues', 'Forgive them {g} gold of dues', { g: n }), () => { if (!o.pay(n)) { poor(); return; } met(x, 16, thanks); }]); }
    if (m.w === 'office') for (const s of R.SEATS) if (!X().cn[s]) rows.push([t('dff.rs.giveSeat', 'Make them {seat} (skill {n} of 20)', { seat: /** @type {any} */ (SEAT())[s], n: R.seatSkill(x.p, s) }), () => { sit(s, x.k); }]);
    if (m.w === 'office' && !rows.length) rows.push([t('dff.rs.noSeat', 'Every seat is taken: look at the council'), () => councilPage()]);
    if (m.w === 'land') {
      if (x.kind === 'captain') rows.push([t('dff.rs.giveFief', 'Make them lord of {town}, sworn to you', { town: nameOf(x.k) }), () => { const nm = nameIs(x); fief(x.k, x.p); please({ k: x.k, p: x.p }, 25); news(t('dff.rs.fiefDone', '{who} holds {town} as its lord now, and serves you.', { who: nm, town: nameOf(x.k) }), true); }]);
      else for (const k of L.reachOf(place(x.k), myTowns().filter((/** @type {string} */ q) => q !== home()).map(place)).slice(0, 4).map(L.keyOf)) rows.push([t('dff.rs.giveTown', 'Give them {town}', { town: nameOf(k) }), () => { fief(k, x.p); met(x, 28, thanks); }]);
    }
    if (m.w === 'crown') rows.push([t('dff.rs.quiet', 'Buy their patience ({g} gold)', { g: g * 2 }), () => { if (!o.pay(g * 2)) { poor(); return; } met(x, 10, t('dff.rs.quietDone', 'They bow a little lower than they need to.')); }]);
    return rows;
  }
  function page(/** @type {string} */ k) {
    const x = one(k);
    if (!x) return;
    const m = mood(x), n = loyal(x), seat = seatOf(k), rows = wantRows(x), kind = L.kindOf(place(k));
    rows.push([t('dff.rs.feast', 'Feast them for a day ({g} gold)', { g: kind.gift }), () => { if (!z.once(k, 'feast')) return; if (!o.pay(kind.gift)) { poor(); return; } z.doing(k, 'feast'); please(x, 4); o.say(t('dff.rs.feasted', '{who} goes home late, and singing.', { who: nameIs(x) })); }]);
    if (!peace().holds(k)) rows.push([t('dff.rs.askWard', 'Ask for their child as a ward of your house'), () => peace().askWard(k)]);
    if (seat) rows.push([t('dff.rs.audit', 'Have their work looked at in secret ({g} gold)', { g: 40 + o.level() * 10 }), () => audit(seat)], [t('dff.rs.unseat', 'Take their seat on the council away'), () => { stand(seat); o.say(t('dff.rs.unseated', 'They hand over the keys without a word.')); }]);
    if (x.kind === 'captain') rows.push([t('dff.rs.replace', 'Put another captain in their place'), () => { swap(k); o.say(t('dff.rs.replaced', 'The old captain is gone by morning. The soldiers look at the new one, and at you.')); }]);
    if (x.kind === 'vassal') rows.push([t('dff.rs.goLord', 'Everything else between you'), () => z.lordPage(k)]);
    list([t('dff.rs.lordHead', '{who}, {town}: {traits}.', { who: nameIs(x), town: nameOf(k), traits: house().traitWords(C.traitsOf(x.p)) }), t('dff.rs.lordIs', 'Loyalty {n} of 100: {word}. {want}.', { n, word: word(n), want: m.w ? /** @type {any} */ (WANT())[m.w] : t('dff.rs.wNone', 'asks for nothing now') }) + (seat ? ` ${t('dff.rs.lordSeat', 'Sits on your council as {seat}.', { seat: /** @type {any} */ (SEAT())[seat] })}` : '')], rows);
  }
  /** A new captain, where the old one was sent away: somebody else's blood, and a town that has seen it. */
  function swap(/** @type {string} */ k) { const r = open_(k), p = mix(captainP(k), 0x1c3); r.cp = { s: p, a: 'veteran', k: 1 }; X().m[k] = { p, w: null, d: today(), n: 4, i: 0 }; z.addRep(k, -3); for (const s of R.SEATS) if (X().cn[s] === k) delete X().cn[s]; tell(k); }

  // ---- the council
  const SEAT = () => ({ hand: t('dff.rs.sHand', 'first counsellor'), coin: t('dff.rs.sCoin', 'master of coin'), war: t('dff.rs.sWar', 'master of war'), whispers: t('dff.rs.sWhispers', 'master of whispers') });
  const SEAT_IS = () => ({ hand: t('dff.rs.iHand', 'calms the other lords'), coin: t('dff.rs.iCoin', 'brings in more tax'), war: t('dff.rs.iWar', 'your soldiers fight better'), whispers: t('dff.rs.iWhispers', 'guards you from plots, and brings you secrets') });
  const sits = (/** @type {string} */ s) => { const k = X().cn[s]; return k ? one(k) : null; };
  const gives = (/** @type {string} */ s) => { const x = sits(s); return x ? R.seatSkill(x.p, s) * (treason(s) ? 0.3 : 1) : 0; };
  const treason = (/** @type {string} */ s) => { const x = sits(s); return x ? R.treachery(x.p, s, loyal(x)) : null; };
  function sit(/** @type {any} */ s, /** @type {string} */ k) {
    const x = one(k), was = seatOf(k);
    if (!x) return;
    if (was) delete X().cn[was];
    if (X().cn[s] && X().cn[s] !== k) stand(s);
    X().cn[s] = k; delete X().cf[s];
    if (mood(x).w === 'office') met(x, 12); else please(x, 4);
    news(t('dff.rs.seated', '{who} of {town} is your {seat} now.', { who: nameIs(x), town: nameOf(k), seat: /** @type {any} */ (SEAT())[s] }), true);
  }
  function stand(/** @type {string} */ s) { const x = sits(s); delete X().cn[s]; delete X().cf[s]; if (x) please(x, -16); }
  function audit(/** @type {string} */ s) {
    const x = sits(s), g = 40 + o.level() * 10;
    if (!x || !z.once(x.k, 'audit')) return;
    if (!o.pay(g)) { poor(); return; }
    z.doing(x.k, 'audit');
    if (roll() * 100 >= R.auditChance(house().power(), R.seatSkill(x.p, s))) { please(x, -3); o.say(t('dff.rs.auditNone', 'Your people come back with nothing. That may mean there is nothing, or that someone is careful.')); return; }
    if (!treason(s)) { o.say(t('dff.rs.auditClean', '{who} serves you honestly. It is almost a surprise.', { who: nameIs(x) })); return; }
    caught(s);
  }
  const CRIME = () => ({ skims: t('dff.rs.cSkims', 'has been keeping part of your taxes'), leaks: t('dff.rs.cLeaks', 'has been selling your plans of war'), hides: t('dff.rs.cHides', 'has been hiding from you what your lords say'), plots: t('dff.rs.cPlots', 'has been counting who would follow them instead of you') });
  function caught(/** @type {string} */ s) {
    const x = sits(s), c = treason(s);
    if (!x || !c) return;
    const who = nameIs(x), g = R.wantGold(place(x.k), o.level());
    X().cf[s] = today();
    z.pick([t('dff.rs.caught', 'Here is the proof: {who} of {town}, your {seat}, {crime}.', { who, town: nameOf(x.k), seat: /** @type {any} */ (SEAT())[s], crime: /** @type {any} */ (CRIME())[c] })], [
      [t('dff.rs.pnHook', 'Say that you know, and keep the proof'), () => { S().court.hooks[x.p] = { s: 1 }; please(x, 6); o.say(t('dff.rs.pnHooked', 'They are very careful from now on, and very polite.')); }],
      [t('dff.rs.pnFine', 'Make them pay {g} gold', { g }), () => { o.give(g); please(x, -14); rule().did('punish'); }],
      [t('dff.rs.pnOut', 'Throw them off the council'), () => { stand(s); }],
      [t('dff.rs.pnDeath', 'Have them put to death'), () => death(x)]]);
  }
  /** One who serves is put to death. */
  function death(/** @type {{ k: string, p: number, kind: string }} */ x) {
    const who = nameIs(x), k = x.k;
    for (const s of R.SEATS) if (X().cn[s] === k) { delete X().cn[s]; delete X().cf[s]; }
    if (x.kind === 'vassal') { house().unseat(k, x.p); rule().quarrel(k, 'death'); } else swap(k);
    rule().did('execute');
    for (const y of all()) if (y.k !== k) please(y, C.traitsOf(y.p).includes(6) ? -8 : -3);
    news(t('dff.rs.died', '{who} is put to death before the gates. The other lords watch, and say nothing.', { who }), true);
  }

  // ---- the days
  function day(/** @type {number} */ d) {
    const x = X(), here = all(), keys = new Set(here.map((y) => y.k)), still = !Object.keys(S().cr.dw).length && !x.cw && !S().wars.some((/** @type {any} */ w) => mine(w.b) || w.by === z.me());
    for (const k of Object.keys(x.m)) if (!keys.has(k)) delete x.m[k];
    for (const s of R.SEATS) if (x.cn[s] && !keys.has(x.cn[s])) { delete x.cn[s]; delete x.cf[s]; }
    for (const y of here) {
      const m = mood(y);
      if (m.d > d) m.d = d;
      if (d % 9 === 0 && m.n) m.n -= Math.sign(m.n);
      if (m.w === 'peace' && still && d - m.d >= 12) { met(y, 12); continue; }
      if (m.w && d - m.d >= R.WANT_DAYS) { const w = m.w; m.w = null; m.d = d; please(y, w === 'crown' ? -4 : -12); if (w !== 'peace' || !still) news(t('dff.rs.wantLost', '{who} of {town} has waited long enough. What they wanted, they will find elsewhere.', { who: nameIs(y), town: nameOf(y.k) }), loyal(y) < R.LEAVES_AT, d); continue; }
      if (!m.w && d - m.d >= R.WANT_REST) { m.w = R.wantOf(y.p, m.i++); m.d = d; if (m.w === 'office' && seatOf(y.k)) m.w = 'gold'; if (m.w !== 'crown') news(t('dff.rs.wantNew', '{who} of {town} {want}.', { who: nameIs(y), town: nameOf(y.k), want: /** @type {any} */ (WANT())[m.w] }), loyal(y) < R.WAITS_AT, d); }
    }
    // the council at work, for whoever it works for
    const c = treason('coin');
    if (c) for (const k of myTowns()) { const r = rec(k); if (r?.g > 0) r.g *= 1 - R.SKIM; }
    const w = sits('whispers'), w_ = treason('whispers');
    if (w && !w_) {
      const sharp = R.seatSkill(w.p, 'whispers');
      for (const s of /** @type {const} */ (['coin', 'war', 'hand'])) if (treason(s) && !(d - (x.cf[s] ?? -99) < 40) && roll() * 100 < 1 + sharp * 0.3) { z.queue({ t: 'minister', s }); break; }
      if (roll() * 100 < 0.8 + sharp * 0.12) whisper(d);
    }
  }
  /** The master of whispers has something. */
  function whisper(/** @type {number} */ d) {
    const near = house().near?.() ?? z.dip().known().filter((/** @type {string} */ k) => house().person(k) != null && !S().court.known[house().person(k)]), k = near[mix(d, 0x77) % Math.max(1, near.length)];
    if (!k) return;
    const p = house().person(k), s = C.secretOf(p);
    S().court.known[p] = 1;
    if (s != null) news(t('dff.rs.whisper', 'Your master of whispers leaves a note: there is something to know about {who} of {town}. It is under Intrigue.', { who: lordName(lord(k), place(k).region), town: nameOf(k) }), true, d);
  }

  // ---- the pages
  function councilPage() {
    list([t('dff.rs.councilHow', 'A seat buys loyalty. It also gives a greedy or a bitter lord the keys.')], R.SEATS.map((s) => { const x = sits(s); return [`${cap(/** @type {any} */ (SEAT())[s])}: ${x ? `${nameIs(x)}, ${nameOf(x.k)}` : t('dff.rs.empty', 'empty')}`, () => seatPage(s)]; }));
  }
  function seatPage(/** @type {any} */ s) {
    const now = sits(s), who = all().filter((x) => x.k !== now?.k).sort((a, b) => R.seatSkill(b.p, s) - R.seatSkill(a.p, s)).slice(0, 7);
    list([t('dff.rs.seatIs', 'The {seat} {does}.', { seat: /** @type {any} */ (SEAT())[s], does: /** @type {any} */ (SEAT_IS())[s] }) + (now ? ` ${t('dff.rs.seatNow', '{who} sits there: skill {n} of 20.', { who: nameIs(now), n: R.seatSkill(now.p, s) })}` : '')],
      [...(now ? [/** @type {[string, () => void]} */ ([t('dff.rs.audit', 'Have their work looked at in secret ({g} gold)', { g: 40 + o.level() * 10 }), () => audit(s)]), /** @type {[string, () => void]} */ ([t('dff.rs.seatClear', 'Leave the seat empty'), () => stand(s)])] : []), ...who.map((x) => /** @type {[string, () => void]} */ ([`${nameIs(x)}, ${nameOf(x.k)} (${t('dff.rs.seatRow', 'skill {n}, loyalty {l}', { n: R.seatSkill(x.p, s), l: loyal(x) })})`, () => sit(s, x.k)]))]);
  }
  const cap = (/** @type {string} */ s) => s.charAt(0).toUpperCase() + s.slice(1);
  function view() {
    const here = all().map((x) => ({ x, n: loyal(x) })).sort((a, b) => a.n - b.n), st = Math.round(strain());
    return [
      { type: 'group', items: [{ type: 'rows', h: t('dff.rs.hLords', 'Those who serve you ({n})', { n: here.length }), items: here.length ? here.slice(0, 40).map(({ x, n }) => ({ stance: n >= R.WAITS_AT ? 'ally' : n >= R.JOINS_AT ? 'neutral' : 'enemy', name: nameIs(x), meta: `${nameOf(x.k)}: ${n}, ${mood(x).w ? /** @type {any} */ (WANT())[mood(x).w] : word(n)}`, act: () => page(x.k) })) : [{ name: t('dff.rs.noLords', 'Nobody yet. Vassals, and captains of towns past your first, appear here.') }] },
        { type: 'text', lines: [t('dff.rs.lordsHow', 'Press one to see what they want. Below {n} they begin to plot together.', { n: R.JOINS_AT }), ...(st > 0 ? [t('dff.rs.strainIs', 'Your realm is large: every lord is {n} harder to hold for it.', { n: st })] : [])] }] },
      { type: 'group', items: [{ type: 'rows', h: t('dff.rs.hCouncil', 'The small council'), items: R.SEATS.map((s) => { const x = sits(s); return { stance: x ? (x && X().cf[s] ? 'enemy' : 'ally') : 'neutral', name: cap(/** @type {any} */ (SEAT())[s]), meta: x ? nameIs(x) : t('dff.rs.emptyIs', 'empty: {does}', { does: /** @type {any} */ (SEAT_IS())[s] }), act: () => seatPage(s) }; }) }] }];
  }
  return { all, one, home, nameIs, mood, please, loyal, word, strain, glory, page, sits, gives, treason, sit, stand, audit, caught, death, day, view, seatOf, swap, captainP, councilPage, whisper };
}
