// @ts-check
// THE REALM IN DANGER, THE TABLE (Daggerfall Ultimate): a peace is a list of things asked, each with its price in war score and in fear; hostages stand surety for
// it; and lords who are frightened together swear together, and march together. strifeLaw.js holds the rules.
import { t } from '../textManager.js';
import * as L from './townLaw.js';
import * as C from './courtLaw.js';
import * as K from './crownLaw.js';
import * as R from './strifeLaw.js';

/** @param {any} z */
export function createPeace(z) {
  const { o, S, X, place, nameOf, today, rec, open_, men, mine, myTowns, lord, lordName, news, list, poor, addRep, setRep, tell, roll, inRegion, spend, addWar, me } = z;
  const crown = () => z.crown(), house = () => z.house(), rule = () => z.rule(), lords = () => z.lords(), dip = () => z.dip();
  const region = o.regionName;

  // ---- hostages
  const holds = (/** @type {string} */ k) => X().hs.some((/** @type {any} */ x) => x.k === k);
  const childOf = (/** @type {string} */ k) => { const p = house().person(k); return p == null ? null : C.heirOf(p); };
  const childName = (/** @type {any} */ x) => o.person(x.p, place(x.k)?.region ?? 17);
  function take(/** @type {string} */ k) { const p = childOf(k); if (p == null || holds(k)) return; X().hs.push({ k, p, d: today() }); news(t('dff.rs.hsCome', '{n}, heir of {town}, comes to live under your roof. While they do, that house will not move against you.', { n: childName({ k, p }), town: nameOf(k) }), true); }
  function askWard(/** @type {string} */ k) {
    const x = lords().one(k);
    if (!x || !z.once(k, 'ward')) return;
    const p = x.kind === 'vassal' ? childOf(k) : C.heirOf(x.p), n = L.clamp(Math.round(lords().loyal(x) * 0.7 + X().h * 0.3 + X().dr * 0.3 - (X().br.some((/** @type {any} */ b) => b.t === 'child') ? 60 : 0)), 3, 92);
    list([t('dff.rs.wardAsk', 'Their heir would be raised in your house, and would be safe there. That is how it is said. ({n} in 100)', { n })], [[t('dff.rs.wardDo', 'Ask it of them'), () => {
      z.doing(k, 'ward');
      if (roll() * 100 >= n) { lords().please(x, -8); o.say(t('dff.rs.wardNo', '"My child is well where they are." The smile does not reach the eyes.')); return; }
      X().hs.push({ k, p, d: today() }); lords().please(x, -4); rule().did('warded'); news(t('dff.rs.wardYes', '{n} arrives with two chests and a pony, and does not cry until night.', { n: o.person(p, place(k).region) }), true);
    }]]);
  }
  const gone = (/** @type {any} */ x) => { X().hs = X().hs.filter((/** @type {any} */ y) => y !== x); };
  function free(/** @type {any} */ x) {
    const far = R.turned(today() - x.d), p = house().person(x.k), y = lords().one(x.k);
    gone(x); rule().did('returned');
    if (p != null) house().opinionAdd(p, 12 + Math.round(far * 0.25));
    if (y) lords().please(y, 8);
    if (p != null) house().opinionAdd(C.heirOf(p), Math.round(far * 0.6));
    news(far >= 60 ? t('dff.rs.hsBackTurned', '{n} goes home to {town}, speaking like one of yours. One day that will be their lord.', { n: childName(x), town: nameOf(x.k) }) : t('dff.rs.hsBack', '{n} goes home to {town}.', { n: childName(x), town: nameOf(x.k) }), true);
  }
  function kill(/** @type {any} */ x) {
    gone(x); rule().did('child'); rule().quarrel(x.k, 'child');
    for (const y of lords().all()) lords().please(y, -5);
    news(t('dff.rs.hsKilled', 'It is done at dawn, before anyone can ask for mercy. {town} gets the small chest back.', { town: nameOf(x.k) }), true);
  }
  function hostagePage(/** @type {any} */ x) {
    const g = R.wantGold(place(x.k), o.level()) * 2, far = R.turned(today() - x.d);
    list([t('dff.rs.hsHead', '{n}, heir of {town}, has lived in your house for {d} days.', { n: childName(x), town: nameOf(x.k), d: today() - x.d }), far >= 60 ? t('dff.rs.hsLoves', 'They call your hall home now.') : t('dff.rs.hsMisses', 'They still ask when they may go home.')], [
      [t('dff.rs.hsFree', 'Send them home'), () => free(x)],
      [t('dff.rs.hsSell', 'Let them be bought free for {g} gold', { g }), () => { gone(x); o.give(g); news(t('dff.rs.hsSold', 'The gold comes, and the child goes.'), true); }],
      [t('dff.rs.hsKill', 'Put them to death'), () => list([t('dff.rs.hsKillSure', 'They are a child. It will be remembered for as long as your house has a name.')], [[t('dff.rs.hsKillYes', 'Do it'), () => kill(x)]])]]);
  }
  // one of the player's own, in another's hall
  const kin = (/** @type {string} */ id) => (S().house?.kin ?? []).find((/** @type {any} */ y) => y.id === id && !y.dead) ?? null;
  const spare = () => (S().house?.kin ?? []).find((/** @type {any} */ y) => !y.dead && y.id !== S().house.head && ['brother', 'sister'].includes(y.rel) && !X().hg.some((/** @type {any} */ h) => h.id === y.id)) ?? null;
  function give(/** @type {string} */ k) { const x = spare(); if (!x) return; x.job = 'none'; X().hg.push({ id: x.id, k, d: today() }); news(t('dff.rs.hgGone', '{n} of your house rides to {town} as a hostage for your word. Break it, and they die.', { n: x.n, town: nameOf(k) }), true); }
  function comeHome(/** @type {any} */ h) {
    const x = kin(h.id), far = R.turned(today() - h.d);
    X().hg = X().hg.filter((/** @type {any} */ y) => y !== h);
    if (!x) return;
    x.op = L.clamp(x.op - Math.round(far * 0.7), -100, 100);
    news(far >= 60 ? t('dff.rs.hgStranger', '{n} is home from {town}, in foreign clothes, and laughs at other jokes. You are not sure whose side they are on.', { n: x.n, town: nameOf(h.k) }) : t('dff.rs.hgHome', '{n} is home from {town}, thinner, and glad.', { n: x.n, town: nameOf(h.k) }), true);
  }
  function kinPage(/** @type {any} */ h) {
    const x = kin(h.id), g = R.wantGold(place(h.k), o.level()) * 3;
    if (!x) return;
    list([t('dff.rs.hgHead', '{n} has lived in the hall of {town} for {d} days. They are {p} in 100 theirs by now.', { n: x.n, town: nameOf(h.k), d: today() - h.d, p: R.turned(today() - h.d) })], [[t('dff.rs.hgBuy', 'Buy them home ({g} gold)', { g }), () => { if (!o.pay(g)) { poor(); return; } comeHome(h); }]]);
  }
  /** The player has broken faith with a town: whoever of theirs it holds pays. */
  function oathBroken(/** @type {string} */ k) {
    for (const h of [...X().hg]) {
      if (h.k !== k && crown().root(h.k) !== crown().root(k)) continue;
      const x = kin(h.id), p = house().person(h.k);
      X().hg = X().hg.filter((/** @type {any} */ y) => y !== h);
      if (!x) continue;
      if (p != null && (C.traitsOf(p).includes(14) || C.traitsOf(p).includes(8))) { news(t('dff.rs.hgMercy', '{who} of {town} could have killed {n}, and sends them home instead, with a letter you do not read aloud.', { who: lordName(lord(h.k), place(h.k).region), town: nameOf(h.k), n: x.n }), true); continue; }
      house().kinDies(x, t('dff.rs.hgDies', ', put to death in {town} for your broken word', { town: nameOf(h.k) })); rule().did('broke');
    }
  }

  // ---- the table
  const open = /** @type {Record<string, Set<string>>} */ ({});
  function terms(/** @type {string} */ top, /** @type {any} */ w) {
    const g = w.g, p = place(top), out = /** @type {any[]} */ ([]), fee = L.kindOf(p).fee, score = Math.round(w.n), may = (/** @type {string} */ k) => place(k) && !mine(k) && !lord(k).me && !S().ties[k]?.v, far = (/** @type {number} */ n) => n * R.fearFactor(rule().lg());
    const aeOf = (/** @type {string} */ k) => K.fearOf(place(k), /** @type {any} */ (w.cb));
    out.push({ id: 'gold', cost: R.TERMS.gold, label: t('dff.rs.mGold', 'They pay {g} gold', { g: K.peaceGold(fee, score) }), fear: 0, go: () => o.give(K.peaceGold(fee, score)) });
    out.push({ id: 'ransom', cost: R.TERMS.ransom, label: t('dff.rs.mRansom', 'They pay {g} gold more, for their dead', { g: Math.round(fee * 1.2) }), fear: 2, go: () => o.give(Math.round(fee * 1.2)) });
    if (may(g)) {
      out.push({ id: 'serve', not: 'cede', cost: R.TERMS.serve + C.landWorth(place(g)) * 4, label: t('dff.rs.mServe', '{town} serves you', { town: nameOf(g) }), fear: far(aeOf(g) / 2), at: place(g).region, go: () => house().bind(g) });
      out.push({ id: 'cede', not: 'serve', cost: R.TERMS.cede + C.landWorth(place(g)) * 5, label: t('dff.rs.mCede', '{town} is yours', { town: nameOf(g) }), fear: far(aeOf(g)), at: place(g).region, go: () => { z.cede(g); rule().given(g, w.cb === 'none' ? 'treaty' : 'claim'); } });
    }
    const more = L.reachOf(p, inRegion(p.region)).map(L.keyOf).filter((/** @type {string} */ k) => k !== g && k !== top && may(k) && (crown().root(k) === top || rec(k)?.own === top)).slice(0, 2);
    for (const k of more) out.push({ id: `also ${k}`, cost: R.TERMS.cede + C.landWorth(place(k)) * 5, label: t('dff.rs.mAlso', '{town} as well is yours', { town: nameOf(k) }), fear: far(aeOf(k) * 1.2), at: place(k).region, go: () => { z.cede(k); rule().given(k, 'treaty'); } });
    const under = Object.keys(S().rec).filter((k) => rec(k)?.own === top && !mine(k) && !rec(k)?.l?.me && place(k))[0];
    if (under) out.push({ id: 'free', cost: R.TERMS.free, label: t('dff.rs.mFree', 'They let {town} go free', { town: nameOf(under) }), fear: -4, go: () => { const r = rec(under); delete r.own; delete r.od; delete r.l; addRep(under, 30); tell(under); } });
    if (house().person(top) != null && !holds(top)) out.push({ id: 'hostage', cost: R.TERMS.hostage, label: t('dff.rs.mHostage', 'Their heir comes to you as a hostage'), fear: 1, go: () => take(top) });
    out.push({ id: 'humble', cost: R.TERMS.humble, label: t('dff.rs.mHumble', 'Their lord kneels to you in public'), fear: 3, go: () => { rule().did('humble'); X().lb = Math.min(40, X().lb + 5); if (roll() < 0.35) rule().quarrel(top, 'shame'); } });
    if ((S().cr.ae[p.region] ?? 0) >= 1) out.push({ id: 'keep', cost: R.TERMS.keep, label: t('dff.rs.mKeep', 'They swear that your conquests are just'), fear: -(S().cr.ae[p.region] ?? 0) / 2, go: () => {} });
    if (spare()) out.push({ id: 'ward', cost: R.TERMS.ward, label: t('dff.rs.mWard', 'You give them {n} as a hostage', { n: spare().n }), fear: 0, go: () => give(top) });
    return out;
  }
  /** What the lords of a land would make of it: who would swear against the player at that much fear. */
  const wouldSwear = (/** @type {number} */ r, /** @type {number} */ fear) => foes(r).filter((/** @type {string} */ k) => !X().co[r]?.k.includes(k) && R.swears(house().opinion(k) - (fear - crown().fear(r)) * 0.4, fear, X().br.length)).length;
  function table(/** @type {string} */ k) {
    if (z.war().rebel(k)) { z.war().table(); return; }
    const dw = S().cr.dw, top = dw[crown().root(k)] ? crown().root(k) : k, w = dw[top];
    if (!w) return;
    const set = (open[top] ??= new Set()), all = terms(top, w), on = all.filter((x) => set.has(x.id)), n = R.bill(on.map((x) => x.cost)), score = Math.round(w.n), need = on.some((x) => x.cost > 0) ? n : Math.min(n, K.PEACE.white), rows = /** @type {[string, () => void][]} */ ([]);
    const lands = new Map(); for (const x of on) lands.set(x.at ?? place(top).region, (lands.get(x.at ?? place(top).region) ?? 0) + x.fear);
    rows.push([on.length ? t('dff.rs.mSeal', 'Seal this peace (needs score {n}, you have {s})', { n: need, s: score }) : t('dff.rs.mStop', 'Stop as things stand (needs score {n}, you have {s})', { n: need, s: score }), () => {
      if (Math.round(w.n) < need) { o.say(t('dff.town.ptNo', 'They laugh at you. Your war score is {n}, and this asks {m}.', { n: Math.round(w.n), m: need })); return; }
      if (S().wars.some((/** @type {any} */ y) => y.by === me() && (y.b === w.g || y.b === top))) { o.say(t('dff.town.peaceMarch', 'Your soldiers are already on the march there.')); return; }
      const ae = S().cr.ae, was = { ...ae };
      for (const x of on) x.go();
      for (const r of Object.keys(ae)) if (was[r] == null) delete ae[r]; else ae[r] = was[r];   // the table names its own price in fear
      for (const [r, f] of lands) { const y = L.clamp((ae[r] ?? 0) + f, 0, K.AE_MOST); if (y > 0) ae[r] = y; else delete ae[r]; }
      delete open[top]; crown().makePeace(top);
    }]);
    for (const x of all) rows.push([`${set.has(x.id) ? '\u2713 ' : ''}${x.label} (${x.cost > 0 ? x.cost : `+${-x.cost}`})`, () => { if (set.has(x.id)) set.delete(x.id); else { set.add(x.id); if (x.not) set.delete(x.not); } table(top); }]);
    if (score < 0) { const pay = K.buyOff(L.kindOf(place(top)).fee, score); rows.splice(1, 0, [t('dff.town.ptBuy', 'Pay them {g} gold to stop', { g: pay }), () => { if (!o.pay(pay)) { poor(); return; } delete open[top]; crown().makePeace(top); }]); }
    const said = [...lands].filter(([, f]) => Math.round(f)).map(([r, f]) => { const a = crown().fear(r), b = L.clamp(Math.round(a + f), 0, 100), m = wouldSwear(r, b); return t('dff.rs.mFear', 'Fear of you in {land}: {a} now, {b} after', { land: region(r), a, b }) + (m ? t('dff.rs.mSwear', ', and {n} lords would swear against you', { n: m }) : '') + '.'; });
    list([t('dff.town.ptHead', 'The war with {town}. War score {n} of 100, after {d} days.', { town: nameOf(top), n: score, d: Math.max(0, today() - w.d) }), t('dff.rs.mHow', 'Press each thing you ask for. Asked together, each costs more.'), ...said], rows);
  }

  // ---- coalitions
  const foes = (/** @type {number} */ r) => inRegion(r).map(L.keyOf).filter((/** @type {string} */ k) => house().person(k) != null && !lord(k).ch && !S().ties[k]?.v && !S().ties[k]?.a && !S().ties[k]?.tr && !holds(k) && !crown().truced(k) && !z.war().rebel(k) && men(k) >= 3).sort((/** @type {string} */ a, /** @type {string} */ b) => men(b) - men(a)).slice(0, 14);
  const fearIn = (/** @type {number} */ r) => crown().fear(r);
  const sworn = (/** @type {string} */ k) => { const r = place(k)?.region ?? -1; return X().co[r]?.k.includes(k) ? X().co[r] : null; };
  function end(/** @type {number} */ r, /** @type {string} */ how, /** @type {number} */ truce = 0) { const x = X().co[r]; if (!x) return; if (truce) for (const k of x.k) { S().cr.truce[k] = today() + truce; if (S().ties[k]) delete S().ties[k].e; } for (const w of [...S().wars]) if (w.co === r && w.cm === me()) z.callOff(w.a); delete X().co[r]; news(how, true); }
  function coalDay(/** @type {number} */ d) {
    const x = X();
    for (const r of new Set([...Object.keys(x.co).map(Number), ...Object.keys(S().cr.ae).map(Number), ...myTowns().map((/** @type {string} */ k) => place(k).region)])) {
      const fear = fearIn(r), list_ = foes(r);
      let c = x.co[r];
      if (c) {
        for (const k of [...c.k]) if (!place(k) || mine(k) || lord(k).me || S().ties[k]?.v || S().ties[k]?.a || holds(k) || (!c.war && (fear < R.COAL_ENDS || house().opinion(k) >= 20))) { c.k = c.k.filter((/** @type {string} */ y) => y !== k); }
        if (c.k.length < 2 && !c.war || !c.k.length) { end(r, t('dff.rs.coOver', 'The lords of {land} who swore against you have gone their own ways.', { land: region(r) })); continue; }
      }
      const k = list_.find((/** @type {string} */ q) => !c?.k.includes(q) && R.swears(house().opinion(q), fear, x.br.length) && roll() * 3 < 1);
      if (k && (c?.k.length ?? 0) < R.COAL_MOST && !c?.war) {
        if (!c) { const two = list_.find((/** @type {string} */ q) => q !== k && R.swears(house().opinion(q), fear, x.br.length)); if (!two) continue; c = x.co[r] = { k: [k, two], d, n: 0, nx: d + 20 }; news(t('dff.rs.coBegun', '{a} and {b} have sworn to stand together against you. Others in {land} are listening. Touch one, and you fight them all.', { a: nameOf(k), b: nameOf(two), land: region(r) }), true, d); }
        else { c.k.push(k); news(t('dff.rs.coJoins', '{town} has joined the lords sworn against you in {land}.', { town: nameOf(k), land: region(r) }), true, d); }
      }
      if (!c) continue;
      const theirs = c.k.reduce((/** @type {number} */ s, /** @type {string} */ q) => s + men(q), 0), ours = myTowns().reduce((/** @type {number} */ s, /** @type {string} */ q) => s + men(q), 0);
      if (!c.war) { if (d >= c.nx && theirs > ours * 1.2 && myTowns().some((/** @type {string} */ q) => place(q).region === r)) begin(r, d); continue; }
      if (c.n >= 45) { S().cr.ae[r] = (S().cr.ae[r] ?? 0) / 2; end(r, t('dff.rs.coBroken', 'You have beaten them together, and they will not stand together again. The lords of {land} ask for peace, and have it.', { land: region(r) }), K.TRUCE_DAYS); continue; }
      if (c.n <= -45) { dictated(r); continue; }
      if (d - c.war >= 60) { end(r, t('dff.rs.coTired', 'The lords sworn against you in {land} are tired, and go home.', { land: region(r) }), 40); continue; }
      if (d < c.nx || S().wars.some((/** @type {any} */ w) => w.co === r && w.cm === me())) continue;
      c.nx = d + R.COAL_MARCH;
      const from = c.k.filter((/** @type {string} */ q) => !S().wars.some((/** @type {any} */ w) => w.b === q)).sort((/** @type {string} */ p, /** @type {string} */ q) => men(q) - men(p)), a = from[0], to = a && L.reachOf(place(a), myTowns().map(place)).map(L.keyOf).filter((/** @type {string} */ q) => !S().wars.some((/** @type {any} */ w) => w.b === q))[0], n = a ? Math.floor(men(a) * 0.6) : 0;
      if (!a || !to || n < 2 || L.apart(place(a), place(to)) > 40) continue;
      const h = from.slice(1, 4).map((/** @type {string} */ q) => ({ k: q, n: Math.floor(men(q) * R.COAL_SEND) })).filter((/** @type {any} */ y) => y.n > 0);
      if (addWar({ a, b: to, day: d + L.MARCH_DAYS + 1, n, co: r, cm: me(), ...(h.length ? { h } : {}) })) { spend(a, n); tell(a); dip().take(h); }
    }
  }
  function begin(/** @type {number} */ r, /** @type {number} */ d) {
    const c = X().co[r];
    if (!c || c.war) return;
    c.war = d; c.n = 0; c.nx = d + 1;
    for (const k of c.k) { dip().offend(k); S().cr.gr[k] = d; }
    news(t('dff.rs.coWar', 'The lords sworn against you march together: {names}.', { names: c.k.map(nameOf).join(', ') }), true, d);
  }
  /** They have won: what was taken with nothing but a sword is given back. */
  function dictated(/** @type {number} */ r) {
    const k = myTowns().filter((/** @type {string} */ q) => place(q).region === r && q !== lords().home()).sort((/** @type {string} */ a, /** @type {string} */ b) => R.RIGHTS[/** @type {R.Right} */ (rule().right(a))] - R.RIGHTS[/** @type {R.Right} */ (rule().right(b))])[0];
    if (k) { const q = open_(k); crown().lost(k); delete S().cr.lost[k]; delete q.l; delete q.w; delete q.own; delete q.od; delete q.g; tell(k); S().cr.truce[k] = today() + K.TRUCE_DAYS; }
    S().cr.ae[r] = (S().cr.ae[r] ?? 0) * 0.4; rule().did('yield');
    end(r, k ? t('dff.rs.coLost', 'The sworn lords of {land} have beaten you. They ask one thing: {town} is free.', { land: region(r), town: nameOf(k) }) : t('dff.rs.coLostNone', 'The sworn lords of {land} have beaten you, and go home satisfied.', { land: region(r) }), K.TRUCE_DAYS);
  }
  /** Soldiers of the others, where one of them is attacked. */
  function helpers(/** @type {string} */ k) {
    const c = sworn(k);
    return c ? c.k.filter((/** @type {string} */ q) => q !== k && !S().wars.some((/** @type {any} */ w) => w.b === q)).slice(0, 5).map((/** @type {string} */ q) => ({ k: q, n: Math.floor(men(q) * R.COAL_SEND) })).filter((/** @type {any} */ y) => y.n > 0) : [];
  }
  function touched(/** @type {string} */ k) { if (sworn(k)) begin(place(k).region, today()); }
  function blow(/** @type {string} */ k, /** @type {number} */ n) { const c = sworn(k); if (c?.war) c.n = L.clamp(c.n + n, -100, 100); }
  function coalPage(/** @type {number} */ r) {
    const c = X().co[r];
    if (!c) return;
    const g = c.k.reduce((/** @type {number} */ s, /** @type {string} */ k) => s + L.kindOf(place(k)).gift, 0) * (c.war ? 4 : 2), last = myTowns().filter((/** @type {string} */ k) => place(k).region === r && k !== lords().home() && R.RIGHTS[/** @type {R.Right} */ (rule().right(k))] < 0)[0], rows = /** @type {[string, () => void][]} */ ([]);
    if (last) rows.push([t('dff.rs.coGive', 'Let {town} go free, before them all', { town: nameOf(last) }), () => { const q = open_(last); crown().lost(last); delete S().cr.lost[last]; delete q.l; delete q.w; delete q.own; delete q.od; tell(last); S().cr.ae[r] = (S().cr.ae[r] ?? 0) * 0.3; rule().did('spare'); end(r, t('dff.rs.coGave', 'You give {town} back to its people. The sworn lords look at each other, and have nothing left to swear to.', { town: nameOf(last) }), K.TRUCE_DAYS); }]);
    rows.push([t('dff.rs.coPay', 'Pay them all to go home ({g} gold)', { g }), () => { if (!o.pay(g)) { poor(); return; } end(r, t('dff.rs.coPaid', 'They take the gold, and the oath is forgotten for now.'), 40); }]);
    rows.push([t('dff.rs.coVow', 'Swear to take nothing more in {land} (needs honour 45)', { land: region(r) }), () => { if (X().h < 45) { o.say(t('dff.rs.coVowNo', 'Somebody at the back laughs out loud.')); return; } if (c.war && c.n < -10) { o.say(t('dff.rs.coVowWar', 'They are winning. They do not need your word.')); return; } S().cr.ae[r] = Math.max(0, (S().cr.ae[r] ?? 0) - 20); end(r, t('dff.rs.coVowed', 'They take your word. For 60 days nobody marches. If you break it, nobody will ever take it again.'), 60); }]);
    for (const k of c.k.slice(0, 5)) { const n = L.clamp(Math.round(25 + o.speech() * 0.4 + house().opinion(k) * 0.5 + (X().h - 50) * 0.5), 5, 90), f = L.kindOf(place(k)).gift * 3; if (!c.war) rows.push([t('dff.rs.coTalk', 'Turn {town} away from them ({g} gold, {n} in 100)', { town: nameOf(k), g: f, n }), () => { if (!z.once(k, 'turn')) return; if (!o.pay(f)) { poor(); return; } z.doing(k, 'turn'); if (roll() * 100 >= n) { o.say(t('dff.rs.coTalkNo', '{town} sends the gold back, counted.', { town: nameOf(k) })); return; } c.k = c.k.filter((/** @type {string} */ q) => q !== k); S().cr.truce[k] = today() + 30; news(t('dff.rs.coTalkYes', '{town} finds that it swore in haste.', { town: nameOf(k) }), true); }]); }
    list([t('dff.rs.coHead', 'Sworn against you in {land}: {names}. Together {n} soldiers.', { land: region(r), names: c.k.map(nameOf).join(', '), n: c.k.reduce((/** @type {number} */ s, /** @type {string} */ k) => s + men(k), 0) }), c.war ? t('dff.rs.coAtWar', 'It is war. Who is winning: {n} of 45.', { n: Math.round(c.n) }) : t('dff.rs.coNotYet', 'They wait. Attack one, or stay weaker than they are, and they all come.')], rows);
  }

  // ---- murder at the table
  function feastRow(/** @type {string} */ k) {
    const p = house().person(k);
    if (p == null || !(crown().atWar(k) || z.war().rebel(k) || rule().feud(k) || sworn(k)?.war) || !myTowns().length) return [];
    return [/** @type {[string, () => void]} */ ([t('dff.rs.gsAsk', 'Ask them to your table under guest right, and kill them there'), () => list([t('dff.rs.gsSure', 'They will eat your bread and salt, and be safe, as every guest has been since the world began. It may win this war tonight. No one will ever sit at your table again.')], [[t('dff.rs.gsYes', 'Send the invitation'), () => redFeast(k, p)]])])];
  }
  function redFeast(/** @type {string} */ k, /** @type {number} */ p) {
    const who = lordName(lord(k), place(k).region), came = roll() * 100 < L.clamp(45 + X().h * 0.45 - (C.traitsOf(p).includes(13) ? 25 : 0) - (X().br.some((/** @type {any} */ b) => b.t === 'guest') ? 60 : 0), 3, 92);
    if (!came) { news(t('dff.rs.gsNo', '{who} thanks you for the invitation, and stays at home behind a locked door.', { who }), true); house().opinionAdd(p, -10); return; }
    const c = sworn(k), n = Math.ceil(men(k) * 0.5);
    house().unseat(k, p); if (n) spend(k, n); tell(k); rule().did('guest'); rule().quarrel(k, 'guest');
    if (z.war().rebel(k)) z.war().blow(45); else crown().blow(k, 55);
    if (c?.war) c.n = L.clamp(c.n + 35, -100, 100);
    news(t('dff.rs.gsDone', 'The music stops. {who} dies with your bread still in hand, and {n} of their soldiers in the yard. The war is all but won. You do not sleep.', { who, n }), true);
  }

  // ---- told by the wars
  /** An army sets out: a hostage's own people among them? */
  function struck(/** @type {any} */ w) {
    if (w.by === me() && sworn(w.b)) { const h = helpers(w.b); touched(w.b); if (h.length) { dip().take(h); w.g = [...(w.g ?? []), ...h]; news(t('dff.rs.coHelps', '{names} send {n} soldiers to {town}: they swore to.', { names: h.map((/** @type {any} */ y) => nameOf(y.k)).join(', '), n: L.total(h), town: nameOf(w.b) }), true); } }
    const x = mine(w.b) && X().hs.find((/** @type {any} */ y) => y.k === w.a);
    if (x) z.queue({ t: 'oath', k: w.a });
  }
  function askOath(/** @type {any} */ q) {
    const x = X().hs.find((/** @type {any} */ y) => y.k === q.k);
    if (!x) return false;
    z.pick([t('dff.rs.oathHead', '{town} marches on you, and its heir {n} sits at your fire. They look up when you come in.', { town: nameOf(x.k), n: childName(x) })], [
      [t('dff.rs.oathSpare', 'They are a child. Leave them be'), () => { rule().did('spare'); const p = house().person(x.k); if (p != null) house().opinionAdd(p, 15); }],
      [t('dff.rs.oathSend', 'Send their cloak to the army, and a letter'), () => { if (roll() * 100 < 40 + X().dr * 0.5) { z.callOff(x.k); news(t('dff.rs.oathTurns', 'The army stops on the road for an hour, and then turns round.'), true); } else o.say(t('dff.rs.oathOn', 'The army does not stop. They do not believe you would do it.')); }],
      [t('dff.rs.oathKill', 'They swore an oath. Put the child to death'), () => kill(x)]]);
    return true;
  }
  function day(/** @type {number} */ d) {
    const x = X();
    x.hs = x.hs.filter((/** @type {any} */ y) => place(y.k) && !(lord(y.k).me && !mine(y.k)) && d - y.d < 400);
    for (const h of [...x.hg]) { if (!kin(h.id)) { x.hg = x.hg.filter((/** @type {any} */ y) => y !== h); continue; } if (mine(h.k) || S().ties[h.k]?.v) comeHome(h); else if (d - h.d === R.WARD_TURNS) news(t('dff.rs.hgTurned', '{n} writes from {town} less and less, and no longer asks to come home.', { n: kin(h.id).n, town: nameOf(h.k) }), true, d); }
    coalDay(d);
  }
  function view() {
    const x = X(), co = Object.keys(x.co).map(Number), hs = x.hs.filter((/** @type {any} */ y) => place(y.k)), hg = x.hg.filter((/** @type {any} */ y) => kin(y.id));
    return [
      { type: 'group', items: [{ type: 'rows', h: t('dff.rs.hCoal', 'Lords sworn against you'), items: co.length ? co.map((r) => ({ stance: 'enemy', name: `${region(r)}: ${t('dff.rs.coN', '{n} lords', { n: x.co[r].k.length })}`, meta: x.co[r].war ? t('dff.rs.coRowWar', 'at war, {n}', { n: Math.round(x.co[r].n) }) : t('dff.rs.coRow', 'waiting'), act: () => coalPage(r) })) : [{ name: t('dff.rs.coNone', 'None. Take too much too fast, or break your word, and they will come.') }] }] },
      { type: 'group', items: [{ type: 'rows', h: t('dff.rs.hHostages', 'Hostages'), items: [...hs.map((/** @type {any} */ y) => ({ stance: 'mine', name: `${childName(y)}, ${nameOf(y.k)}`, meta: t('dff.rs.hsRow', 'in your house {d} days', { d: today() - y.d }), act: () => hostagePage(y) })), ...hg.map((/** @type {any} */ y) => ({ stance: 'enemy', name: kin(y.id).n, meta: t('dff.rs.hgRow', 'held in {town}', { town: nameOf(y.k) }), act: () => kinPage(y) }))].concat(hs.length || hg.length ? [] : [/** @type {any} */ ({ name: t('dff.town.noneWord', 'None') })]) }] }];
  }
  return { holds, askWard, hostagePage, kinPage, take, give, free, kill, comeHome, oathBroken, table, terms, coalDay, begin, sworn, helpers, touched, blow, coalPage, feastRow, redFeast, struck, askOath, day, view, spare, kin, wouldSwear, dictated };
}
