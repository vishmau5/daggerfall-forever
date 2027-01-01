// @ts-check
// THE KINGS' COURTS (Daggerfall Ultimate): KINGS WHO SCHEME, AND ANSWER. Every so often each king near the player does something of his own - swears a pact,
// weds his heir away, insults, spies, shows his soldiers at a border, turns on a friend, goes to war - and what the player does to one is answered days
// later: by a letter, a gift, an army, a truce, or a knife. courtsLaw.js holds the rules; townCrown.js the crowns and their wars. S().cr.ks is kept.
// Co-op: one game plays each king (townShare.js `rolls`) and tells the others; the answers are each player's own.
import { t } from '../textManager.js';
import { mix } from '../cityEvents/cityEventLaw.js';
import { MOBILE_TYPES } from '../../characters/mobile/mobileTypes.js';
import * as L from './townLaw.js';
import * as C from './courtLaw.js';
import * as K from './courtsLaw.js';

const FAR = 70, FOLLOW = 240;
/** @param {any} c what townPolitics.js lends, with `crown`, `dip`, `house`, `annals`, `share` as calls */
export function createCourts(c) {
  const { o, S, place, nameOf, today, mine, myTowns, men, news, list, lord, poor, once, doing, inRegion, tell, spend, addWar, tellWar, roll, me } = c;
  const crown = () => c.crown(), share = () => c.share(), house = () => c.house(), region = o.regionName;
  const X = () => { crown().X(); return (S().cr.ks ??= K.freshCourts()); };
  const on = () => o.courts?.() !== false;
  const seat = (/** @type {number} */ r) => crown().seat(r), kingP = (/** @type {number} */ r) => crown().kingP(r), king = (/** @type {number} */ r) => crown().king(r);
  /** A king of the game's own: neither the player nor another player. */
  const his = (/** @type {number} */ r) => { const k = r >= 0 ? seat(r) : null; return !!k && !crown().amKing(r) && !lord(k).me && !lord(k).ch; };
  const crowns = (/** @type {number} */ r) => crown().beside(r).filter((/** @type {number} */ q) => his(q));

  // ---- how two kings stand
  const tie = (/** @type {number} */ a, /** @type {number} */ b) => X().ties[K.pairOf(a, b)] ?? null;
  const likes = (/** @type {number} */ a, /** @type {number} */ b) => L.clamp((c.realm?.()?.think(kingP(a), kingP(b)) ?? C.lordsThink(kingP(a), kingP(b))) + (tie(a, b)?.n ?? 0), -100, 100);
  const pact = (/** @type {number} */ a, /** @type {number} */ b, d = today()) => (tie(a, b)?.p ?? 0) > d;
  const wed = (/** @type {number} */ a, /** @type {number} */ b, d = today()) => (tie(a, b)?.w ?? 0) > d;
  /** Two crowns that will not fight: sworn or married. */
  const bound = (/** @type {number} */ a, /** @type {number} */ b, d = today()) => (on() && (pact(a, b, d) || wed(a, b, d))) || !!c.realm?.()?.sworn(a).includes(b);
  const sworn = (/** @type {number} */ r, d = today()) => [...Object.entries(X().ties).filter(([, x]) => x.p > d).map(([k, x]) => ({ k: k.split('-').map(Number), x })).filter((y) => y.k.includes(r)).map((y) => ({ r: y.k[0] === r ? y.k[1] : y.k[0], vs: y.x.vs ?? null, till: y.x.p })), ...(c.realm?.()?.sworn(r) ?? []).map((/** @type {number} */ q) => ({ r: q, vs: null, till: d + 360 }))];   // and those bound by service (the realm simulation)
  const powers = { d: NaN, of: /** @type {Map<number, number>} */ (new Map()) };
  /** The soldiers a crown can call on; the player's, for YOU. */
  function power(/** @type {number} */ r) {
    if (powers.d !== today()) { powers.d = today(); powers.of.clear(); }
    if (!powers.of.has(r)) powers.of.set(r, r === K.YOU ? myTowns().reduce((/** @type {number} */ s, /** @type {string} */ k) => s + men(k), 0) : inRegion(r).filter((/** @type {any} */ p) => !p.wild).reduce((/** @type {number} */ s, /** @type {any} */ p) => { const k = L.keyOf(p); return s + (mine(k) ? 0 : men(k)); }, 0));
    return powers.of.get(r) ?? 0;
  }
  const landBeside = (/** @type {number} */ r) => { const near = new Set([r, ...crown().beside(r)]); return myTowns().filter((/** @type {string} */ k) => near.has(place(k)?.region)); };
  /** Whom a king is afraid of: a crown much stronger than his that he does not love, or the player grown great beside him. */
  function fears(/** @type {number} */ r) {
    const own = Math.max(1, power(r));
    if (landBeside(r).length && crown().kingLikes(r) < 30 && !(X().pp[r] > today()) && (power(K.YOU) > own * 0.4 || crown().fear(r) >= 25)) return K.YOU;
    const q = crowns(r).filter((x) => !bound(r, x) && likes(r, x) < 20 && power(x) > own * 1.3).sort((a, b) => power(b) - power(a))[0];
    return q ?? null;
  }

  // ---- what they do
  const whom = (/** @type {number|undefined} */ q) => (q === K.YOU ? t('dff.kc.you', 'you') : region(q ?? 0));
  function lineOf(/** @type {any} */ m) {
    const x = { king: king(m.r), a: region(m.r), foe: m.q >= 0 ? king(m.q) : '', b: whom(m.q), vs: whom(m.vs), town: m.b && place(m.b) ? nameOf(m.b) : '', n: m.n ?? 0 };
    if (m.t === 'pact') return m.vs != null ? t('dff.kc.lPactVs', '{king} of {a} and {foe} of {b} have sworn to stand together against {vs}.', x) : t('dff.kc.lPact', '{king} of {a} and {foe} of {b} have sworn to help each other in war.', x);
    if (m.t === 'wed') return t('dff.kc.lWed', 'The heirs of {a} and {b} are married. There will be no war between them for a long time.', x);
    if (m.t === 'betray') return t('dff.kc.lBetray', '{king} of {a} breaks a sworn word and turns on {foe} of {b}!', x);
    if (m.t === 'claim') return t('dff.kc.lClaim', '{king} of {a} says that the crown of {b} rightly belongs to {a}.', x);
    if (m.t === 'insult') return t('dff.kc.lInsult', '{king} of {a} has insulted {foe} of {b} before the whole court.', x);
    if (m.t === 'gift') return t('dff.kc.lGift', '{king} of {a} sends gifts to {foe} of {b}.', x);
    if (m.t === 'spy') return t('dff.kc.lSpy', 'Soldiers of {b} have been poisoned in their barracks. They blame {king} of {a}.', x);
    if (m.t === 'muster') return t('dff.kc.lMuster', '{king} of {a} marches {n} soldiers to {town}, for {foe} of {b} to see.', x);
    return t('dff.kc.lInvite', '{king} of {a} is thinking of you.', x);
  }
  /** A move carried out. `here` this game plays the king: what costs soldiers or begins a war is its to do, and to tell. */
  function make(/** @type {any} */ m, here = true) {
    const x = X(), d = m.d;
    if (m.t === 'invite') { if (here && m.q === K.YOU) queue({ r: m.r, t: 'invite', w: 0, at: d + 1, a: 'invite', ...(m.vs != null ? { vs: m.vs } : {}) }); return; }
    if (x.mv.some((y) => y.t === m.t && y.r === m.r && y.d === m.d)) return;
    const y = (x.ties[K.pairOf(m.r, m.q)] ??= { n: 0 });
    y.n = L.clamp(y.n + (K.STANDS[m.t] ?? 0), -100, 100);
    if (m.t === 'pact') { y.p = d + K.PACT_DAYS; if (m.vs != null) y.vs = m.vs; else delete y.vs; }
    if (m.t === 'wed') { y.w = d + K.WED_DAYS; const kt = S().cr.kt; kt[K.pairOf(m.r, m.q)] = Math.max(kt[K.pairOf(m.r, m.q)] ?? 0, y.w); }
    if (m.t === 'betray') { delete y.p; delete y.vs; }
    if (m.t === 'spy' && here) { const k = seat(m.q), n = Math.round(men(k) * 0.12); if (n > 0) { spend(k, n); tell(k); } }
    if (m.t === 'muster' && m.a && m.b) { x.ms.push({ r: m.r, a: m.a, b: m.b, day: d + K.MUSTER_DAYS, n: m.n }); if (x.ms.length > 6) x.ms.shift(); }
    x.mv.push(m); if (x.mv.length > K.MOVES_KEPT) x.mv.shift();
    if (here) share()?.king({ court: m });
    const big = m.t === 'pact' || m.t === 'wed' || m.t === 'betray', touch = [m.r, m.q].some((r) => r === o.region() || landIn(r)) || m.vs === K.YOU;
    if (!((m.t === 'claim' || m.t === 'betray') && !here)) news(lineOf(m), m.vs === K.YOU || (big && touch), d);
    if (big) c.annals()?.write({ pact: 'kpact', wed: 'kwed', betray: 'kbetray' }[/** @type {'pact'|'wed'|'betray'} */ (m.t)], { a: region(m.r), b: region(m.q), vs: m.vs != null ? (m.vs === K.YOU ? o.name() : region(m.vs)) : '' }, { r: m.r, d });
    if ((m.t === 'claim' || m.t === 'betray') && here && crown().begin({ id: `${m.r}-${m.q}@${d}`, a: m.r, b: m.q, d, n: 0, cb: m.t === 'betray' ? 'betrayal' : 'claim', nx: d + 2 })) c.realm?.()?.warBegan(m.r, m.q, 'claim');
  }
  const landIn = (/** @type {number} */ r) => myTowns().some((/** @type {string} */ k) => place(k)?.region === r);
  /** A king weighs his day. */
  function think(/** @type {number} */ r, /** @type {number} */ d) {
    const kw = S().cr.kw, busyOf = (/** @type {number} */ q) => kw.some((/** @type {any} */ w) => w.a === q || w.b === q);
    const near = crowns(r).map((q) => ({ r: q, likes: likes(r, q), power: power(q), pact: pact(r, q, d), wed: wed(r, q, d), busy: busyOf(q), shut: S().cr.kt[K.pairOf(r, q)] ?? 0 }));
    const m = /** @type {any} */ (K.moveOf({ r, d, goal: K.goalOf(kingP(r)), power: power(r), busy: busyOf(r), near, fear: fears(r), you: landBeside(r).length && !(X().pp[r] > d) ? crown().kingLikes(r) : null }));
    if (!m) return;
    if ((m.t === 'claim' || m.t === 'betray') && c.realm?.()?.mayMarch(r, m.q, m.t === 'betray') === false) m.t = 'insult';   // no right to it, or a truce: words only
    if (m.t === 'muster') {
      const home = seat(r), k = crown().facing(r, m.q), n = Math.floor(men(home) * 0.4);
      if (!k || k === home || n < 4 || X().ms.some((x) => x.r === r) || S().wars.some((/** @type {any} */ w) => w.a === home)) return;
      Object.assign(m, { a: home, b: k, n });
    }
    make({ ...m, r, d });
  }
  /** Allies march too: some of each sworn crown's soldiers with this side of a king's march. */
  function aid(/** @type {any} */ w, /** @type {number} */ r, /** @type {'h'|'g'} */ f, /** @type {number} */ foe) {
    if (!on()) return;
    const parts = sworn(r).filter((y) => y.r !== foe && his(y.r)).slice(0, 2).map((y) => ({ k: /** @type {string} */ (seat(y.r)), r: y.r })).filter((y) => y.k !== w.a && y.k !== w.b && !S().wars.some((/** @type {any} */ z) => z.b === y.k)).map((y) => ({ ...y, n: Math.floor(men(y.k) * 0.2) })).filter((y) => y.n >= 2);
    if (!parts.length) return;
    c.dip().take(parts); w[f] = [...(w[f] ?? []), ...parts.map(({ k, n }) => ({ k, n }))]; tellWar(w);
    news(t('dff.kc.aid', 'True to their pact, {n} soldiers of {who} go with those of {a}.', { n: L.total(parts), who: parts.map((y) => region(y.r)).join(', '), a: region(r) }), landIn(r) || landIn(foe));
  }
  /** Somebody marches on the player: the kings sworn to them send help. */
  function struck(/** @type {any} */ w) {
    if (!on() || !mine(w.b) || w.kd) return;
    const d = today();
    for (const [q, n] of Object.entries(X().pp)) {
      const r = Number(q), k = n > d && his(r) ? seat(r) : null;
      if (!k || k === w.a || place(w.a)?.region === r || S().wars.some((/** @type {any} */ z) => z.b === k)) continue;
      const m = Math.floor(men(k) * 0.25);
      if (m < 2) continue;
      w.kd = 1; c.dip().take([{ k, n: m }]); w.g = [...(w.g ?? []), { k, n: m }];
      news(t('dff.kc.helps', '{king} keeps the pact: {n} soldiers of {a} are on their way to {town}.', { king: king(r), n: m, a: region(r), town: nameOf(w.b) }), true);
    }
  }

  // ---- how they answer
  function queue(/** @type {any} */ y) { const q = X().q; if (q.some((z) => z.r === y.r && (z.a === 'invite') === (y.a === 'invite'))) { const z = q.find((u) => u.r === y.r && !u.a); if (z && Math.abs(y.w) > Math.abs(z.w)) { z.w = y.w; z.t = y.t; } return; } q.push(y); if (q.length > 8) q.shift(); }
  /** The player has done something a king takes to heart. */
  function did(/** @type {string} */ kind, /** @type {number} */ r) {
    if (!on() || !his(r)) return;
    const w = K.DEEDS[kind], d = today(), x = X();
    if (w == null) return;
    if (w > 0) { const y = (x.tm[r] ??= { n: 0, d }); if (y.d !== d || !y.n) y.n = Math.min(9, y.n + 1); y.d = d; if (x.pp[r] > d) { delete x.pp[r]; news(t('dff.kc.ppOver', '{king} tears up the pact with you.', { king: king(r) }), true); } }
    queue({ r, t: kind, w, at: K.answerDay(r, d) });
  }
  const WHY = () => ({ took: t('dff.kc.yTook', 'You have taken land under my crown.'), ambush: t('dff.kc.yAmbush', 'My soldiers did not come home. I know whose hand it was.'), broke: t('dff.kc.yBroke', 'You broke your sworn truce.'), against: t('dff.kc.yAgainst', 'You ride with my enemy.'),
    defied: t('dff.kc.yDefied', 'I wrote to you once, and you laughed.'), meddled: t('dff.kc.yMeddled', 'I know who has been whispering at my court.'), stayed: t('dff.kc.yStayed', 'I called my banners, and yours stayed at home.'), aided: t('dff.kc.yAided', 'I have heard who won the day for me.'), sworn: t('dff.kc.ySworn', 'You keep your word. That is rare.') });
  const mood = (/** @type {number} */ r) => crown().kingLikes(r), times = (/** @type {number} */ r) => X().tm[r]?.n ?? 0;
  /** The player's town nearest a king's seat, that he could march on. */
  const target = (/** @type {number} */ r) => { const h = place(seat(r)); if (!h) return null; return landBeside(r).filter((/** @type {string} */ k) => !S().wars.some((/** @type {any} */ w) => w.b === k)).sort((/** @type {string} */ a, /** @type {string} */ b) => L.apart(place(a), h) - L.apart(place(b), h))[0] ?? null; };
  function weigh(/** @type {any} */ y, /** @type {number} */ d) {
    const r = y.r, k = target(r);
    y.a = K.answerOf(kingP(r), { w: y.w, mood: mood(r), times: Math.max(0, times(r) - 1), strong: power(K.YOU) / Math.max(1, power(r)), reach: !!k && men(seat(r)) >= 6 && !crown().truced(seat(r)), dice: mix(d, r) });
    if (y.a !== 'army') return;
    X().q = X().q.filter((z) => z !== y);
    const from = /** @type {string} */ (seat(r)), n = Math.min(Math.floor(men(from) * 0.6), Math.max(4, Math.ceil(men(/** @type {string} */ (k)) * 1.1)));
    if (!addWar({ a: from, b: k, day: d + L.MARCH_DAYS + 1, n })) return;
    spend(from, n); tell(from);
    news(t('dff.kc.army', '"{why}" {king} of {a} sends {n} soldiers against {town}. They arrive in {d} days.', { why: /** @type {any} */ (WHY())[y.t] ?? '', king: king(r), a: region(r), n, town: nameOf(k), d: L.MARCH_DAYS + 1 }), true, d);
  }
  const due = () => (on() ? X().q.find((y) => y.a && y.at <= today()) ?? null : null);
  const waiting = () => !knife && !!due();
  /** Asked in the street: a rider, or somebody worse. */
  function ask() {
    const y = due(), x = X();
    if (!y || o.busy()) return;
    if (y.a === 'assassin' && o.danger()) return;
    x.q = x.q.filter((z) => z !== y);
    const r = y.r;
    if (!his(r)) return;
    const p = kingP(r), who = { king: king(r), a: region(r) }, why = /** @type {any} */ (WHY())[y.t] ?? '', lvl = o.level();
    const row = (/** @type {number} */ i, /** @type {string} */ label, /** @type {() => void} */ action) => ({ code: `Digit${i}`, label: `${i} - ${label}`, action });
    if (y.a === 'assassin') { send(r); return; }
    if (y.a === 'gold' || y.a === 'men') {
      const g = K.giftOf(lvl, y.w), k = target(r) ?? myTowns()[0], n = Math.max(2, Math.floor(men(seat(r)) * 0.08)), sends = y.a === 'men' && k;
      o.choose([t('dff.kc.rider', 'A rider in the colours of {a} finds you, with a letter from {king}.', who), `"${why}"`, sends ? t('dff.kc.giftMen', 'With it come {n} soldiers for {town}.', { n, town: nameOf(k) }) : t('dff.kc.giftGold', 'With it comes a purse of {g} gold.', { g })], [
        row(1, t('dff.kc.take', 'Take it, with thanks'), () => { if (sends) { const m = Math.min(n, men(seat(r))); spend(seat(r), m); tell(seat(r)); c.home(k, m); tell(k); } else o.give(g); house().opinionAdd(p, 4); }),
        row(0, t('dff.kc.decline', 'Send it back: friendship is enough'), () => { crown().earn(p, 8, 8); house().opinionAdd(p, 6); })]);
      return;
    }
    if (y.a === 'truce') {
      const g = K.giftOf(lvl, y.w), top = /** @type {string} */ (seat(r));
      o.choose([t('dff.kc.rider', 'A rider in the colours of {a} finds you, with a letter from {king}.', who), `"${why} ${t('dff.kc.truceAsk', 'But I am tired, and you are strong. Take {g} gold, and let there be a truce between us.', { g })}"`], [
        row(1, t('dff.kc.truceYes', 'Take the gold, and swear the truce'), () => { o.give(g); S().cr.truce[top] = today() + 60; delete x.tm[r]; news(t('dff.kc.truceDone', 'There is a truce between you and {king} for 60 days.', who), true); }),
        row(0, t('dff.kc.truceNo', 'Tear the letter up'), () => { house().opinionAdd(p, -8); })]);
      return;
    }
    if (y.a === 'invite') {
      const vs = y.vs != null && y.vs >= 0 ? y.vs : null;
      o.choose([t('dff.kc.rider', 'A rider in the colours of {a} finds you, with a letter from {king}.', who), vs != null ? t('dff.kc.invVs', '"{vs} grows too strong. Swear with me: who marches on one of us, marches on both."', { vs: region(vs) }) : t('dff.kc.inv', '"I would sooner have you beside me than across from me. Swear with me: who marches on one of us, marches on both."')], [
        row(1, t('dff.kc.invYes', 'Swear the pact'), () => swear(r)), row(0, t('dff.kc.invNo', 'Not now'), () => { house().opinionAdd(p, -3); })]);
      return;
    }
    const g = K.demandOf(lvl, y.w, Math.max(0, times(r) - 1)), odds = K.sorryChance(o.speech(), mood(r), times(r));
    o.choose([t('dff.kc.rider', 'A rider in the colours of {a} finds you, with a letter from {king}.', who), `"${why} ${t('dff.kc.demand', 'Send me {g} gold, or I shall send for it.', { g })}"`], [
      row(1, t('dff.kc.pay', 'Pay the {g} gold', { g }), () => { if (!o.pay(g)) { poor(); did('defied', r); return; } calm(r, 10); o.say(t('dff.kc.paid', 'The rider counts it twice, and bows. {king} will let it rest.', who)); }),
      row(2, t('dff.kc.sorry', 'Write that you are sorry ({n} in 100)', { n: odds }), () => { if (roll() * 100 < odds) { calm(r, 4); o.say(t('dff.kc.sorryYes', 'Days later the answer comes: "Let it be forgotten. This once."')); } else { o.say(t('dff.kc.sorryNo', 'The rider laughs. "Words. The court has a hall full of them."')); did('defied', r); } }),
      row(0, t('dff.kc.defy', 'Tell the rider: come and get it'), () => { house().opinionAdd(p, -8); did('defied', r); })]);
  }
  function calm(/** @type {number} */ r, /** @type {number} */ n) { delete X().tm[r]; house().opinionAdd(kingP(r), n); }
  function swear(/** @type {number} */ r) { X().pp[r] = today() + K.PACT_DAYS; crown().earn(kingP(r), 0, 5); house().opinionAdd(kingP(r), 5); news(t('dff.kc.sworn', 'You and {king} of {a} are sworn to each other for {d} days. If your towns are attacked, that crown\'s soldiers come.', { king: king(r), a: region(r), d: K.PACT_DAYS }), true); }

  // ---- the knife
  let knife = /** @type {any} */ (null);
  function send(/** @type {number} */ r) {
    const w = { r, one: /** @type {any} */ (null), t: 0 };
    knife = w;
    Promise.resolve(o.stand({ mobileType: mix(today(), r) % 2 ? MOBILE_TYPES.Assassin : MOBILE_TYPES.Nightblade, minDistance: 6, maxDistance: 13, lineOfSightCheck: false, spawn: { level: o.level() + 1, champion: null, eliteFoe: false, traits: false, transient: true } })).catch(() => null).then((x) => {
      if (knife !== w) { if (x) o.remove(x); return; }
      if (!x) { knife = null; X().q.push({ r, t: 'defied', w: 30, at: today() + 1, a: 'assassin' }); return; }
      if (x.ai) x.ai.isHostile = true;
      if (x.entity) x.entity.displayNameOverride = t('dff.kc.knife', 'Hired knife');
      w.one = x; o.say(t('dff.kc.knifeSay', 'Someone steps out of the crowd with a drawn blade. "Nothing personal. A crown pays well."'));
    });
  }
  function frame(/** @type {number} */ dt) {
    const w = knife;
    if (!w) return;
    w.t += dt;
    const x = w.one;
    if (!x) { if (w.t > 20) knife = null; return; }
    const at = o.feet(), off = at && x.ai?.feet ? Math.hypot(x.ai.feet[0] - at[0], x.ai.feet[2] - at[2]) : 0;
    if (x.dead || !(x.entity?.health > 0)) {
      knife = null;
      if (!his(w.r)) return;
      const k = /** @type {string} */ (seat(w.r)); S().cr.gr[k] = today();   // the seal is reason enough for a war
      delete X().tm[w.r];
      c.annals()?.write('kknife', { foe: o.name(), a: region(w.r) }, { r: w.r });
      news(t('dff.kc.seal', 'On the body you find a letter with the seal of {king} of {a}. All the Bay would call a war on that crown just.', { king: king(w.r), a: region(w.r) }), true);
    } else if (o.dead?.() || off > FAR || w.t > FOLLOW || !o.inPool(x)) { knife = null; o.remove(x); }
  }

  // ---- the days
  function day(/** @type {number} */ d, /** @type {number[]} */ regions) {
    if (!on()) return;
    const x = X(), sh = share();
    for (const [k, y] of Object.entries(x.ties)) { if (y.p <= d) { delete y.p; delete y.vs; } if (y.w <= d) delete y.w; if (d % 10 === 0) y.n -= Math.sign(y.n) * Math.min(1, Math.abs(y.n)); if (!y.p && !y.w && Math.abs(y.n) < 1) delete x.ties[k]; }
    x.ms = x.ms.filter((y) => y.day >= d);
    for (const [r, n] of Object.entries(x.pp)) if (n <= d) { delete x.pp[r]; news(t('dff.kc.ppEnds', 'Your pact with {king} has run out.', { king: king(Number(r)) }), true, d); }
    for (const [r, y] of Object.entries(x.tm)) if (d - y.d > 45) { y.n -= 1; y.d = d; if (y.n <= 0) delete x.tm[r]; }
    for (const y of [...x.q]) if (!y.a && d >= y.at) { if (his(y.r)) weigh(y, d); else x.q = x.q.filter((z) => z !== y); }
    x.q = x.q.filter((y) => d - y.at < 60);
    const from = [...new Set([...regions, ...regions.flatMap((r) => crown().beside(r))])].sort((a, b) => a - b);
    for (const r of from) if (his(r) && K.stirs(r, d) && (!sh || sh.rolls(r))) think(r, d);
  }
  function heard(/** @type {any} */ m) {
    if (!on()) return;
    if (m?.all) { const v = K.cleanCourts(m.all), x = X(); for (const k in v.ties) x.ties[k] ??= v.ties[k]; for (const y of v.ms) if (!x.ms.some((z) => z.r === y.r)) x.ms.push(y); return; }
    const y = K.cleanMove(m); if (y && y.t !== 'invite' && y.q >= 0) make(y, false);
  }
  const tellAll = () => { const { ties, ms } = X(); share()?.king({ court: { all: { ties, ms } } }); };

  // ---- the roads: a show of force is an army too
  const musters = () => (on() ? X().ms.filter((y) => y.day > today() && place(y.a) && place(y.b)).map((y) => ({ a: y.a, b: y.b, day: y.day, n: y.n, days: K.MUSTER_DAYS, foe: false, own: false, show: true })) : []);
  /** One of a show's soldiers is down. How many are left, or null where it is no show of theirs. */
  function lose(/** @type {any} */ x) {
    const y = X().ms.find((z) => z.a === x.a && z.b === x.b && z.day === x.day);
    if (!y) return null;
    const n = Math.min(y.n, Math.max(1, Math.round(x.each))); y.n -= n; spend(y.a, n); tell(y.a);
    if (y.n <= 0) X().ms = X().ms.filter((z) => z !== y);
    return Math.max(0, y.n);
  }

  // ---- the page
  const WANTS = () => ({ land: t('dff.kc.gLand', 'wants more land'), web: t('dff.kc.gWeb', 'trusts in spies and lies'), revenge: t('dff.kc.gRevenge', 'forgives nothing'), gold: t('dff.kc.gGold', 'wants gold'), safety: t('dff.kc.gSafety', 'wants to be safe'), peace: t('dff.kc.gPeace', 'wants peace') });
  function page(/** @type {number} */ r) {
    const p = kingP(r), d = today(), ties = sworn(r), kin = crowns(r).filter((q) => wed(r, q)), foe = fears(r), rows = /** @type {[string, () => void][]} */ ([]), m = mood(r), cost = Math.round(60 + o.level() * 20);
    if (X().pp[r] > d) rows.push([t('dff.kc.rBreak', 'End your pact'), () => { delete X().pp[r]; crown().earn(p, 0, -15); house().opinionAdd(p, -10); o.say(t('dff.kc.rBroke', 'You send the oath back. It will not be forgotten.')); }]);
    else rows.push([t('dff.kc.rPact', 'Ask to swear a pact'), () => {
      const trust = crown().trust(p);
      if (!myTowns().length) { o.say(t('dff.kc.rNoLand', '"With what soldiers? You hold no town."')); return; }
      if (m < 10 || trust < 40) { o.say(t('dff.kc.rNot', '"We do not know each other well enough." (Thinks {m} of you: needs 10. Trust {n}: needs 40.)', { m, n: trust })); return; }
      swear(r); }]);
    rows.push(...(c.strife?.()?.on() ? c.strife().war.courtRows(r) : []));
    if (ties.length) rows.push([t('dff.kc.rSlander', 'Sow distrust between this crown and a sworn friend ({g} gold)', { g: cost }), () => list([t('dff.kc.rWith', 'Which friend shall fall under suspicion?')], ties.slice(0, 6).map((y) => { const odds = K.slanderChance(house().power(), wed(r, y.r)); return [`${region(y.r)} (${t('dff.kc.odds', '{n} in 100', { n: odds })})`, () => {
      if (d - X().sd < 7) { o.say(t('dff.kc.rSoon', 'Your whisperers need {d} more days.', { d: 7 - (d - X().sd) })); return; }
      if (!o.pay(cost)) { poor(); return; }
      X().sd = d;
      if (roll() * 100 >= odds) { news(t('dff.kc.rCaught', 'Your whisperers are caught at the court of {a}, and name you.', { a: region(r) }), true); did('meddled', r); return; }
      const z = tie(r, y.r); if (z) { delete z.p; delete z.vs; z.n = L.clamp(z.n - 40, -100, 100); }
      share()?.king({ court: { t: 'insult', r, q: y.r, d } });
      news(t('dff.kc.rSplit', '{a} and {b} no longer trust each other. Their pact is broken, and nobody knows why.', { a: region(r), b: region(y.r) }), true); }]; }))]);
    list([`${king(r)}, ${region(r)}`, t('dff.kc.pIs', '{traits}. {wants}.', { traits: cap(house().traitWords(C.traitsOf(p))), wants: cap(/** @type {any} */ (WANTS())[K.goalOf(p)]) }), t('dff.kc.pYou', 'Thinks of you: {n}. Soldiers of the land: {m}.', { n: m, m: power(r) }),
      ...(ties.length ? [t('dff.kc.pSworn', 'Sworn to: {who}.', { who: ties.map((y) => `${region(y.r)}${y.vs != null ? ` (${t('dff.kc.against', 'against {who}', { who: whom(y.vs) })})` : ''}`).join(', ') })] : []), ...(kin.length ? [t('dff.kc.pKin', 'Married into: {who}.', { who: kin.map(region).join(', ') })] : []), ...(foe != null ? [t('dff.kc.pFears', 'Afraid of: {who}.', { who: whom(foe) })] : [])], rows);
  }
  const cap = (/** @type {string} */ s) => s.charAt(0).toUpperCase() + s.slice(1);
  function view() {
    if (!on()) return [];
    const r = o.region(), d = today(), all = [...new Set([...(his(r) ? [r] : []), ...crowns(r), ...Object.keys(X().pp).map(Number).filter(his)])].slice(0, 9), last = [...X().mv].reverse().slice(0, 6);
    if (!all.length) return [];
    return [{ type: 'group', wide: true, items: [{ type: 'rows', h: t('dff.kc.hCourts', 'The kings about you'), items: all.map((q) => { const s = sworn(q), n = mood(q), mad = X().tm[q]?.n > 0; return { stance: X().pp[q] > d ? 'ally' : mad || n < -30 ? 'enemy' : n > 25 ? 'friendly' : 'neutral', name: `${king(q)}, ${region(q)}`,
      meta: `${/** @type {any} */ (WANTS())[K.goalOf(kingP(q))]}${s.length ? `; ${t('dff.kc.mSworn', 'sworn to {who}', { who: s.map((y) => region(y.r)).join(', ') })}` : ''}${mad ? `; ${t('dff.kc.mAngry', 'angry with you')}` : ''}`, act: () => page(q) }; }) }] },
    { type: 'group', wide: true, items: [{ type: 'rows', h: t('dff.kc.hMoves', 'What they have done lately'), items: last.length ? last.map((m) => ({ name: lineOf(m), meta: d - m.d <= 0 ? t('dff.kc.today', 'today') : t('dff.kc.ago', '{d} days ago', { d: d - m.d }) })) : [{ name: t('dff.kc.none', 'Nothing yet. Press a king to see what they are like, and to deal with them.') }] }] }];
  }
  return { on, X, his, likes, pact, wed, bound, sworn, power, fears, make, think, aid, struck, did, ask, waiting, due, frame, day, heard, tellAll, musters, lose, view, page, swear, target, clear: () => { knife = null; powers.d = NaN; }, get knife() { return knife; }, queue };
}
