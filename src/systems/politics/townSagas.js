// @ts-check
// THE SAGAS (Daggerfall Ultimate): ONE THING LEADS TO ANOTHER. What the annals write may set somebody on a road (sagaLaw.js), and their steps are
// events of their own: the orphan of a sacked town joins outlaws and one day seizes a town; another gathers friends and frees it; the lord you put out
// comes back with soldiers; the son of the man you killed learns to fight and finds you in the street. And a town remembers what was done to it, and
// says so. S().sg is kept, each player their own; a road that ends is left to the annals.
import { t } from '../textManager.js';
import { mix } from '../cityEvents/cityEventLaw.js';
import { MOBILE_TYPES } from '../../characters/mobile/mobileTypes.js';
import * as L from './townLaw.js';
import * as G from './sagaLaw.js';

const FAR = 70, FOLLOW = 200;
const FIGHTERS = Object.freeze([MOBILE_TYPES.Warrior, MOBILE_TYPES.Rogue, MOBILE_TYPES.Assassin, MOBILE_TYPES.Barbarian, MOBILE_TYPES.Archer, MOBILE_TYPES.Nightblade]);

/** @param {any} c what townPolitics.js lends */
export function createSagas(c) {
  const { o, S, place, nameOf, today, rep, addRep, mine, men, rec, open_, tell, news, lord, isWild, inRegion, roll, fall, poor, street } = c;
  const an = () => c.annals(), on = () => o.sagas?.() === true && an()?.on() === true, X = () => (S().sg ??= G.freshSaga());
  const you = () => String(o.name()), female = (/** @type {any} */ f) => !!(f.p & 1), nameOfF = (/** @type {any} */ f) => f.n ?? o.person(f.p, f.r);
  const write = (/** @type {any} */ f, /** @type {string} */ kind, /** @type {any} */ x, k = f.k, /** @type {number|undefined} */ d = undefined) => { const e = an().write(kind, { who: nameOfF(f), ...x }, { k, c: f.e, d }); if (e) f.e = e; return e; };
  const drop = (/** @type {any} */ f) => { const l = X().c, i = l.indexOf(f); if (i >= 0) l.splice(i, 1); };
  const next = (/** @type {any} */ f, /** @type {number} */ st, /** @type {number} */ d) => { f.st = st; f.at = d + G.wait(f.a, st, mix(f.p, d + st)); };

  /** Set somebody on a road. */
  function cast(/** @type {string} */ a, /** @type {string} */ k, /** @type {any} */ more = {}, d = today()) {
    const x = X(), p = place(k);
    if (!p || (more.m ? x.c.length >= G.CAST_MOST : x.c.length >= G.CAST_MOST - 6)) return null;
    x.i++;
    const f = { id: x.i, a, st: 0, at: 0, p: mix(mix(L.seedOf(p), x.i), 0x5a6a) & 0x7fffffff, r: p.region, k, d, ...more };
    next(f, 0, d); x.c.push(f);
    return f;
  }
  /** An event of the annals, just written here. */
  function born(/** @type {any} */ e) {
    if (!on() || !e.k || !place(e.k) || isWild(e.k) || an().quiet) return;
    if (e.t in G.KEEPS && e.x.by === you()) remember(e.t, e.k, { of: e.x.was ?? e.x.who }, e.d);
    if (['fed', 'freed', 'yousettled', 'executed', 'youtook'].includes(e.t) && e.x.by !== you()) return;   // a friend's deed is their own story
    const sh = c.share(), mineNow = ['fed', 'freed', 'yousettled', 'executed', 'youtook'].includes(e.t);
    if (!mineNow && sh && !sh.rolls(place(e.k).region)) return;
    let dice = mix(mix(L.seedOf(place(e.k)), e.d), 0x90a) % 100;
    for (const [a, n] of G.BORN_OF[e.t] ?? []) {
      if ((dice -= n) >= 0) continue;
      const lost = a === 'avenger' ? e.x.was : undefined, more = /** @type {any} */ ({ e: e.id, ...(mineNow ? { m: 1 } : {}) });
      if (a === 'claimant') { if (!e.x.was || /outlaw/.test(e.x.was)) return; more.n = e.x.was; more.foe = e.k; }
      if (a === 'hero') more.foe = e.k;
      const f = cast(a, e.k, more, e.d);
      if (f && lost) { f.of = lost; f.rel = G.relOf(female(f), f.p >> 3); }
      return;
    }
  }
  /** One of a town struck dead by the player. `res` { name, home, kin } who it was, where known. */
  function killed(/** @type {string} */ k, /** @type {any} */ res) {
    if (!on() || !place(k)) return;
    const of = res?.name ?? null;
    remember('killed', k, { of: of ?? t('dff.sg.someone', 'one of us'), h: res?.home });
    if (!of || X().c.filter((f) => f.a === 'avenger').length >= 6 || roll() > 0.55) return;
    const e = an().write('sgkill', { by: you(), of, town: nameOf(k) }, { k });
    const f = cast('avenger', k, { m: 1, of, e: e ?? undefined, ...(res.kin ? { n: res.kin.name, p: (mix(L.seedOf(place(k)), today()) & 0x7ffffffe) | (res.kin.female ? 1 : 0) } : {}) });
    if (!f) return;
    f.rel = G.relOf(female(f), f.p >> 3);
    if (!f.n) { const last = of.split(' ').pop(), first = o.person(f.p, f.r).split(' ')[0]; f.n = `${first} ${last}`; }
  }

  // ---- what a town remembers
  function remember(/** @type {string} */ kind, /** @type {string} */ k, /** @type {any} */ x = {}, d = today()) {
    const m = X().m, was = kind === 'killed' ? null : m.find((y) => y.t === kind && y.k === k);
    if (was) { was.d = d; was.n = (was.n ?? 1) + 1; if (x.of) was.of = x.of; return; }
    m.push({ t: kind, k, d, ...(x.of ? { of: String(x.of).slice(0, 60) } : {}), ...(x.h ? { h: String(x.h).slice(0, 60) } : {}) });
    if (m.length > G.DEEDS_MOST) m.shift();
  }
  /** What somebody of the town says of the player before they are asked anything, or null. `home` their household, `seed` who they are. */
  function word(/** @type {string} */ k, /** @type {number} */ seed, /** @type {string|null} */ home = null) {
    if (!on() || !k) return null;
    const d = today(), all = X().m.filter((m) => m.k === k && d - m.d < G.KEEPS[m.t]);
    if (!all.length) return null;
    const kin = home ? all.find((m) => m.t === 'killed' && m.h === home) : null, dice = mix(seed, d);
    if (!kin && dice % 100 >= 45) return null;
    const m = kin ?? all[all.length - 1 - (mix(dice, 3) % Math.min(3, all.length))], l = G.LINES()[kin ? 'kin' : m.t];
    return l[mix(dice, 5) % l.length].replaceAll('{town}', nameOf(k)).replaceAll('{name}', you()).replaceAll('{of}', m.of ?? t('dff.sg.someone', 'one of us'));
  }

  // ---- the days
  /** An outlaw's prize: a small town of the land nobody great holds, near home. */
  const prey = (/** @type {any} */ f) => inRegion(f.r).filter((/** @type {any} */ p) => !p.wild && p.type >= 1).map((/** @type {any} */ p) => L.keyOf(p)).filter((/** @type {string} */ k) => k !== f.k && men(k) <= 16 && an().free(k)).sort((/** @type {string} */ a, /** @type {string} */ b) => L.apart(place(a), place(f.k)) - L.apart(place(b), place(f.k)))[mix(f.p, 9) % 3] ?? null;
  function day(/** @type {number} */ d) {
    if (!on()) return;
    for (const f of [...X().c]) if (d >= f.at) step(f, d);
  }
  function step(/** @type {any} */ f, /** @type {number} */ d) {
    const town = nameOf(f.k), near = f.r === o.region();
    if (f.a === 'friend') { drop(f); return; }
    if (f.a === 'avenger') {
      if (f.st === 0) { write(f, 'sgoath', { of: f.of, rel: G.relWord(f.rel ?? 'son'), foe: you(), town }, f.k, d); next(f, 1, d); if (near) news(t('dff.sg.nOath', '{who} of {town} has sworn to kill you for the death of {of}.', { who: nameOfF(f), town, of: f.of }), true, d); }
      else if (f.st === 1) { f.lv = (f.lv ?? 0) + 1; write(f, 'sgtrain', { foe: you() }, f.k, d); next(f, 2, d); }
      else if (d - f.at > 90) { write(f, 'sggaveup', { foe: you(), town }, f.k, d); drop(f); }   // stage 2: looks for the player (frame), and one day stops looking
    } else if (f.a === 'outlaw') {
      if (f.st === 0) { write(f, 'sgroad', { town }, f.k, d); next(f, 1, d); return; }
      const k = prey(f);
      if (k) an().seize(k, d, { p: f.p, c: f.e });
      else write(f, 'sghanged', { town }, f.k, d);
      drop(f);
    } else if (f.a === 'hero') {
      const held = rec(f.foe)?.l?.ch;
      if (f.st === 0) { if (!held && mix(f.p, 1) % 3) { drop(f); return; } write(f, 'sgband', { town }, f.k, d); next(f, 1, d); if (near) news(t('dff.sg.nBand', '{who} is gathering friends to free {town}.', { who: nameOfF(f), town }), false, d); return; }
      if (!held) { drop(f); return; }
      const chief = c.lordName(lord(f.foe), f.r);
      if (mix(f.p, d) % 100 < 55) {
        const r = open_(f.foe);
        r.l = { p: f.p }; delete r.own; delete r.od; delete r.w; delete r.ws; r.s = Math.max(4, Math.ceil(L.menOf(place(f.foe)) * 0.4)); r.w = { ...L.lawsOfPerson(f.p), vote: 0 };
        write(f, 'sgfree', { town, chief }, f.foe, d); tell(f.foe);
        news(t('dff.sg.nFree', '{who} has killed {chief}, freed {town}, and been made its lord.', { who: nameOfF(f), chief, town }), near, d);
      } else { write(f, 'sgfell', { town, chief }, f.foe, d); if (near) news(t('dff.sg.nFell', '{who} tried to free {town}, and {chief} has hung the body over the gate.', { who: nameOfF(f), chief, town }), true, d); }
      drop(f);
    } else if (f.a === 'claimant') {
      const l = rec(f.foe)?.l;
      if (f.st === 0) { write(f, 'sgexile', { town }, f.k, d); next(f, 1, d); if (f.m) news(t('dff.sg.nExile', '{who} is looking for soldiers to take {town} back from you.', { who: nameOfF(f), town }), true, d); return; }
      const from = inRegion(f.r).filter((/** @type {any} */ p) => !p.wild).map((/** @type {any} */ p) => L.keyOf(p)).filter((/** @type {string} */ k) => k !== f.foe && !mine(k) && !lord(k).me && !lord(k).ch && men(k) >= 6 && !S().wars.some((/** @type {any} */ w) => w.a === k || w.b === k)).sort((/** @type {string} */ a, /** @type {string} */ b) => L.apart(place(a), place(f.foe)) - L.apart(place(b), place(f.foe)))[0];
      if (!l || !from || (f.m && !mine(f.foe)) || S().wars.some((/** @type {any} */ w) => w.b === f.foe)) { write(f, 'sgquit', { town }, f.k, d); drop(f); return; }
      const n = Math.max(4, Math.min(Math.floor(men(from) * 0.8), Math.ceil(men(f.foe) * 1.1)));
      if (c.addWar({ a: from, b: f.foe, day: d + L.MARCH_DAYS, n })) { c.spend(from, n); tell(from); write(f, 'sgclaim', { town, by: nameOf(from), n }, f.foe, d); if (f.m) news(t('dff.sg.nClaim', '{who} marches on {town} with {n} soldiers of {by}, to take back the seat.', { who: nameOfF(f), town, n, by: nameOf(from) }), true, d); }
      drop(f);
    } else if (f.a === 'grateful' && d - f.at > 40) drop(f);
  }

  // ---- met in the flesh
  let look = 0, fight = /** @type {any} */ (null), asking = false;
  const stand = (/** @type {number} */ type, /** @type {any} */ spawn, near = 9) => Promise.resolve(o.stand({ mobileType: type, minDistance: near, maxDistance: near + 7, lineOfSightCheck: false, spawn: { level: o.level(), champion: null, eliteFoe: false, traits: false, transient: true, ...spawn } })).catch(() => null);
  function frame(/** @type {number} */ dt, /** @type {boolean} */ calm) {
    if (fight) { duel(dt); return; }
    if ((look += dt) < 6) return;
    look = 0;
    if (asking && !o.busy()) asking = false;   // the window went without an answer
    if (!on() || asking || !calm || !street() || o.busy() || o.danger() || roll() > 0.3) return;
    const d = today(), r = o.region(), due = X().c.filter((f) => d >= f.at && f.r === r);
    const g = due.find((f) => f.a === 'grateful'); if (g) { thanks(g); return; }
    const a = due.find((f) => f.a === 'avenger' && f.st === 2) ?? X().c.find((f) => f.a === 'avenger' && f.st === 2 && d >= f.at + 10);   // after ten days they find you in any land
    if (a) face(a);
  }
  function thanks(/** @type {any} */ f) {
    const gold = 40 + o.level() * 12 + (mix(f.p, 2) % 40), foe = X().c.find((x) => x.a === 'avenger');
    drop(f); write(f, 'sgthanks', { foe: you(), town: nameOf(f.k) });
    if (X().c.filter((x) => x.a === 'friend').length < G.FRIENDS_MOST) { const y = cast('friend', f.k, { n: nameOfF(f), p: f.p, e: f.e, m: 1 }); if (y) y.at = today() + 90; }
    o.give(gold);
    o.choose([t('dff.sg.thanks', '{who} of {town} stops you in the street and presses a purse of {gold} gold into your hand. "We put it together. If you are ever in trouble, call, and I will come."', { who: nameOfF(f), town: nameOf(f.k), gold }), ...(foe ? [t('dff.sg.warn', '"And watch your back. {who} is asking for you everywhere."', { who: nameOfF(foe) })] : [])],
      [{ code: 'Digit0', label: `0 - ${t('dff.sg.thankyou', 'Thank you')}`, action: () => {} }]);
  }
  /** The one who has come for the player. */
  function face(/** @type {any} */ f) {
    const who = nameOfF(f), price = G.bloodPrice(o.level(), f.tr), odds = G.mercyChance(o.speech(), Math.max(0, rep(f.k)), f.tr);
    asking = true;
    const done = (/** @type {() => void} */ act) => () => { asking = false; act(); };
    o.choose([t('dff.sg.face', '{who} steps out in front of you, hand on a weapon. "I am the {rel} of {of}. You know why I am here."', { who, rel: G.relWord(f.rel ?? 'son'), of: f.of ?? '?' })], [
      { code: 'Digit1', label: `1 - ${t('dff.sg.fight', 'Then draw')}`, action: done(() => begin(f)) },
      { code: 'Digit2', label: `2 - ${t('dff.sg.pay', 'Pay for the death: {gold} gold', { gold: price })}`, action: done(() => {
        if (!o.pay(price)) { poor(); begin(f); return; }
        write(f, 'sgpaid', { foe: you(), of: f.of, n: price }); remember('paid', f.k, { of: f.of }); addRep(f.k, 6); drop(f);
        o.say(t('dff.sg.paid', '{who} looks at the gold for a long time, takes it, and walks away.', { who })); }) },
      { code: 'Digit3', label: `3 - ${t('dff.sg.sorry', 'Say you are sorry ({n} in 100)', { n: odds })}`, action: done(() => {
        if (roll() * 100 >= odds) { o.say(t('dff.sg.noMercy', '"Sorry does not bring {of} back."', { of: f.of ?? '?' })); begin(f); return; }
        forgiven(f); o.say(t('dff.sg.mercy', '{who} lowers the blade. "I am tired of hating you. Go."', { who })); }) },
    ]);
  }
  function forgiven(/** @type {any} */ f) { write(f, 'sgforgave', { foe: you(), of: f.of }); addRep(f.k, 5); drop(f); }
  function begin(/** @type {any} */ f) {
    const me_ = { f, foes: /** @type {any[]} */ ([]), one: /** @type {any} */ (null), t: 0, asked: false, up: false };
    fight = me_;
    const keep = (/** @type {any} */ x, main = false) => { if (!x) return; if (fight !== me_) { o.remove(x); return; } if (x.ai) x.ai.isHostile = true; me_.foes.push(x); if (main) { me_.one = x; me_.up = true; if (x.entity) x.entity.displayNameOverride = nameOfF(f); } };
    stand(FIGHTERS[f.p % FIGHTERS.length], { level: Math.max(1, o.level() + (f.lv ?? 0)) }, 6).then((x) => { if (!x && fight === me_) { fight = null; f.at = today() + 1; return; } keep(x, true); });
    for (let i = 0; i < Math.min(2, f.tr ?? 0); i++) stand(FIGHTERS[(f.p + i + 1) % FIGHTERS.length], { level: Math.max(1, o.level() - 1) }).then((x) => keep(x));
    const pal = X().c.find((y) => y.a === 'friend' && y.r === o.region());
    if (pal && roll() < 0.6) stand(FIGHTERS[(pal.p >> 2) % FIGHTERS.length], { allied: true }, 4).then((x) => { if (!x) return; if (fight !== me_) { o.remove(x); return; } if (x.entity) x.entity.displayNameOverride = nameOfF(pal); me_.pal = x; pal.at = today() + 90; o.say(t('dff.sg.palCame', '{who} runs up beside you. "I said I would come!"', { who: nameOfF(pal) })); });
  }
  function duel(/** @type {number} */ dt) {
    const w = fight, f = w.f, x = w.one;
    if (!w.up) { if ((w.t += dt) > 15) end(w); return; }
    w.t += dt;
    const e = x.entity, feet = o.feet(), off = x.ai?.feet ? Math.hypot(x.ai.feet[0] - feet[0], x.ai.feet[2] - feet[2]) : 0, d = today();
    if (x.dead || !(e?.health > 0)) {
      end(w);
      write(f, 'sgslain', { foe: you(), of: f.of });
      remember('killed', f.k, { of: nameOfF(f) });
      const sib = (f.tr ?? 0) < 2 && roll() < 0.3 ? cast('avenger', f.k, { m: 1, of: nameOfF(f), e: f.e, tr: (f.tr ?? 0) + 1, lv: (f.lv ?? 0) + 1 }) : null;
      if (sib) { sib.rel = G.relOf(female(sib), 1); sib.n = `${o.person(sib.p, sib.r).split(' ')[0]} ${nameOfF(f).split(' ').pop()}`; }
      drop(f);
      o.say(t('dff.sg.won', '{who} is dead. Somewhere in {town} a door is left unlocked tonight, for nobody.', { who: nameOfF(f), town: nameOf(f.k) }));
      return;
    }
    if (o.dead?.() || off > FAR || w.t > FOLLOW || !o.inPool(x)) {   // away: they will come again, better
      end(w, true); f.tr = (f.tr ?? 0) + 1; f.lv = (f.lv ?? 0) + 1; f.at = d + 6 + (mix(f.p, d) % 6);
      write(f, 'sgmissed', { foe: you() }); o.say(t('dff.sg.away', 'You have got away from {who}, for now.', { who: nameOfF(f) }));
      return;
    }
    if (!w.asked && e.maxHealth > 0 && e.health < e.maxHealth * 0.28 && !o.busy()) {
      w.asked = true;
      o.choose([t('dff.sg.down', '{who} drops to one knee, bleeding, and looks up at you.', { who: nameOfF(f) })], [
        { code: 'Digit1', label: `1 - ${t('dff.sg.spare', 'Let {who} live', { who: nameOfF(f) })}`, action: () => {
          if (fight !== w) return;
          end(w, true); write(f, 'sgspared', { foe: you(), of: f.of }); remember('spared', f.k, { of: nameOfF(f) }); addRep(f.k, 8);
          const pal = mix(f.p, d) % 100 < 60; drop(f);
          if (pal && X().c.filter((y) => y.a === 'friend').length < G.FRIENDS_MOST) { const y = cast('friend', f.k, { n: nameOfF(f), p: f.p, e: f.e, m: 1 }); if (y) y.at = d + 90; }
          o.say(pal ? t('dff.sg.sparedPal', '"Why?" {who} asks. Nobody has an answer. "Then I owe you one."', { who: nameOfF(f) }) : t('dff.sg.sparedGo', '{who} limps away without a word.', { who: nameOfF(f) })); } },
        { code: 'Digit2', label: `2 - ${t('dff.sg.finish', 'Finish it')}`, action: () => {} },
      ]);
    }
  }
  function end(/** @type {any} */ w, away = false) { if (fight === w) fight = null; for (const y of w.foes) if (y !== w.one ? !y.dead : away) o.remove(y); if (w.pal && !w.pal.dead) o.remove(w.pal); }

  /** Those whose road the player may see: for the Legends page. */
  function lives() {
    const d = today(), what = (/** @type {any} */ f) => (f.a === 'avenger' ? (f.st >= 2 ? t('dff.sg.wHunts', 'is looking for you') : t('dff.sg.wSwore', 'swore to kill you')) : f.a === 'friend' ? t('dff.sg.wFriend', 'will fight beside you') : f.a === 'claimant' ? t('dff.sg.wClaim', 'wants {town} back', { town: nameOf(f.foe) }) : f.a === 'hero' ? t('dff.sg.wHero', 'means to free {town}', { town: nameOf(f.foe) }) : t('dff.sg.wRoad', 'rides with outlaws'));
    return X().c.filter((f) => f.st > 0 || f.a === 'friend').sort((a, b) => Number(!!b.m) - Number(!!a.m) || b.d - a.d).slice(0, 10).map((f) => ({ stance: f.a === 'friend' ? 'ally' : f.m ? 'enemy' : f.a === 'hero' ? 'friendly' : 'wild', name: nameOfF(f), meta: what(f), days: d - f.d }));
  }
  /** The avenger struck the player down, and thinks it done. */
  function done() { const w = fight; if (!w) return; end(w, true); write(w.f, 'sgdone', { foe: you(), town: nameOf(w.f.k) }); drop(w.f); }
  return { done, friend: () => { const f = X().c.find((y) => y.a === 'friend' && y.r === o.region()); return f ? nameOfF(f) : null; }, on, born, killed, remember, word, day, frame, lives, cast, clear: () => { fight = null; asking = false; look = 0; }, get fighting() { return !!fight; }, face: () => { const f = X().c.find((x) => x.a === 'avenger'); if (f) { f.st = 2; f.at = today(); face(f); } return !!f; }, thanks: () => { const f = X().c.find((x) => x.a === 'grateful'); if (f) thanks(f); return !!f; }, quicken: () => { for (const f of [...X().c]) if (f.a !== 'friend') step(f, today()); } };
}
