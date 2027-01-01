// @ts-check
// TOWN POLITICS, THE CROWNS (Daggerfall Ultimate): every province has a king. Kings go to war, call their banners, and the player may ride
// with them; the player's own wars are fought for a reason, counted, and ended at a table with a truce after; conquest frightens the
// neighbours; lords learn to trust the player or not, and owe or are owed; and settlements serve the player in one of three ways.
// crownLaw.js holds the rules; townPolitics.js owns the settlements, the marches and the battles, and lends what this needs. S().cr is kept.
import { t } from '../textManager.js';
import { mix } from '../cityEvents/cityEventLaw.js';
import * as L from './townLaw.js';
import * as C from './courtLaw.js';
import * as K from './crownLaw.js';
import { fearFactor } from './strifeLaw.js';

const NEAR = 10;   // map pixels: settlements of two provinces so near share a border

/** @param {any} c what townPolitics.js lends */
export function createCrown(c) {
  const { o, S, place, nameOf, today, rep, setRep, addRep, mine, myTowns, men, rec, tell, news, list, lord, poor, once, doing, isWild, inRegion, me, roll, acts, days_ } = c;
  const X = () => (S().cr ??= K.freshCrown());
  const dip = () => c.dip(), house = () => c.house(), share = () => c.share();
  const st = () => { const x = c.strife?.(); return x?.on() ? x : null; };   // THE REALM IN DANGER (realmStrife.js)
  const region = o.regionName;

  // ---- the provinces: their seats, and who borders whom
  const seats = new WeakMap(), borders = new WeakMap();
  /** @returns {string|null} */
  function seat(/** @type {number} */ r) {
    const all = inRegion(r);
    if (!all.length || /(village|sea coast)$/i.test(region(r))) return null;   // the maps' own filler is no kingdom
    if (!seats.has(all)) { const p = K.seatOf(all, region(r)); seats.set(all, p ? L.keyOf(p) : null); }
    return seats.get(all);
  }
  let grid = /** @type {Map<string, L.Place[]>|null} */ (null), gridOf = /** @type {any} */ (null);
  /** The provinces beside one: by each, its settlements nearest the border and ours that face them. */
  function border(/** @type {number} */ r) {
    const all = inRegion(r);
    if (!borders.has(all)) {
      const src = o.places();
      if (gridOf !== src) { gridOf = src; grid = new Map(); for (const p of src) if (!p.wild) { const g = `${Math.floor(p.px / NEAR)},${Math.floor(p.py / NEAR)}`, x = grid.get(g); if (x) x.push(p); else grid.set(g, [p]); } }
      const out = /** @type {Map<number, any[]>} */ (new Map());
      for (const p of all) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (const q of grid?.get(`${Math.floor(p.px / NEAR) + dx},${Math.floor(p.py / NEAR) + dy}`) ?? []) {
        const d = L.apart(p, q);
        if (q.region === r || d > NEAR) continue;
        const x = out.get(q.region) ?? [];
        x.push([p, q, d]); out.set(q.region, x);
      }
      // an island crown, or one with only filler about it, faces the nearest crown across the water
      const at = seat(r), home = at ? place(at) : null;
      if (home && ![...out.keys()].some(seat)) {
        let best = Infinity, to = -1;
        for (const q of src) if (q.region !== r && !q.wild) { const d = L.apart(home, q); if (d < best && seat(q.region)) { best = d; to = q.region; } }
        if (to >= 0) out.set(to, all.flatMap((/** @type {any} */ p) => p.wild ? [] : inRegion(to).filter((/** @type {any} */ q) => !q.wild).map((/** @type {any} */ q) => [p, q, L.apart(p, q)])));
      }
      for (const [q, x] of out) out.set(q, x.sort((a, b) => a[2] - b[2] || a[1].px - b[1].px || a[1].py - b[1].py).slice(0, 24));
      borders.set(all, out);
    }
    return /** @type {Map<number, any[]>} */ (borders.get(all));
  }
  const beside = (/** @type {number} */ r) => [...border(r).keys()].sort((a, b) => a - b);
  /** The town of `r` that stands nearest the crown `q`: where a king shows his soldiers. */
  const facing = (/** @type {number} */ r, /** @type {number} */ q) => { const k = seat(r), x = border(r).get(q)?.find(([p]) => !p.wild && L.keyOf(p) !== k && !mine(L.keyOf(p))); return x ? L.keyOf(x[0]) : null; };
  const amKing = (/** @type {number} */ r) => { const k = seat(r); return (!!k && mine(k)) || !!o.rulesRegion(r); };
  /** The king, as a person: the seat's conqueror, else the one born to it. */
  const kingP = (/** @type {number} */ r) => { const k = seat(r), l = k ? rec(k)?.l : null; return l?.p ?? c.realm?.()?.source(place(k ?? '') ?? { px: -1, py: -1 })?.p ?? mix(L.seedOf(/** @type {any} */ (place(k ?? '') ?? { px: r, py: r })), 0x619); };
  function king(/** @type {number} */ r) {
    if (amKing(r)) return t('dff.town.kgYou', 'you, {name}', { name: o.name() });
    const k = seat(r), l = k ? rec(k)?.l : null;
    if (l?.me) return String(l.name ?? '?');
    const born = l ? null : o.ruler?.(r), p = kingP(r);
    return born || t(p & 1 ? 'dff.town.kgQueen' : 'dff.town.kgKing', p & 1 ? 'Queen {name}' : 'King {name}', { name: l?.n ?? o.person(p, r) });
  }
  const kingLikes = (/** @type {number} */ r) => { const k = seat(r), p = kingP(r); return L.clamp(Math.round((k ? rep(k) * 0.4 : 0) + C.natures(S().court.tr, C.traitsOf(p)) + (S().court.op[p]?.n ?? 0)), -100, 100); };
  const landsIn = (/** @type {number} */ r) => myTowns().filter((/** @type {string} */ k) => place(k)?.region === r);

  // ---- trust and favours, by person
  const trust = (/** @type {number|null} */ p) => (p == null ? 50 : L.clamp(Math.round(K.trustBorn(p) + (X().tf[p]?.t ?? 0)), 0, 100));
  const favors = (/** @type {number|null} */ p) => (p == null ? 0 : Math.floor(X().tf[p]?.f ?? 0));
  function earn(/** @type {number|null} */ p, /** @type {number} */ f, /** @type {number} */ tr = 0) {
    if (p == null) return;
    const x = (X().tf[p] ??= { t: 0, f: 0 });
    x.f = L.clamp(x.f + f, 0, 100); x.t = L.clamp(x.t + tr, -100, 100);
    if (!x.f && Math.abs(x.t) < 0.5) delete X().tf[p];
  }
  const lordP = (/** @type {string} */ k) => house().person(k);
  const trustWord = (/** @type {number} */ n) => (n >= 70 ? t('dff.town.tw4', 'would follow your word') : n >= 45 ? t('dff.town.tw3', 'trusts you') : n >= 25 ? t('dff.town.tw2', 'is wary') : t('dff.town.tw1', 'does not trust you'));

  // ---- realms: who answers for a settlement
  function root(/** @type {string} */ k) { let top = k; for (let i = 0; i < 3; i++) { const l = house().liege(top); if (!l || mine(l) || lord(l).me === me() || S().ties[l]?.v) break; top = l; } return top; }
  const atWar = (/** @type {string} */ k) => !mine(k) && (!!st()?.war.rebel(k) || !!st()?.peace.sworn(k)?.war || !!X().dw[k] || Object.values(X().dw).some((x) => x.g === k));
  const enemyLand = (/** @type {number} */ r) => X().kw.some((w) => w.side && (w.side === 'a' ? w.b : w.a) === r);
  const truced = (/** @type {string} */ k) => { const n = Math.max(X().truce[k] ?? 0, X().truce[root(k)] ?? 0); return n > today() ? n : 0; };

  // ---- the right to march
  const CAUSE = () => ({ reconquest: t('dff.town.cbRe', 'it was yours, and was taken from you'), claim: t('dff.town.cbClaim', 'you hold a claim to it'), defence: t('dff.town.cbDef', 'they marched on you first'), king: t('dff.town.cbKing', 'your king is at war with its king'), free: t('dff.town.cbFree', 'it groans under another town\'s lord'), none: t('dff.town.cbNone', 'none. The whole province will call it robbery') });
  /** @returns {K.Cause} */
  function cause(/** @type {string} */ k) {
    const x = X(), d = today(), r = rec(k), late = (/** @type {number|undefined} */ n) => n != null && d - n < K.GRUDGE_DAYS;
    if (x.lost[k] != null) return 'reconquest';
    if (r?.l?.ch) return 'free';   // THE ANNALS: outlaws hold it
    if (c.annals()?.throne(place(k)?.region ?? -1) && seat(place(k)?.region ?? -1) === k) return 'claim';   // a crown nobody wears
    if (S().court.claim[k]) return 'claim';
    if (late(x.gr[k]) || late(x.gr[root(k)])) return 'defence';
    if (enemyLand(place(k)?.region ?? -1)) return 'king';
    if (st()?.peace.sworn(k)?.war) return 'defence';   // THE REALM IN DANGER: sworn against you, and marching
    if (r?.own && r.own !== 'sword' && place(r.own) && !r.l?.me && !mine(r.own)) return 'free';
    return 'none';
  }
  const just = (/** @type {string} */ k) => isWild(k) || cause(k) !== 'none';
  /** The lines a war begins with: its reason, and a truce it would break. */
  function warLines(/** @type {string} */ k) {
    if (isWild(k)) return [];
    const till = truced(k);
    return [...(st()?.warnings(k) ?? []), t('dff.town.cbIs', 'Your casus belli: {why}.', { why: /** @type {any} */ (CAUSE())[cause(k)] }), ...(till ? [t('dff.town.truceWarn', 'You have a truce with them for {d} more days. To break it is to be trusted by nobody.', { d: till - today() })] : [])];
  }
  /** The player strikes a settlement: a truce broken, a war begun or carried on. */
  function declare(/** @type {string} */ k) {
    if (isWild(k) || mine(k) || rec(k)?.l?.ch) return;
    const x = X(), top = root(k), why = cause(k), d = today();
    st()?.peace.oathBroken(k);
    if (truced(k)) {
      st()?.rule.did('broke');
      delete x.truce[k]; delete x.truce[top]; c.courts?.()?.did('broke', place(k).region);
      for (const y of new Set([k, top, ...Object.keys(S().ties)])) if (place(y)) earn(lordP(y), 0, y === k || y === top ? -40 : -15);
      x.ae[place(k).region] = Math.min(K.AE_MOST, (x.ae[place(k).region] ?? 0) + 12); addRep(k, -15);
      news(t('dff.town.truceBroke', 'You have broken your truce with {town}. Every lord hears that your word is worth nothing.', { town: nameOf(top) }), true);
    }
    st()?.peace.touched(k);
    if (st()?.war.rebel(k)) return;   // one war, with all of them
    if (x.dw[top]) { x.dw[top].g = k; return; }
    x.dw[top] = { d, g: k, cb: why, n: 0, l: d };
    news(top === k ? t('dff.town.warOn', 'You are at war with {town}.', { town: nameOf(k) }) : t('dff.town.warOnTop', 'You are at war with {town}, and with {top}, which it serves.', { town: nameOf(k), top: nameOf(top) }), true);
  }
  /** A blow struck in one of the player's wars. */
  function blow(/** @type {string} */ k, /** @type {number} */ n) {
    const x = X(), w = x.dw[root(k)] ?? x.dw[k], z = st();
    if (z) { if (n >= 10) z.lords.glory(); z.peace.blow(k, n); if (z.war.rebel(k)) { z.war.blow(n); return; } }
    if (w) { w.n = L.clamp(w.n + n, -100, 100); w.l = today(); }
  }
  /** Land taken by the player's hand: the war's count, and the fear of it. `why` as it was before the town fell. */
  function took(/** @type {string} */ k, /** @type {K.Cause} */ why) {
    const x = X(), p = /** @type {L.Place} */ (place(k)), had = x.ae[p.region] ?? 0;
    delete x.lost[k]; delete x.vd[k]; c.courts?.()?.did('took', p.region);
    blow(k, K.SCORE.town + C.landWorth(p) * K.SCORE.land);
    const fear_ = K.fearOf(p, why) * (st() ? fearFactor(st().rule.lg()) : 1);   // the right to rule: a usurper frightens more
    st()?.rule.took(k, why);
    x.ae[p.region] = Math.min(K.AE_MOST, had + fear_);
    if (had < K.AE_FEARED && x.ae[p.region] >= K.AE_FEARED) news(t('dff.town.aeFeared', 'You have taken much, and fast. The lords of {region} are afraid, and talk of marching together.', { region: region(p.region) }), true);
  }
  function lost(/** @type {string} */ k) { X().lost[k] = today(); blow(k, K.SCORE.lostTown); }
  const feared = (/** @type {number} */ r) => (X().ae[r] ?? 0) >= K.AE_FEARED;
  const fear = (/** @type {number} */ r) => Math.round(X().ae[r] ?? 0);
  /** Somebody marches: whom the player may strike back at. */
  function struck(/** @type {any} */ w) { c.courts?.()?.struck(w); st()?.peace.struck(w); const kw = w.kw && X().kw.find((x) => x.id === w.kw); if (kw?.side) mark(kw, w); if (mine(w.b) && !w.kw && place(w.a) && !isWild(w.a)) { X().gr[w.a] = today(); X().gr[root(w.a)] = today(); } }

  // ---- the table
  function makePeace(/** @type {string} */ top) {
    const x = X(), w = x.dw[top], d = today();
    if (!w) return;
    delete x.dw[top];
    for (const k of new Set([top, w.g])) { x.truce[k] = d + K.TRUCE_DAYS; delete x.gr[k]; if (S().ties[k]) delete S().ties[k].e; if (!mine(k) && rep(k) < -10) setRep(k, Math.min(-10, rep(k) + 40)); }
    for (const y of [...S().wars]) if (mine(y.b) && root(y.a) === top) c.callOff(y.a);
    news(t('dff.town.peaceTruce', 'Peace with {town}. Neither side may march on the other for {d} days.', { town: nameOf(top), d: K.TRUCE_DAYS }), true);
  }
  function peacePage(/** @type {string} */ k) {
    if (st()) { st().peace.table(k); return; }   // THE REALM IN DANGER: a peace of several things
    const x = X(), top = x.dw[root(k)] ? root(k) : k, w = x.dw[top];
    if (!w) return;
    const score = Math.round(w.n), g = w.g, p = /** @type {L.Place} */ (place(top)), fee = L.kindOf(p).fee, rows = /** @type {[string, () => void][]} */ ([]);
    const ask = (/** @type {number} */ need, /** @type {string} */ label, /** @type {() => void} */ go) => rows.push([`${label} (${t('dff.town.ptNeed', 'needs war score {n}', { n: need })})`, () => {
      if (Math.round(w.n) < need) { o.say(t('dff.town.ptNo', 'They laugh at you. Your war score is {n}, and this asks {m}.', { n: Math.round(w.n), m: need })); return; }
      if (S().wars.some((/** @type {any} */ y) => y.by === me() && (y.b === g || y.b === top))) { o.say(t('dff.town.peaceMarch', 'Your soldiers are already on the march there.')); return; }
      go(); makePeace(top);
    }]);
    ask(K.PEACE.white, t('dff.town.ptWhite', 'Stop as things stand'), () => {});
    if ((x.ae[p.region] ?? 0) >= 1) ask(K.PEACE.keep, t('dff.town.ptKeep', 'They swear your conquests are just: half the fear of you is gone'), () => { x.ae[p.region] = (x.ae[p.region] ?? 0) / 2; });
    const gold = K.peaceGold(fee, score);
    ask(K.PEACE.gold, t('dff.town.ptGold', 'They pay you {g} gold', { g: gold }), () => { o.give(gold); });
    if (!mine(g) && !lord(g).me && !S().ties[g]?.v) {
      ask(K.PEACE.serve + C.landWorth(place(g)) * 4, t('dff.town.ptServe', '{town} serves you from now on', { town: nameOf(g) }), () => { house().bind(g); x.ae[p.region] = Math.min(K.AE_MOST, (x.ae[p.region] ?? 0) + K.fearOf(place(g), /** @type {K.Cause} */ (w.cb)) / 2); });
      ask(Math.min(95, K.PEACE.cede + C.landWorth(place(g)) * 5), t('dff.town.ptCede', '{town} is yours', { town: nameOf(g) }), () => { c.cede(g); });
    }
    if (score < 0) { const pay = K.buyOff(fee, score); rows.push([t('dff.town.ptBuy', 'Pay them {g} gold to stop', { g: pay }), () => { if (!o.pay(pay)) { poor(); return; } makePeace(top); }]); }
    list([t('dff.town.ptHead', 'The war with {town}. War score {n} of 100, after {d} days.', { town: nameOf(top), n: score, d: Math.max(0, today() - w.d) }), t('dff.town.ptHow', 'Battles won, towns taken and stores burned raise it. A truce of {d} days follows every peace.', { d: K.TRUCE_DAYS })], rows);
  }

  // ---- the kings' wars
  const bare = (/** @type {any} */ w) => { const x = { ...w }; delete x.side; delete x.ct; delete x.no; delete x.lv; return x; };
  const tellKing = (/** @type {any} */ w) => { w.v = (w.v ?? 0) + 1; share()?.king(bare(w)); };
  const foeOf = (/** @type {any} */ w) => (w.side === 'a' ? w.b : w.a), ourOf = (/** @type {any} */ w) => (w.side === 'a' ? w.a : w.b);
  const KCAUSE = () => ({ claim: t('dff.town.kcClaim', 'an old claim to the crown'), border: t('dff.town.kcBorder', 'villages on the border'), insult: t('dff.town.kcInsult', 'an insult at court'), reconquest: t('dff.town.kcRe', 'land lost by a grandfather'), betrayal: t('dff.town.kcBetray', 'a broken oath') });
  const warName = (/** @type {any} */ w) => t('dff.town.kwName', '{a} against {b}', { a: region(w.a), b: region(w.b) });
  const busyKing = (/** @type {number} */ r) => X().kw.some((w) => w.a === r || w.b === r);
  /** Which side of a war the player would be called to, or null. */
  function called(/** @type {any} */ w) {
    const here = o.region(), of = [w.a, w.b].filter((r) => (r === here || landsIn(r).length) && (amKing(r) || kingLikes(r) > -40));
    if (!of.length) return null;
    const r = of.find((x) => amKing(x)) ?? of.find((x) => landsIn(x).length) ?? of[0];
    return r === w.a ? 'a' : 'b';
  }
  function begin(/** @type {any} */ w, tellIt = true) {
    const x = X();
    if (x.kw.some((y) => y.id === w.id) || busyKing(w.a) || busyKing(w.b)) return false;
    x.kw.push(w);
    if (tellIt) tellKing(w);
    const side = called(w);
    if (side && amKing(side === 'a' ? w.a : w.b)) w.side = side;
    c.annals()?.write('kwar', { a: region(w.a), b: region(w.b) }, { r: w.a, d: w.d });
    news(t('dff.town.kwBegun', '{king} of {a} goes to war with {foe} of {b} over {why}.', { king: king(w.a), a: region(w.a), foe: king(w.b), b: region(w.b), why: /** @type {any} */ (KCAUSE())[w.cb] }), !!side);
    return true;
  }
  /** The player rides with a king. `send` a part of each of their garrisons in his land goes with his next march. */
  function join(/** @type {any} */ w, /** @type {'a'|'b'} */ side, send = false) {
    if (!X().kw.includes(w) || w.side) return;
    w.side = side; delete w.no;
    if (send) w.lv = 1;
    earn(kingP(ourOf(w)), 5, 5); c.courts?.()?.did('against', foeOf(w));
    for (const y of S().wars) if (y.kw === w.id) mark(w, y);
    levy(w);
    news(t('dff.town.kwJoined', 'You answer the banner of {king}. The marches are written under Army and news: be there, and lead.', { king: king(ourOf(w)) }), true);
  }
  function refuse(/** @type {any} */ w, /** @type {'a'|'b'} */ side) {
    const r = side === 'a' ? w.a : w.b;
    w.no = 1;
    if (!landsIn(r).length) return;
    earn(kingP(r), 0, -15); house().opinionAdd(kingP(r), -10); c.courts?.()?.did('stayed', r);
    o.say(t('dff.town.kwRefused', 'You hold land of {king}, and stay at home. It will be remembered.', { king: king(r) }));
  }
  /** A king's march is the player's to lead, where they ride with him. */
  function mark(/** @type {any} */ w, /** @type {any} */ y) {
    if (!w.side) return;
    const ours = (place(y.a)?.region === ourOf(w)) ? 'hm' : 'gm';
    if (y[ours] == null) { y[ours] = me(); c.tellWar(y); }
  }
  /** The soldiers promised: with the first march there is. */
  function levy(/** @type {any} */ w) {
    if (!w.lv || !w.side) return;
    const y = S().wars.find((/** @type {any} */ z) => z.kw === w.id && z.day > today());
    if (!y) return;
    const parts = landsIn(ourOf(w)).filter((/** @type {string} */ k) => k !== y.b).slice(0, 4).map((/** @type {string} */ k) => ({ k, n: Math.floor(men(k) * 0.4) })).filter((/** @type {any} */ p) => p.n > 0), f = place(y.a)?.region === ourOf(w) ? 'h' : 'g';
    delete w.lv;
    if (!parts.length) return;
    dip().take(parts); y[f] = [...(y[f] ?? []), ...parts]; c.tellWar(y);
    earn(kingP(ourOf(w)), 10, 5);
    news(t('dff.town.kwSent', '{n} of your soldiers march under the banner of {king}.', { n: L.total(parts), king: king(ourOf(w)) }), true);
  }
  /** A king's soldiers set out for a town over the border. */
  function march(/** @type {any} */ w, /** @type {number} */ d) {
    const by = Math.floor((d - w.d) / K.KING_BATTLE_EVERY) % 2 ? w.b : w.a, on = by === w.a ? w.b : w.a, dice = mix(mix(w.d, w.a * 70 + w.b), d), home = seat(by), pairs = (border(by).get(on) ?? (border(on).get(by) ?? []).map(([p, q, d]) => [q, p, d]));
    w.nx = d + K.KING_BATTLE_EVERY;
    for (let i = 0; i < pairs.length; i++) {
      const [p, q] = pairs[(dice + i) % pairs.length], a = L.keyOf(p), b = L.keyOf(q), from = home && !amKing(by) && !lord(home).me ? home : a;
      if (lord(from).me || rec(b)?.own === home || S().wars.some((/** @type {any} */ y) => y.b === b || y.b === from) || (mine(b) && w.side === (by === w.a ? 'a' : 'b'))) continue;
      const cap = Math.floor(men(from) * 0.6), n = Math.min(cap, Math.ceil(men(b) * (0.95 + (dice % 60) / 100)));
      if (n < 3) continue;
      const y = { a: from, b, day: d + K.KING_MARCH_DAYS, n, kw: w.id };
      if (!c.addWar(y)) continue;
      c.spend(from, n); tell(from); mark(w, y); levy(w);
      c.courts?.()?.aid(y, by, 'h', on); c.courts?.()?.aid(y, on, 'g', by);   // THE KINGS' COURTS: who is sworn to either comes too
      if (w.side) news(t(place(from).region === ourOf(w) ? 'dff.town.kwMarch' : 'dff.town.kwComes', place(from).region === ourOf(w) ? '{king} marches on {town} and looks for you there {when}.' : 'The enemy of {king} marches on {town}. Hold it {when}.', { king: king(ourOf(w)), town: q.name, when: days_(K.KING_MARCH_DAYS) }), true);
      break;
    }
    tellKing(w);
  }
  /** A king's battle is over. `win` the marchers'; `led` the player stood in it. */
  function fought(/** @type {any} */ y, /** @type {boolean} */ win, led = false) {
    const w = X().kw.find((x) => x.id === y.kw), p = place(y.b), a = place(y.a);
    if (!w || !p || !a) return;
    w.n = L.clamp(w.n + (win ? 1 : -1) * (a.region === w.a ? 1 : -1) * K.kingBattle(p, win), -100, 100);
    if (led) deed(y, win);
    tellKing(w);
  }
  /** Which side of a king's march the player rides on: 'h' with it, 'g' against it, or null. */
  const rides = (/** @type {any} */ y) => { const w = y.kw && X().kw.find((x) => x.id === y.kw); return w?.side ? (place(y.a)?.region === ourOf(w) ? 'h' : 'g') : null; };
  /** The player stood in a king's battle, and won it for him. */
  function deed(/** @type {any} */ y, /** @type {boolean} */ win) {
    const w = X().kw.find((x) => x.id === y.kw), p = place(y.b);
    if (!w?.side || !p || win !== (place(y.a)?.region === ourOf(w))) return;
    c.courts?.()?.did('aided', ourOf(w));
    w.ct = (w.ct ?? 0) + 1; earn(kingP(ourOf(w)), 12, 6); addRep(seat(ourOf(w)) ?? y.b, 5);
    news(t('dff.town.kwDeed', '{king} hears who won the day at {town}. The crown owes you for it.', { king: king(ourOf(w)), town: p.name }), true);
  }
  function end(/** @type {any} */ w, tellIt = true) {
    const x = X(), won = w.n >= 10 ? 'a' : w.n <= -10 ? 'b' : null;
    x.kw = x.kw.filter((y) => y !== w);
    x.kt[`${Math.min(w.a, w.b)}-${Math.max(w.a, w.b)}`] = today() + K.KING_REST;
    if (tellIt) share()?.king({ ...bare(w), over: 1 });
    c.realm?.()?.warOver(w.a, w.b, won);
    c.annals()?.write('kpeace', { a: region(w.a), b: region(w.b), won: won ? t('dff.an.wonIt', '{a} won it.', { a: region(won === 'a' ? w.a : w.b) }) : t('dff.an.wonNone', 'Nobody won it.') }, { r: w.a, c: `${w.d}.kwar.${w.a}` });
    news(won ? t('dff.town.kwWon', 'The war of {war} is over. {king} of {region} has won it.', { war: warName(w), king: king(won === 'a' ? w.a : w.b), region: region(won === 'a' ? w.a : w.b) }) : t('dff.town.kwDrawn', 'The war of {war} is over, and neither king has won.', { war: warName(w) }), !!w.side || !!called(w));
    if (!w.side || amKing(ourOf(w))) return;
    const r = ourOf(w), mineWon = won === w.side, p = kingP(r), g = w.ct || mineWon ? K.kingPay(o.level(), w.ct ?? 0, mineWon) : 0;
    earn(p, mineWon ? 25 : 8, w.ct ? 15 : -5);
    if (g) { o.give(g); news(t('dff.town.kwPaid', '{king} sends you {g} gold for your part in the war.', { king: king(r), g }), true); }
    const land = mineWon && (w.ct ?? 0) >= 2 ? inRegion(foeOf(w)).map(L.keyOf).find((/** @type {string} */ k) => rec(k)?.own === seat(r) && !lord(k).me) : null;
    if (land) gift.push(land);
  }
  const gift = /** @type {string[]} */ ([]);
  /** Asked in the street, once: a king's call, or the land he gives. */
  function ask() {
    const land = gift.shift();
    if (land && place(land) && !lord(land).me) {
      o.choose([t('dff.town.kwLand', 'For your deeds in the war, {town} is offered to you, to hold as its lord.', { town: nameOf(land) })], [
        { code: 'Digit1', label: `1 - ${t('dff.town.kwTake', 'Take it')}`, action: () => c.cede(land, true) },
        { code: 'Digit0', label: `0 - ${t('dff.town.kwLeave', 'Ask for nothing')}`, action: () => { addRep(land, 10); } }]);
      return;
    }
    for (const w of X().kw) {
      if (w.side || w.no) continue;
      const side = /** @type {'a'|'b'|null} */ (called(w));
      if (!side) continue;
      const r = side === 'a' ? w.a : w.b, foe = side === 'a' ? w.b : w.a, land_ = landsIn(r), n = land_.reduce((/** @type {number} */ s, /** @type {string} */ k) => s + Math.floor(men(k) * 0.4), 0);
      w.no = 1;   // asked: the Crown page still has it
      o.choose([t('dff.town.kwCall', '{king} of {region} calls the banners! The crown is at war with {foe} of {other} over {why}.', { king: king(r), region: region(r), foe: king(foe), other: region(foe), why: /** @type {any} */ (KCAUSE())[w.cb] }), t('dff.town.kwAsk', 'Will you fight for the crown?')], [
        { code: 'Digit1', label: `1 - ${t('dff.town.kwRide', 'Ride to war')}`, action: () => join(w, side) },
        ...(n > 0 ? [{ code: 'Digit2', label: `2 - ${t('dff.town.kwRideMen', 'Ride to war, and send {n} soldiers', { n })}`, action: () => join(w, side, true) }] : []),
        { code: 'Digit0', label: `0 - ${t('dff.town.kwNo', 'Not this time')}`, action: () => refuse(w, side) }]);
      return;
    }
  }
  /** A king's war heard from a friend. */
  function heard(/** @type {any} */ m) {
    if (m?.su) { c.strife?.()?.war.heard(m.su); return; }
    if (m?.court) { c.courts?.()?.heard(m.court); return; }
    const w = K.cleanKingWar(m), x = X();
    if (!w) return;
    const have = x.kw.find((y) => y.id === w.id);
    if (m.over) { if (have) { have.n = w.n; end(have, false); } return; }
    if (!have) { const low = x.kw.find((y) => [y.a, y.b].some((r) => r === w.a || r === w.b)); if (low) { if (low.id <= w.id) return; x.kw = x.kw.filter((y) => y !== low); } begin(w, false); return; }
    if ((w.v ?? 0) >= (have.v ?? 0)) { have.n = w.n; have.nx = w.nx; have.v = w.v; }
  }

  // ---- the days
  function day(/** @type {number} */ d, /** @type {number[]} */ regions) {
    const x = X();
    for (const r of Object.keys(x.ae)) { x.ae[r] -= K.AE_FADE; if (x.ae[r] <= 0) delete x.ae[r]; }
    for (const [k, n] of Object.entries(x.truce)) if (n <= d) { delete x.truce[k]; if (place(k) && !mine(k)) st()?.rule.did('kept'); if (place(k)) news(t('dff.town.truceEnds', 'Your truce with {town} is over.', { town: nameOf(k) }), false, d); }
    for (const [k, n] of Object.entries(x.gr)) if (d - n >= K.GRUDGE_DAYS) delete x.gr[k];
    for (const [k, w] of Object.entries(x.dw)) {
      if (!place(k) || d - w.l >= K.WAR_COLD) { if (place(k)) makePeace(k); else delete x.dw[k]; }
    }
    if (d % 10 === 0) for (const p of Object.keys(x.tf)) { const y = x.tf[p]; y.t += y.t > 0 ? -1 : y.t < 0 ? 1 : 0; if (!y.f && Math.abs(y.t) < 1) delete x.tf[p]; }
    for (const [k, y] of Object.entries(S().ties)) if (y.a && !lord(k).me && d % 5 === 0) earn(lordP(k), 0, 1);   // faith kept
    // subjects who would be free
    const seat_ = myTowns()[0];
    for (const k of house().vassals()) {
      x.vd[k] ??= d;
      if (!seat_ || st() || chafes(k) < K.RISES_AT || mix(L.seedOf(place(k)), d ^ 0x5b) % 100 >= 4) continue;
      delete S().ties[k].v; delete S().ties[k].a; delete x.vd[k]; x.lost[k] = d;
      news(t('dff.town.subjectRose', '{town} throws off your rule. You may march on it with every right.', { town: nameOf(k) }), true, d);
    }
    for (const k of Object.keys(x.vd)) if (!S().ties[k]?.v) delete x.vd[k];
    // the kings
    const sh = share(), near = new Set(regions), from = new Set([...regions, ...regions.flatMap(beside)]);
    for (const r of from) {
      if (r < 0 || !seat(r) || busyKing(r) || (sh ? !sh.rolls(r) || lord(/** @type {string} */ (seat(r))).me : amKing(r))) continue;
      const w = K.kingWarOf(r, beside(r).filter((q) => seat(q)), d);
      if (!w || c.realm?.()?.on() || !(near.has(w.a) || near.has(w.b)) || busyKing(w.b) || c.courts?.()?.bound(w.a, w.b, d) || (x.kt[`${Math.min(w.a, w.b)}-${Math.max(w.a, w.b)}`] ?? 0) > d) continue;
      begin(w);
    }
    c.courts?.()?.day(d, regions);
    for (const w of [...x.kw]) {
      levy(w);
      if (sh && !sh.rolls(w.a)) { if (d - w.d > K.KING_WAR_DAYS + 20) end(w, false); continue; }
      const out = S().wars.some((/** @type {any} */ y) => y.kw === w.id);
      if (!out && (Math.abs(w.n) >= 100 || d - w.d >= K.KING_WAR_DAYS || (Math.abs(w.n) >= 60 && d - w.d > 30))) { end(w); continue; }
      if (d >= w.nx && d - w.d < K.KING_WAR_DAYS - 5) march(w, d);
    }
  }

  // ---- subjects
  const chafes = (/** @type {string} */ k) => K.wantsOut({ opinion: house().opinion(k), trust: trust(lordP(k)), theirs: men(k), mine: myTowns().reduce((/** @type {number} */ s, /** @type {string} */ x) => s + men(x), 0), fear: X().ae[place(k).region] ?? 0, kind: S().ties[k]?.v ?? 1 });
  const KIND = () => ({ vassal: t('dff.town.sjVassal', 'vassal'), march: t('dff.town.sjMarch', 'border march'), tributary: t('dff.town.sjTrib', 'tributary') });
  const KIND_IS = () => ({ vassal: t('dff.town.sjVassalIs', 'a quarter of its taxes, and its soldiers when you call'), march: t('dff.town.sjMarchIs', 'little gold, but half as many soldiers again'), tributary: t('dff.town.sjTribIs', 'four tenths of its taxes, and no soldiers') });
  const kindOf = (/** @type {string} */ k) => K.subjectOf(S().ties[k]?.v).id;
  function subjectPage(/** @type {string} */ k) {
    const now = S().ties[k]?.v ?? 1, p = /** @type {L.Place} */ (place(k)), since = today() - (X().vd[k] ?? today()), gold = K.joinGold(p), rows = /** @type {[string, () => void][]} */ ([]);
    for (const n of [1, 2, 3]) if (n !== now) { const id = K.subjectOf(n).id; rows.push([t('dff.town.sjMake', 'Make it a {kind}: {is}', { kind: /** @type {any} */ (KIND())[id], is: /** @type {any} */ (KIND_IS())[id] }), () => { if (!once(k, 'subject')) return; doing(k, 'subject'); S().ties[k].v = n; earn(lordP(k), 0, -4); o.say(t('dff.town.sjDone', '{town} is your {kind} now.', { town: p.name, kind: /** @type {any} */ (KIND())[id] })); }]); }
    rows.push([t('dff.town.sjGift', 'Send its lord {g} gold', { g: L.kindOf(p).gift }), () => { if (!once(k, 'favour')) return; if (!o.pay(L.kindOf(p).gift)) { poor(); return; } doing(k, 'favour'); house().opinionAdd(lordP(k), 8); earn(lordP(k), 5, 3); o.say(t('dff.town.sjGlad', 'It is well received.')); }]);
    rows.push([t('dff.town.sjJoin', 'Take it into your own lands ({g} gold)', { g: gold }), () => {
      if (since < K.JOIN_DAYS) { o.say(t('dff.town.sjSoon', 'It has served you {n} days. After {m} it may be asked.', { n: since, m: K.JOIN_DAYS })); return; }
      if (house().opinion(k) < 20) { o.say(t('dff.town.sjWont', 'Its lord does not like you enough (20). Yours is {n}.', { n: house().opinion(k) })); return; }
      if (!o.pay(gold)) { poor(); return; }
      X().ae[p.region] = Math.min(K.AE_MOST, (X().ae[p.region] ?? 0) + K.fearOf(p, 'reconquest')); delete X().vd[k];
      c.cede(k, true);
    }]);
    rows.push([t('dff.town.rwFree', 'Release them from your service'), () => { delete S().ties[k].v; delete X().vd[k]; house().opinionAdd(lordP(k), 20); earn(lordP(k), 0, 10); news(t('dff.town.vassalOut', '{town} serves you no more.', { town: p.name }), true); }]);
    list([t('dff.town.sjHead', '{town} is your {kind}: {is}.', { town: p.name, kind: /** @type {any} */ (KIND())[kindOf(k)], is: /** @type {any} */ (KIND_IS())[kindOf(k)] }), t('dff.town.sjOut', 'Wish to be free: {n} of 100. At {m} it may rise. Opinion {o}, trust {t}.', { n: chafes(k), m: K.RISES_AT, o: house().opinion(k), t: trust(lordP(k)) })], rows);
  }

  // ---- favours
  /** What a lord does for favours owed. `r` a king's province, where it is a king that is asked. */
  function favorPage(/** @type {string} */ k, /** @type {number|null} */ r = null) {
    const p = r != null ? kingP(r) : lordP(k), pl = /** @type {L.Place} */ (place(k)), to = myTowns()[0], fee = L.kindOf(pl).fee, rows = /** @type {[string, () => void][]} */ ([]);
    const use = (/** @type {number} */ n, /** @type {string} */ label, /** @type {() => void} */ go) => rows.push([`${label} (${t('dff.town.fvCost', '{n} favours', { n })})`, () => { if (favors(p) < n) { o.say(t('dff.town.fvShort', 'They owe you {n}, and this is worth {m}.', { n: favors(p), m: n })); return; } earn(p, -n); go(); }]);
    use(K.FAVOR.gold, t('dff.town.fvGold', 'Ask for {g} gold', { g: Math.round(fee * 0.3) }), () => { o.give(Math.round(fee * 0.3)); o.say(t('dff.town.fvGoldDone', '{g} gold, and their thanks.', { g: Math.round(fee * 0.3) })); });
    const n = Math.floor(men(k) * 0.25);
    if (to && n > 0) use(K.FAVOR.men, t('dff.town.fvMen', 'Ask for {n} soldiers for {town}', { n, town: nameOf(to) }), () => { c.spend(k, n); c.home(to, n); tell(k); tell(to); o.say(t('dff.town.hkSent', '{n} soldiers march to {town}.', { n, town: nameOf(to) })); });
    use(K.FAVOR.word, t('dff.town.fvWord', 'Ask them to speak well of you'), () => { for (const q of L.reachOf(pl, inRegion(pl.region)).slice(0, 5).map(L.keyOf)) if (!mine(q) && lordP(q) != null) { addRep(q, 5); house().opinionAdd(lordP(q), 6); } o.say(t('dff.town.fvWordDone', 'The neighbours hear good things of you.')); });
    if (r == null && S().ties[k]?.u != null) use(K.FAVOR.call, t('dff.town.fvCall', 'Ask that their soldiers march again now'), () => { delete S().ties[k].u; o.say(t('dff.town.fvCallDone', 'They will come when you ask.')); });
    if (r != null) { const x = inRegion(r).map(L.keyOf).filter((/** @type {string} */ q) => !mine(q) && !lord(q).me && !S().court.claim[q] && q !== k && myTowns().some((/** @type {string} */ m) => place(m).region === r && L.apart(place(m), place(q)) <= L.MARCH_REACH))[0];
      if (x) use(K.FAVOR.claim, t('dff.town.fvClaim', 'Ask for a rightful claim to {town}', { town: nameOf(x) }), () => { S().court.claim[x] = 1; news(t('dff.town.plotClaim', 'The papers say {town} is yours by right. You may take it with no crime in the eyes of the region.', { town: nameOf(x) }), true); }); }
    list([t('dff.town.fvHead', '{who} owes you {n} favours of 100, and {word}.', { who: r != null ? king(r) : c.lordName(lord(k), pl.region), n: favors(p), word: trustWord(trust(p)) }), t('dff.town.fvHow', 'Soldiers sent, battles won beside them and gifts are how favours are earned.')], rows);
  }
  function kindness(/** @type {string} */ k, /** @type {number|null} */ r = null) {
    const g = L.kindOf(place(k)).gift * (r != null ? 2 : 1), p = r != null ? kingP(r) : lordP(k);
    return /** @type {[string, () => void]} */ ([t('dff.town.fvGive', 'Do them a kindness ({g} gold)', { g }), () => {
      const day_ = r != null ? `king ${r}` : 'favour';
      if (!once(k, day_)) return;
      if (!o.pay(g)) { poor(); return; }
      doing(k, day_); earn(p, 8, 3); house().opinionAdd(p, 4);
      o.say(t('dff.town.fvGiven', 'They owe you {n} favours now, and trust you a little more.', { n: favors(p) }));
    }]);
  }
  /** What a lord's page has of this: rows, and the lines over them. */
  function rowsFor(/** @type {string} */ k) {
    const p = lordP(k), out = /** @type {[string, () => void][]} */ ([]);
    out.push(...(c.strife?.()?.rowsFor(k) ?? []));
    if (X().dw[root(k)] || X().dw[k] || st()?.war.rebel(k)) out.push([t('dff.town.rwTable', 'Go to the peace table'), () => peacePage(k)]);
    if (p == null) return out;
    if (S().ties[k]?.v) out.push([t('dff.town.rwSubject', 'What it owes you, and how it serves'), () => subjectPage(k)]);
    if (!atWar(k)) out.push(kindness(k));
    if (favors(p) >= 10) out.push([t('dff.town.rwFavor', 'Call in favours ({n})', { n: favors(p) }), () => favorPage(k)]);
    return out;
  }
  function linesFor(/** @type {string} */ k) {
    const p = lordP(k), till = truced(k), w = X().dw[root(k)] ?? X().dw[k];
    return [...(p == null ? [] : [t('dff.town.trustIs', 'Trust: {n} of 100. Favours owed to you: {f}.', { n: trust(p), f: favors(p) })]), ...(w ? [t('dff.town.scoreIs', 'War score: {n} of 100.', { n: Math.round(w.n) })] : []),
      ...(till ? [t('dff.town.truceIs', 'Truce: {d} days left.', { d: till - today() })] : []), ...(isWild(k) || mine(k) ? [] : [t('dff.town.cbIs', 'Your casus belli: {why}.', { why: /** @type {any} */ (CAUSE())[cause(k)] })])];
  }

  // ---- the player's own crown
  function banners(/** @type {number} */ r) {
    const wars = S().wars.filter((/** @type {any} */ w) => w.day > today() && (w.by === me() || w.hm === me() || w.gm === me() || mine(w.b)));
    if (X().bn != null && today() - X().bn < 30) { o.say(t('dff.town.bnRest', 'You called them lately. They come again in {d} days.', { d: 30 - (today() - X().bn) })); return; }
    if (!wars.length) { o.say(t('dff.town.bnNoWar', 'There is no march of yours, or on you, for them to join.')); return; }
    list([t('dff.town.bnAsk', 'Where do your lords march?')], wars.slice(0, 6).map((/** @type {any} */ w) => [nameOf(w.b), () => {
      const side = w.by === me() || w.hm === me() ? 'h' : 'g', parts = inRegion(r).map(L.keyOf).filter((/** @type {string} */ k) => !mine(k) && lordP(k) != null && k !== w.a && k !== w.b && !S().wars.some((/** @type {any} */ y) => y.b === k) && trust(lordP(k)) >= 25 && house().opinion(k) > -20)
        .sort((/** @type {string} */ a, /** @type {string} */ b) => men(b) - men(a)).slice(0, 8).map((/** @type {string} */ k) => ({ k, n: Math.floor(men(k) * 0.3) })).filter((/** @type {any} */ x) => x.n > 0);
      if (!parts.length || !S().wars.includes(w)) { o.say(t('dff.town.bnNobody', 'Nobody trusts you enough to come.')); return; }
      X().bn = today(); dip().take(parts); w[side] = [...(w[side] ?? []), ...parts]; c.tellWar(w);
      news(t('dff.town.bnDone', '{n} lords of {region} answer your banner, with {m} soldiers.', { n: parts.length, region: region(r), m: L.total(parts) }), true);
    }]));
  }
  function kingsWar(/** @type {number} */ r) {
    const to = beside(r).filter((q) => seat(q) && !amKing(q) && !busyKing(q) && (X().kt[`${Math.min(r, q)}-${Math.max(r, q)}`] ?? 0) <= today());
    if (busyKing(r) || !to.length) { o.say(t('dff.town.kwCannot', 'You are at war already, or have only just made peace.')); return; }
    list([t('dff.town.kwWhom', 'Against which crown do you go to war? Your lords fight over the border until one side has won.')], to.slice(0, 8).map((q) => [`${region(q)} (${king(q)})`, () => { const d = today(), w = { id: `${r}-${q}@${d}`, a: r, b: q, d, n: 0, cb: 'claim', nx: d + 1, side: 'a' }; begin(w); }]));
  }

  // ---- the page
  function view() {
    const r = o.region(), x = X(), blocks = /** @type {any[]} */ ([]), k = seat(r), d = today();
    if (k) {
      const own = amKing(r), p = kingP(r);
      const items = /** @type {any[]} */ ([{ type: 'text', h: t('dff.town.hKing', 'The crown of {region}', { region: region(r) }), lines: [own ? t('dff.town.kgIsYou', 'You wear it.') : t('dff.town.kgIs', '{king}, who sits in {town} with {n} soldiers.', { king: king(r), town: nameOf(k), n: men(k) }),
        ...(own ? [] : [t('dff.town.kgLikes', 'Thinks of you: {n}. Owes you {f} favours.', { n: kingLikes(r), f: favors(p) }), landsIn(r).length ? t('dff.town.kgYours', 'You hold land here, so the crown\'s call is yours to answer.') : t('dff.town.kgFree', 'You hold no land here. The crown may still call you.')])] }]);
      if (!own) items.push({ type: 'stats', items: [{ label: t('dff.town.trustLine', 'Trust: {word}', { word: trustWord(trust(p)) }), value: trust(p), max: 100, ink: trust(p) >= 45 ? '#46b85c' : trust(p) >= 25 ? '#c9a24a' : '#e24040' }] });
      items.push({ type: 'acts', items: acts(own ? [[t('dff.town.bnCall', 'Call your banners'), () => banners(r)], [t('dff.town.kwStart', 'Go to war with another crown'), () => kingsWar(r)]] : [kindness(k, r), [t('dff.town.rwFavor', 'Call in favours ({n})', { n: favors(p) }), () => favorPage(k, r)]]) });
      blocks.push({ type: 'group', items });
    }
    const wars = x.kw.filter((w) => w.side || called(w) || w.a === r || w.b === r);
    blocks.push({ type: 'group', items: wars.length ? wars.flatMap((w) => {
      const y = S().wars.find((/** @type {any} */ z) => z.kw === w.id), side = /** @type {'a'|'b'|null} */ (called(w)), s = w.side === 'b' ? -w.n : w.n;
      return [{ type: 'stats', h: t('dff.town.hKwar', 'War of the crowns: {war}', { war: warName(w) }), items: [{ label: t('dff.town.warScore', 'War score of {region}', { region: region(w.side === 'b' ? w.b : w.a) }), value: Math.max(0, (s + 100) / 2), max: 100, text: `${s > 0 ? '+' : ''}${Math.round(s)}`, ink: s >= 0 ? '#46b85c' : '#e24040' }] },
        { type: 'text', lines: [t('dff.town.kwOver', 'Over {why}. Day {d} of {m}.', { why: /** @type {any} */ (KCAUSE())[w.cb], d: Math.max(1, d - w.d), m: K.KING_WAR_DAYS }), ...(w.side ? [t('dff.town.kwYours', 'You ride with {king}. Battles won there: {n}.', { king: king(ourOf(w)), n: w.ct ?? 0 })] : []), ...(y ? [t('dff.town.kwNow', '{n} soldiers of {a} reach {b} {when}.', { n: y.n + L.total(y.h), a: nameOf(y.a), b: nameOf(y.b), when: days_(y.day - d) })] : [t('dff.town.kwQuiet', 'No army is on the road now.')])] },
        ...(!w.side && side ? [{ type: 'acts', items: [{ label: t('dff.town.kwAnswer', 'Ride with {king}', { king: king(side === 'a' ? w.a : w.b) }), kind: 'main', act: () => join(w, side) }] }] : [])];
    }) : [{ type: 'text', h: t('dff.town.hKwars', 'Wars of the crowns'), lines: [t('dff.town.kwNone', 'The kings are at peace here. When one calls the banners, you are asked.')] }] });
    blocks.push(...(c.courts?.()?.view() ?? []));   // THE KINGS' COURTS
    const mineWars = Object.entries(x.dw);
    blocks.push({ type: 'group', items: [{ type: 'stats', h: t('dff.town.hMyWars', 'Your own wars'), items: mineWars.map(([top, w]) => ({ label: nameOf(top), value: (w.n + 100) / 2, max: 100, text: `${w.n > 0 ? '+' : ''}${Math.round(w.n)}`, ink: w.n >= 0 ? '#46b85c' : '#e24040' })) },
      mineWars.length ? { type: 'acts', items: mineWars.map(([top]) => ({ label: t('dff.town.tableWith', 'Peace table with {town}', { town: nameOf(top) }), act: () => peacePage(top) })) } : { type: 'text', lines: [t('dff.town.noMyWars', 'None. To attack a town is to go to war with it and with the lord it serves.')] }] });
    const ae = Object.entries(x.ae).filter(([, n]) => n >= 1), tr = Object.entries(x.truce).filter(([q, n]) => n > d && place(q));
    blocks.push({ type: 'group', items: [{ type: 'stats', h: t('dff.town.hAe', 'Aggressive expansion'), items: ae.map(([q, n]) => ({ label: region(Number(q)), value: Math.round(n), max: K.AE_MOST, ink: n >= K.AE_FEARED ? '#e24040' : '#c9a24a' })) }, { type: 'text', lines: [ae.length ? t('dff.town.aeHow', 'Lords like you less for it. From {n} they march on you together. It fades with time.', { n: K.AE_FEARED }) : t('dff.town.aeNone', 'Nobody fears you yet. Land taken without a good reason frightens the neighbours most.')] },
      { type: 'rows', h: t('dff.town.hTruce', 'Truces'), items: tr.length ? tr.map(([q, n]) => ({ stance: 'neutral', name: nameOf(q), meta: t('dff.town.truceLeft', '{d} days left', { d: n - d }) })) : [{ name: t('dff.town.noneWord', 'None') }] }] });
    // who serves whom, from the crown down
    const rows = /** @type {any[]} */ ([]), subs = house().vassals();
    if (k) {
      rows.push({ stance: amKing(r) ? 'mine' : 'neutral', name: king(r), meta: t('dff.town.hyKing', 'crown, {town}', { town: nameOf(k) }) });
      for (const q of inRegion(r).filter((/** @type {any} */ p) => p.type === 0).map(L.keyOf).slice(0, 6)) rows.push({ stance: dip().stance(q), name: `\u2514 ${nameOf(q)}`, meta: t('dff.town.hyCity', 'city, {n} towns and villages under it', { n: inRegion(r).filter((/** @type {any} */ p) => p.type > 0 && root(L.keyOf(p)) === q).length }) });
    }
    for (const m of myTowns().slice(0, 6)) { const l = house().liege(m); rows.push({ stance: 'mine', name: `\u2514 ${nameOf(m)}`, meta: l && !mine(l) ? t('dff.town.under', 'under {town}', { town: nameOf(l) }) : t('dff.town.sMine', 'yours') }); }
    for (const q of subs) rows.push({ stance: 'ally', name: `   \u2514 ${nameOf(q)}`, meta: t('dff.town.hySub', '{kind}, wishes to be free: {n}', { kind: /** @type {any} */ (KIND())[kindOf(q)], n: chafes(q) }), act: () => subjectPage(q) });
    blocks.push({ type: 'group', wide: true, items: [{ type: 'rows', h: t('dff.town.hHier', 'Who serves whom in {region}', { region: region(r) }), items: rows.length ? rows : [{ name: t('dff.town.noneWord', 'None') }] }, ...(subs.length ? [{ type: 'text', lines: [t('dff.town.hySubs', 'Press a settlement that serves you to change how it does.')] }] : [])] });
    return blocks;
  }
  const dot = () => X().kw.some((w) => !w.side && w.no !== undefined && called(w)) || Object.keys(X().dw).length > 0;
  return { facing, busy: () => Object.keys(X().dw).length > 0, tellAll: () => { for (const w of X().kw) share()?.king(bare(w)); c.courts?.()?.tellAll(); }, X, seat, king, kingP, kingLikes, amKing, beside, trust, favors, earn, trustWord, root, atWar, truced, cause, just, warLines, declare, blow, took, lost, feared, fear, struck, makePeace, peacePage, begin, join, march, fought, deed, rides, end, ask, heard, day, chafes, subjectPage, kindOf, favorPage, rowsFor, linesFor, banners, view, dot,
    called, waiting: () => gift.length > 0 || X().kw.some((w) => !w.side && !w.no && called(w)) };
}
