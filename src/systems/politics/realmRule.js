// @ts-check
// THE REALM IN DANGER, THE RIGHT TO RULE (Daggerfall Ultimate): how each town came to the player and what paper says so, the temples' blessing, the player's
// name for honour and for dread, what is never forgiven, and the houses that will not forget. strifeLaw.js holds the rules; realmStrife.js lends what this needs.
import { t } from '../textManager.js';
import * as L from './townLaw.js';
import * as C from './courtLaw.js';
import * as R from './strifeLaw.js';

/** @param {any} z */
export function createRule(z) {
  const { o, S, X, place, nameOf, today, rec, men, mine, myTowns, lord, lordName, news, list, poor, addRep, tell, roll, inRegion, spend, addWar } = z;
  const crown = () => z.crown(), house = () => z.house();
  const RIGHT = () => ({ born: t('dff.rs.rBorn', 'it is your family\'s'), vote: t('dff.rs.rVote', 'its people chose you'), charter: t('dff.rs.rCharter', 'a king\'s charter'), dejure: t('dff.rs.rDejure', 'it belongs under a town you hold'), gift: t('dff.rs.rGift', 'it was given to you'), claim: t('dff.rs.rClaim', 'you held a claim to it'),
    treaty: t('dff.rs.rTreaty', 'a treaty'), won: t('dff.rs.rWon', 'won in a just war'), forged: t('dff.rs.rForged', 'papers that will not bear a close look'), sword: t('dff.rs.rSword', 'the sword, and nothing else') });
  const TABOO = () => ({ guest: t('dff.rs.tGuest', 'you killed a guest at your own table'), kin: t('dff.rs.tKin', 'you shed the blood of your own family'), child: t('dff.rs.tChild', 'you put a hostage child to death') });

  // ---- whose the land is
  /** @returns {R.Right} */
  function right(/** @type {string} */ k) {
    const r = X().rt[k] ?? (S().house?.k === k ? 'born' : rec(k)?.own ? 'won' : 'vote'), l = R.RIGHTS[r] < R.RIGHTS.dejure ? house().liege(k) : null;
    return l && mine(l) ? 'dejure' : r;
  }
  const unsure = (d = today()) => R.unsureOf(X().un, d);
  const crowned = () => myTowns().some((/** @type {string} */ k) => crown().seat(place(k).region) === k);
  const lg = () => R.legitimacy({ lands: myTowns().map((/** @type {string} */ k) => ({ right: right(k), worth: C.landWorth(place(k)) })), honour: X().h, brands: X().br.length, blessed: X().bl > today(), crown: crowned(), unsure: unsure(), deeds: X().lb });
  const lgWord = (/** @type {number} */ n) => (n >= 75 ? t('dff.rs.lg5', 'nobody questions it') : n >= 55 ? t('dff.rs.lg4', 'most accept it') : n >= 40 ? t('dff.rs.lg3', 'some question it') : n >= 22 ? t('dff.rs.lg2', 'many call you a usurper') : t('dff.rs.lg1', 'nobody believes in it'));

  // ---- deeds
  function did(/** @type {string} */ kind) {
    const x = X(), w = R.DEEDS[kind];
    if (!w) return;
    x.h = L.clamp(x.h + w.h, 0, 100); x.dr = L.clamp(x.dr + w.d, 0, 100);
    if (!R.TABOOS.includes(kind)) return;
    x.br.push({ t: kind, d: today() }); if (x.br.length > 6) x.br.shift();
    news(t('dff.rs.taboo', 'This will never be forgotten: {what}. Your house is branded for it, and so will your heirs be. Any lord may call a war on you just.', { what: /** @type {any} */ (TABOO())[kind] }), true);
  }

  // ---- feuds
  const feud = (/** @type {string} */ k) => X().fd[k] ?? null;
  function quarrel(/** @type {string} */ k, /** @type {string} */ why) {
    if (!place(k) || X().fd[k] || lord(k).ch || lord(k).me === z.me()) return;
    X().fd[k] = { d: today(), why };
    news(t('dff.rs.feudBegun', 'The house that sits in {town} swears a blood feud against yours. It will not end with this lord, or the next.', { town: nameOf(k) }), true);
  }
  function settled(/** @type {string} */ k, /** @type {string} */ how) { delete X().fd[k]; news(t('dff.rs.feudOver', 'The blood feud with the house of {town} is over: {how}.', { town: nameOf(k), how }), true); }
  /** A feud acts, sense or no sense. */
  function strike(/** @type {string} */ k, /** @type {number} */ d) {
    const p = place(k), to = L.reachOf(p, myTowns().map(place)).map(L.keyOf).filter((/** @type {string} */ q) => !S().wars.some((/** @type {any} */ w) => w.b === q))[0];
    if (!to) return;
    const n = Math.floor(men(k) * 0.9), dice = Math.floor(roll() * 3), who = lordName(lord(k), p.region);
    if (dice === 0 && n >= 2 && L.apart(p, place(to)) <= 40 && addWar({ a: k, b: to, day: d + L.MARCH_DAYS, n })) { spend(k, n); tell(k); news(t('dff.rs.feudMarch', '{who} of {town} marches on {b} with every soldier there is. It is madness, and the blood feud does not care.', { who, town: p.name, b: nameOf(to) }), true, d); return; }
    if (dice === 1) {
      const r = rec(to), lost = Math.ceil(men(to) * 0.12);
      if (r?.st) r.st = { ...r.st, fruit: Math.floor((r.st.fruit ?? 0) * 0.5) };
      if (lost) spend(to, lost);
      tell(to); news(t('dff.rs.feudBurn', 'Fire in {b}: half the grain and {n} soldiers are gone. The house of {town} lit it, and lost men it could not spare.', { b: nameOf(to), n: lost, town: p.name }), true, d); return;
    }
    const g = Math.floor((rec(to)?.g ?? 0) * 0.3);
    if (g) rec(to).g -= g;
    addRep(to, -6); tell(to); news(t('dff.rs.feudLies', 'The house of {town} has paid singers in {b} to tell what you did. {g} gold of taxes was never brought in.', { town: p.name, b: nameOf(to), g }), true, d);
  }

  // ---- told by the wars
  function took(/** @type {string} */ k, /** @type {string} */ cause) {
    const was = lord(k), p = place(k);
    X().rt[k] = R.rightOf(cause); delete X().fd[k]; delete X().m[k];
    if (cause === 'none' && p.type <= 1 && !was.me && !was.ch) { const q = L.reachOf(p, inRegion(p.region)).map(L.keyOf).filter((/** @type {string} */ x) => !mine(x) && !lord(x).me && !X().fd[x] && !S().ties[x]?.v)[0]; if (q) quarrel(q, 'seat'); }   // the house driven out finds a hearth, and remembers
  }
  const given = (/** @type {string} */ k, /** @type {R.Right} */ how) => { X().rt[k] = how; };

  // ---- the days
  function day(/** @type {number} */ d) {
    const x = X(), n = R.drift(x.h, x.dr);
    x.h = n.h; x.dr = n.d; x.lb += x.lb > 0 ? -Math.min(x.lb, 0.15) : Math.min(-x.lb, 0.15);
    if (x.bl === d) news(t('dff.rs.blessOver', 'The temples\' blessing on your rule has run out.'), true, d);
    for (const k of Object.keys(x.rt)) if (!mine(k)) delete x.rt[k];
    for (const k of myTowns()) {
      const r = right(k);
      if (r === 'sword') addRep(k, -0.12);
      if (r === 'forged' && roll() < 0.005) { x.rt[k] = 'sword'; x.lb = Math.max(-40, x.lb - 10); x.h = Math.max(0, x.h - 6); news(t('dff.rs.forgedOut', 'A clerk has looked closely at your papers for {town}. The ink is younger than the seal, and everybody knows it now.', { town: nameOf(k) }), true, d); }
    }
    for (const k of Object.keys(x.fd)) {
      if (!place(k) || mine(k)) { delete x.fd[k]; continue; }
      const p = house().person(k);
      if (p != null && S().court.wed[p]) { settled(k, t('dff.rs.feudWed', 'a marriage has joined the two houses')); continue; }
      if (!crown().truced(k) && R.feudActs(L.seedOf(place(k)), d)) strike(k, d);
    }
  }

  // ---- what can be done
  function charter(/** @type {string} */ k) {
    const p = place(k), r = p.region, own = crown().amKing(r), likes = own ? 60 : crown().kingLikes(r), g = Math.round(R.charterGold(p, likes) * (own ? 0.4 : 1));
    if (!own && !crown().seat(r)) { o.say(t('dff.rs.noKing', 'No crown rules there to give a charter.')); return; }
    if (!own && likes < -15) { o.say(t('dff.rs.charterNo', '{king} will put no seal to it. (Thinks {n} of you: needs -15.)', { king: crown().king(r), n: likes })); return; }
    list([t('dff.rs.charterAsk', '{king} would seal a charter for {town}: it would be yours by law. The chancery asks {g} gold.', { king: crown().king(r), town: p.name, g })], [[t('dff.rs.charterPay', 'Pay {g} gold for the charter', { g }), () => {
      if (!o.pay(g)) { poor(); return; }
      given(k, 'charter'); news(t('dff.rs.charterDone', 'Sealed and read out in the square: {town} is yours by charter.', { town: p.name }), true);
    }]]);
  }
  function forge(/** @type {string} */ k) {
    const g = Math.round(C.landWorth(place(k)) * 90);
    list([t('dff.rs.forgeAsk', 'A clerk who needs money can find an old paper that gives you {town}. If anyone looks closely, it will shame you.', { town: nameOf(k) })], [[t('dff.rs.forgePay', 'Pay the clerk {g} gold', { g }), () => { if (!o.pay(g)) { poor(); return; } given(k, 'forged'); o.say(t('dff.rs.forgeDone', 'The paper looks very old.')); }]]);
  }
  function townPage(/** @type {string} */ k) {
    const r = right(k), rows = /** @type {[string, () => void][]} */ ([]);
    if (R.RIGHTS[r] < 3) rows.push([t('dff.rs.askCharter', 'Ask the crown for a charter'), () => charter(k)]);
    if (r === 'sword' || r === 'won') rows.push([t('dff.rs.askForge', 'Have old papers found'), () => forge(k)]);
    list([t('dff.rs.townRight', '{town} is yours because: {why}.', { town: nameOf(k), why: /** @type {any} */ (RIGHT())[r] })], rows);
  }
  function bless() {
    const g = R.blessGold(o.level(), X().br.length);
    if (X().bl > today()) { o.say(t('dff.rs.blessHave', 'Their blessing holds for {d} more days.', { d: X().bl - today() })); return; }
    if (X().h < 35) { o.say(t('dff.rs.blessNo', 'The temples will not bless one whose word is worth so little. (Honour {n}: needs 35.)', { n: Math.round(X().h) })); return; }
    if (!o.pay(g)) { poor(); return; }
    X().bl = today() + R.BLESS_DAYS; did('blessed');
    news(t('dff.rs.blessed', 'In every temple of the land they pray for your rule. It will hold for {d} days.', { d: R.BLESS_DAYS }), true);
  }
  function atone() {
    const x = X(), b = x.br[0], g = R.blessGold(o.level(), x.br.length) * 2, left = b ? R.PENANCE_DAYS - (today() - b.d) : 0;
    if (!b) return;
    if (left > 0) { o.say(t('dff.rs.atoneSoon', 'It is too near. In {d} days the temples may hear you.', { d: left })); return; }
    if (!o.pay(g)) { poor(); return; }
    x.br.shift(); x.h = Math.min(100, x.h + 5); news(t('dff.rs.atoned', 'You have walked barefoot to the temple and paid for a new roof. The priests say you are forgiven. Some lords even believe it.'), true);
  }
  /** What the page of a lord has of this. */
  function rowsFor(/** @type {string} */ k) {
    const f = feud(k), p = house().person(k), rows = /** @type {[string, () => void][]} */ ([]);
    if (f && p != null) {
      const g = R.bloodGold(place(k), o.level()), left = R.FEUD_NEEDS - (today() - f.d);
      rows.push([t('dff.rs.bloodPay', 'Offer blood money to end the feud ({g} gold)', { g }), () => { if (left > 0) { o.say(t('dff.rs.bloodSoon', '"The grave is still fresh." Ask again in {d} days.', { d: left })); return; } if (!o.pay(g)) { poor(); return; } house().opinionAdd(p, 15); settled(k, t('dff.rs.feudPaid', 'blood money was paid, and taken')); }]);
    }
    return rows;
  }

  // ---- the page
  function view() {
    const x = X(), n = lg(), d = today(), lands = myTowns(), fd = Object.keys(x.fd).filter(place), ink = (/** @type {number} */ v) => (v >= 55 ? '#46b85c' : v >= 35 ? '#c9a24a' : '#e24040');
    return [
      { type: 'group', items: [{ type: 'stats', h: t('dff.rs.hRight', 'Your right to rule'), items: [{ label: lgWord(n), value: n, max: 100, ink: ink(n) }, { label: t('dff.rs.honour', 'Honour'), value: Math.round(x.h), max: 100, ink: ink(x.h) }, { label: t('dff.rs.dread', 'Dread'), value: Math.round(x.dr), max: 100, ink: '#9a5fc0' }] },
        { type: 'text', lines: [t('dff.rs.rightHow', 'A weak right makes lords who serve you restless, and each conquest more frightening. Honour is whether your word is believed. Dread keeps cowards quiet, and costs you friends.'), ...(unsure(d) ? [t('dff.rs.unsureIs', 'The succession is still fresh: everyone is waiting to see if you last.')] : []), ...(x.bl > d ? [t('dff.rs.blessIs', 'Blessed by the temples for {d} more days.', { d: x.bl - d })] : [])] },
        { type: 'acts', items: [{ label: t('dff.rs.askBless', 'Ask the temples\' blessing ({g} gold)', { g: R.blessGold(o.level(), x.br.length) }), act: bless }, ...(x.br.length ? [{ label: t('dff.rs.askAtone', 'Do penance ({g} gold)', { g: R.blessGold(o.level(), x.br.length) * 2 }), act: atone }] : [])] }] },
      { type: 'group', items: [{ type: 'rows', h: t('dff.rs.hWhy', 'Why each town is yours'), items: lands.length ? lands.map((/** @type {string} */ k) => { const r = right(k); return { stance: R.RIGHTS[r] >= 1 ? 'mine' : R.RIGHTS[r] >= -1 ? 'neutral' : 'enemy', name: nameOf(k), meta: /** @type {any} */ (RIGHT())[r], act: () => townPage(k) }; }) : [{ name: t('dff.town.noLands', 'You are lord of no settlement.') }] },
        ...(x.br.length ? [{ type: 'text', h: t('dff.rs.hBrands', 'Never forgiven'), lines: x.br.map((/** @type {any} */ b) => cap(`${/** @type {any} */ (TABOO())[b.t]}.`)) }] : []),
        { type: 'rows', h: t('dff.rs.hFeuds', 'Blood feuds'), items: fd.length ? fd.map((k) => ({ stance: 'enemy', name: nameOf(k), meta: t('dff.rs.feudSince', '{d} days', { d: d - x.fd[k].d }), act: () => list([t('dff.rs.feudIs', 'The house of {town} wants your blood, whoever sits there. Blood money or a marriage may end it.', { town: nameOf(k) })], rowsFor(k)) })) : [{ name: t('dff.town.noneWord', 'None') }] }] }];
  }
  const cap = (/** @type {string} */ s) => s.charAt(0).toUpperCase() + s.slice(1);
  return { right, lg, lgWord, unsure, did, feud, quarrel, took, given, day, view, rowsFor, strike, townPage, bless };
}
