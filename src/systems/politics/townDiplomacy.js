// @ts-check
// TOWN POLITICS, THE DIPLOMACY (Daggerfall Ultimate): trade routes, alliances, coalitions, soldiers lent and asked for, marches joined,
// peace, and hired bandits. townPolitics.js owns the settlements, the days, the wars and the battles; this holds what the player is to
// the others (their own, never another player's) and the windows that change it:
//   ties[k]  { a: 1 ally, tr: { from, x } a trade route from one of the player's towns (shut until day x), e: the day of enmity, u: the day they last sent soldiers }
//   coal     the settlements sworn into the player's coalition         band   { n } the bandits in the player's pay
import { BAY_REGION_COUNT } from '../../formats/mapsTables.js';
import { t } from '../textManager.js';
import { mix } from '../cityEvents/cityEventLaw.js';
import * as L from './townLaw.js';
import { subjectOf } from './crownLaw.js';

const ASK_REST = 10, SHUT_DAYS = 4;

/** @param {any} c what townPolitics.js lends: see its call */
export function createDiplomacy(c) {
  const { o, S, place, nameOf, today, rep, addRep, mine, myTowns, men, rec, spend, tell, news, list, lord, poor, once, doing, addWar, inRegion } = c;
  const tie = (/** @type {string} */ k) => S().ties[k] ?? null;
  const tie_ = (/** @type {string} */ k) => (S().ties[k] ??= {});
  const tidy = (/** @type {string} */ k) => { const x = S().ties[k]; if (x && !x.a && !x.tr && x.e == null && x.u == null) delete S().ties[k]; };
  const me = c.me;
  const bandKey = () => `bandit@${me()}`;
  const isBand = (/** @type {string} */ k) => k.startsWith('bandit@');
  const friendLord = (/** @type {string} */ k) => { const l = lord(k); return !!l.me && l.me !== me(); };
  const ally = (/** @type {string} */ k) => !!tie(k)?.a;
  const enemy = (/** @type {string} */ k) => (tie(k)?.e != null && today() - tie(k).e < L.HATE_DAYS) || c.crown().atWar(k) || S().wars.some((/** @type {any} */ w) => (w.a === k && mine(w.b)) || (w.b === k && (w.by === me() || w.hm === me())));
  const stance = (/** @type {string} */ k) => L.stanceOf({ mine: mine(k), ally: ally(k) || friendLord(k), enemy: enemy(k), rep: rep(k) });
  const WORDS = () => ({ mine: t('dff.town.sMine', 'yours'), ally: t('dff.town.sAlly', 'ally'), enemy: t('dff.town.sEnemy', 'enemy'), hostile: t('dff.town.sHostile', 'hostile'), neutral: t('dff.town.sNeutral', 'neutral') });
  const word = (/** @type {string} */ k) => /** @type {any} */ (WORDS())[stance(k)] + (tie(k)?.tr ? `, ${t('dff.town.trading', 'trading')}` : '') + (tie(k)?.v ? `, ${t('dff.town.vassalWord', 'serves you')}` : '') + (S().coal.includes(k) ? `, ${t('dff.town.sworn', 'in your coalition')}` : '');
  /** Those bound to march: the coalition's, and the player's vassals. */
  const sworn = () => [...new Set([...S().coal, ...Object.keys(S().ties).filter((k) => S().ties[k].v && subjectOf(S().ties[k].v).men > 0)])];
  const more = (/** @type {string} */ k) => (tie(k)?.v ? subjectOf(tie(k).v).men : 1);
  const edge = (/** @type {string} */ k, /** @type {string|null} */ own = null) => c.edge(k, true, own);
  /** Of 100, whether a lord takes the player's hand. */
  const allyOdds = (/** @type {string} */ k) => L.clamp(L.allyChance(rep(k), o.speech(), !!tie(k)?.tr) + Math.round(c.house().opinion(k) / 4) + c.house().allyEdge() + Math.round((c.crown().trust(c.house().person(k)) - 40) / 3), 0, 95);
  const near = (/** @type {string} */ a, /** @type {string} */ b, reach = L.MOVES_REACH) => { const x = place(a), y = place(b); const lim = x && x.region >= BAY_REGION_COUNT ? Math.max(reach, 160) : reach; return !!x && !!y && x.region === y.region && L.apart(x, y) <= lim; };
  /** The player's towns that can reach a settlement, the nearest first. */
  const mineNear = (/** @type {string} */ k, reach = L.MOVES_REACH) => myTowns().filter((/** @type {string} */ x) => x !== k && near(x, k, reach)).sort((/** @type {string} */ a, /** @type {string} */ b) => L.apart(place(a), place(k)) - L.apart(place(b), place(k)));
  const part = (/** @type {string} */ k, /** @type {number} */ of) => ({ k, n: Math.floor(men(k) * of) });
  const band = () => (S().band.n > 0 ? [{ k: bandKey(), n: S().band.n }] : []);
  /** Soldiers leave: a town's garrison, or the band's camp. */
  function take(/** @type {{ k: string, n: number }[]} */ parts) {
    for (const p of parts) if (isBand(p.k)) { if (p.k === bandKey()) S().band.n = Math.max(0, S().band.n - p.n); } else { spend(p.k, p.n); tell(p.k); }
  }
  function forget(/** @type {string} */ k) { delete S().ties[k]; S().coal = S().coal.filter((/** @type {string} */ x) => x !== k); }
  /** The player has struck at a settlement: whatever stood between them is over. */
  function offend(/** @type {string} */ k) {
    if (c.isWild(k)) return;   // no lord sits there
    const was = ally(k) || S().coal.includes(k);
    forget(k);
    tie_(k).e = today();
    if (!was) return;
    for (const x of Object.keys(S().ties)) if (ally(x)) addRep(x, -10);
    c.crown().earn(c.house().person(k), 0, -40);
    news(t('dff.town.betrayed', 'You have broken faith with {town}, and your allies have heard.', { town: nameOf(k) }), true);
  }

  // ---- the days
  /** Each day's trade: gold for the town the carts leave from. Answers it by town. */
  function trade(/** @type {number} */ d) {
    const gold = /** @type {Record<string, number>} */ ({});
    for (const [k, x] of Object.entries(S().ties)) {
      const a = x.tr?.from, pa = a && place(a), pb = place(k);
      if (!x.tr) continue;
      if (!pa || !pb || !mine(a) || mine(k)) { delete x.tr; tidy(k); continue; }
      if (x.tr.x > d || S().wars.some((/** @type {any} */ w) => w.b === a || w.b === k)) continue;   // no cart leaves for a town under siege
      if (mix(mix(L.seedOf(pa), L.seedOf(pb)), d) % 100 < 3) {
        x.tr.x = d + SHUT_DAYS;
        news(t('dff.town.robbed', 'Bandits have robbed the carts between {a} and {b}. The road is shut for {n} days.', { a: pa.name, b: pb.name, n: SHUT_DAYS }), true, d);
        continue;
      }
      gold[a] = (gold[a] ?? 0) + L.routeGold(pa, rec(a), pb, rec(k), !!x.a);
      if (rep(k) < 40) addRep(k, 0.2);
    }
    return gold;
  }
  function day(/** @type {number} */ d) {
    for (const [k, x] of Object.entries(S().ties)) {
      if (x.e != null && d - x.e >= L.HATE_DAYS) delete x.e;
      if (x.u != null && d - x.u >= ASK_REST) delete x.u;
      if (x.a && rep(k) < 0) { delete x.a; S().coal = S().coal.filter((/** @type {string} */ y) => y !== k); news(t('dff.town.allyLeft', '{town} is your ally no more.', { town: nameOf(k) }), true, d); }
      tidy(k);
    }
    const b = S().band;
    if (b.n > 0 && !o.pay(b.n * L.BANDIT_KEEP)) {
      const n = Math.ceil(b.n / 2);
      b.n -= n;
      news(t('dff.town.bandLeft', '{n} of your bandits have gone unpaid, and gone.', { n }), true, d);
    }
  }
  /** Those sworn to the player who send soldiers to a war's defence, unasked. */
  function rally(/** @type {any} */ w) {
    if (!mine(w.b) && !sworn().includes(w.b)) return;
    const parts = sworn().filter((/** @type {string} */ k) => k !== w.a && k !== w.b && !mine(k) && near(k, w.b) && !S().wars.some((/** @type {any} */ x) => x.b === k)).map((/** @type {string} */ k) => part(k, 0.3 * more(k))).filter((/** @type {any} */ p) => p.n > 0);
    if (!parts.length) return;
    take(parts);
    w.g = [...(w.g ?? []), ...parts];
    news(t('dff.town.rally', 'Your coalition sends {n} soldiers to {town}.', { n: L.total(parts), town: nameOf(w.b) }), true);
  }

  // ---- the windows
  /** Which of the player's forces go: every mix there is, each with its odds. */
  function forces(/** @type {string[]} */ lines, /** @type {{ name: string, parts: { k: string, n: number }[] }[]} */ groups, /** @type {number} */ base, /** @type {number|null} */ foes, /** @type {(parts: { k: string, n: number }[]) => void} */ go, bare = '', skill = 1) {
    const some = groups.filter((g) => L.total(g.parts) > 0), rows = /** @type {[string, () => void][]} */ ([]);
    for (let bits = bare ? 0 : 1; bits < 1 << some.length; bits++) {
      const chosen = some.filter((_, i) => bits & (1 << i)), parts = chosen.flatMap((g) => g.parts), n = base + L.total(parts);
      const name = chosen.map((g) => g.name).join(' + ') || bare;
      rows.push([!n ? name : foes == null ? t('dff.town.forceRow', '{name}: {n}', { name, n }) : t('dff.town.forceOdds', '{name}: {n} soldiers, {o} in 100 to win', { name, n, o: L.oddsOf(n, foes, skill) }), () => go(parts)]);
    }
    if (!rows.length) { o.say(t('dff.town.noForce', 'You have no soldiers near enough and no bandits.')); return; }
    list(lines, rows);
  }
  const soldiersFor = (/** @type {string} */ k, reach = L.MOVES_REACH) => ({ name: t('dff.town.gSoldiers', 'Your soldiers'), parts: mineNear(k, reach).map((/** @type {string} */ x) => part(x, 0.7)).filter((/** @type {any} */ p) => p.n > 0) });
  const bandits = () => ({ name: t('dff.town.gBandits', 'Bandits'), parts: band() });
  const coalition = (/** @type {string} */ target, /** @type {string[]} */ not = []) => ({ name: t('dff.town.gCoalition', 'Coalition'),
    parts: sworn().filter((/** @type {string} */ k) => k !== target && !not.includes(k) && !mine(k) && near(k, target)).map((/** @type {string} */ k) => part(k, 0.5 * more(k))).filter((/** @type {any} */ p) => p.n > 0) });

  /** The player's town marches: alone, or with bandits and the coalition. */
  function march(/** @type {string} */ k, /** @type {string} */ b) {
    const own = part(k, 0.7), q = place(b);
    if (own.n < 1) { o.say(t('dff.town.noMarch', '{town} has nobody to send, or nowhere to send them.', { town: nameOf(k) })); return; }
    forces([t('dff.town.withWhom', '{n} soldiers of {a} march on {b}, which has {d}. Who goes with them?', { n: own.n, a: nameOf(k), b: nameOf(b), d: men(b) }), ...c.crown().warLines(b)], [bandits(), coalition(b)], own.n, men(b), (parts) => {
      if (!addWar({ a: k, b, day: today() + L.MARCH_DAYS, n: own.n, by: me(), name: o.name(), h: parts, m: edge(b, k) })) return;
      const claim = c.crown().just(b);
      c.crown().declare(b); take([own, ...parts]); offend(b); if (!claim) o.disgrace(q.region, -4); addRep(b, claim ? -5 : -15);
      for (const p of parts) if (!isBand(p.k)) addRep(p.k, -2);
      o.say(t('dff.town.marched', '{n} soldiers leave {a} for {b}.', { n: own.n + L.total(parts), a: nameOf(k), b: nameOf(b) }));
    }, t('dff.town.nobodyElse', 'Nobody else'), edge(b, k));
  }
  /** Soldiers for another town: against those who march on it, or into its garrison. */
  function sendHelp(/** @type {string} */ k) {
    const war = S().wars.find((/** @type {any} */ w) => w.b === k);
    if (war) {
      forces([t('dff.town.helpWar', '{n} soldiers of {a} march on {b}. Whom do you send?', { n: war.n + L.total(war.h), a: nameOf(war.a), b: nameOf(k) })], [soldiersFor(k), bandits()], 0, null, (parts) => {
        if (!S().wars.includes(war)) return;
        take(parts); war.g = [...(war.g ?? []), ...parts]; war.gm = me(); c.tellWar(war); addRep(k, 10); c.crown().earn(c.house().person(k), 10, 5);
        o.say(t('dff.town.helpSent', '{n} go to the help of {town}. Be there to lead them.', { n: L.total(parts), town: nameOf(k) }));
      });
      return;
    }
    const p = place(k), room = L.menMost(p, c.laws(k), rec(k)) - men(k);
    if (room <= 0) { o.say(t('dff.town.noNeed', '{town} has a full garrison and no war. It needs no soldiers.', { town: p.name })); return; }
    const from = mineNear(k).find((/** @type {string} */ x) => men(x) > 1);
    if (!from) { o.say(t('dff.town.noForce', 'You have no soldiers near enough and no bandits.')); return; }
    const n = Math.min(room, Math.floor(men(from) * 0.5));
    list([t('dff.town.lendAsk', '{town} is {r} soldiers short.', { town: p.name, r: room })], [[t('dff.town.lendRow', 'Send {n} soldiers of {from} to stay', { n, from: nameOf(from) }), () => {
      take([{ k: from, n }]); c.home(k, n); tell(k); addRep(k, Math.min(15, 5 + n)); c.crown().earn(c.house().person(k), Math.min(15, 4 + n), 4); c.sent?.(k, n);
      o.say(t('dff.town.lent', '{n} soldiers join the garrison of {town}. It will not forget.', { n, town: p.name }));
    }]]);
  }
  /** An ally's soldiers, for a war of the player's own. */
  function askHelp(/** @type {string} */ k) {
    if (tie(k)?.u != null) { o.say(t('dff.town.askedLately', '{town} has sent you soldiers lately. Ask again in {d} days.', { town: nameOf(k), d: Math.max(1, ASK_REST - (today() - tie(k).u)) })); return; }
    const wars = S().wars.filter((/** @type {any} */ w) => (mine(w.b) || w.by === me() || w.hm === me()) && w.a !== k && w.b !== k && near(k, w.b)), give = part(k, 0.5);
    if (!wars.length) { o.say(t('dff.town.noWar', 'You have no war near {town} for its soldiers to join. Plan a march first.', { town: nameOf(k) })); return; }
    if (give.n < 1) { o.say(t('dff.town.noneToSend', '{town} has nobody to send.', { town: nameOf(k) })); return; }
    list([t('dff.town.askHead', '{town} offers {n} soldiers.', { town: nameOf(k), n: give.n })], wars.slice(0, 6).map((/** @type {any} */ w) => [mine(w.b) ? t('dff.town.askDefend', 'To defend {town}', { town: nameOf(w.b) }) : t('dff.town.askAttack', 'To attack {town}', { town: nameOf(w.b) }), () => {
      if (!S().wars.includes(w)) return;
      const side = mine(w.b) ? 'g' : 'h';
      take([give]); w[side] = [...(w[side] ?? []), give]; c.tellWar(w); tie_(k).u = today(); addRep(k, -3);
      o.say(t('dff.town.askDone', '{n} soldiers of {a} are on their way to {b}.', { n: give.n, a: nameOf(k), b: nameOf(w.b) }));
    }]));
  }
  /** Another town's conquest, with the player's help: the town taken is theirs. */
  function helpConquer(/** @type {string} */ k) {
    const p = place(k), on = S().wars.find((/** @type {any} */ w) => w.a === k && !w.by && !mine(w.b));
    const join = (/** @type {string} */ b, /** @type {any} */ war) => {
      const base = war ? war.n + L.total(war.h) : part(k, 0.7).n;
      if (base < 1) { o.say(t('dff.town.noneToSend', '{town} has nobody to send.', { town: p.name })); return; }
      forces([t('dff.town.conquerAsk', '{a} sends {n} soldiers against {b}, which has {d}. What do you add?', { a: p.name, n: base, b: nameOf(b), d: men(b) })], [soldiersFor(b), bandits()], base, men(b) + L.total(war?.g), (parts) => {
        if (war) { if (!S().wars.includes(war)) return; war.h = [...(war.h ?? []), ...parts]; war.hm = me(); c.tellWar(war); }
        else { if (!addWar({ a: k, b, day: today() + L.MARCH_DAYS, n: base, hm: me(), h: parts })) return; spend(k, base); tell(k); }
        take(parts); offend(b); addRep(b, -15); addRep(k, 8); c.crown().earn(c.house().person(k), 12, 5); o.disgrace(p.region, -3);
        o.say(t('dff.town.conquerDone', '{a} marches on {b}. Be there to lead the attack.', { a: p.name, b: nameOf(b) }));
      }, t('dff.town.onlyMe', 'Nothing but myself'));
    };
    if (on) { join(on.b, on); return; }
    const to = L.reachOf(p, inRegion(p.region)).map(L.keyOf).filter((/** @type {string} */ b) => !mine(b) && !ally(b) && !friendLord(b) && rec(b)?.own !== k && !S().wars.some((/** @type {any} */ w) => w.b === b)).slice(0, 7);
    if (!to.length) { o.say(t('dff.town.noTarget', '{town} has nobody near to conquer.', { town: p.name })); return; }
    list([t('dff.town.conquerWho', 'Whom shall {town} conquer? What falls is ruled by {town}.', { town: p.name })], to.map((b) => [t('dff.town.targetRow', '{town}: {n} soldiers ({s})', { town: nameOf(b), n: men(b), s: word(b) }), () => join(b, null)]));
  }
  function talk(/** @type {string} */ k) {
    const p = place(k), kind = L.kindOf(p), x = tie(k), s = stance(k), rows = /** @type {[string, () => void][]} */ ([]), friendly = s === 'ally' || (s === 'neutral' && rep(k) >= 20);
    const home = mineNear(k)[0], fee = Math.round(kind.fee / 4);
    if (enemy(k)) rows.push([t('dff.town.peace', 'Buy peace ({g} gold)', { g: Math.round(kind.fee / 2) }), () => {
      if (S().wars.some((/** @type {any} */ w) => w.b === k && (w.by === me() || w.hm === me()))) { o.say(t('dff.town.peaceMarch', 'Your soldiers are already on the march there.')); return; }
      if (!o.pay(Math.round(kind.fee / 2))) { poor(); return; }
      c.callOff(k); c.crown().makePeace(c.crown().root(k)); const y = tie_(k); delete y.e; tidy(k);
      if (rep(k) < -10) c.setRep(k, Math.min(-10, rep(k) + 40));
      news(t('dff.town.peaceMade', 'There is peace between you and {town}.', { town: p.name }), true);
    }]);
    else {
      if (x?.tr) rows.push([t('dff.town.endTrade', 'Close the trade route'), () => { delete tie_(k).tr; tidy(k); o.say(t('dff.town.tradeShut', 'The carts to {town} stop.', { town: p.name })); }]);
      else rows.push([home ? t('dff.town.openTrade', 'Open a trade route ({g} gold, {i} a day)', { g: kind.gift * 2, i: L.routeGold(place(home), rec(home), p, rec(k), !!x?.a) }) : t('dff.town.openTradeNo', 'Open a trade route (needs a town of yours near)'), () => {
        const from = mineNear(k).find((/** @type {string} */ a) => Object.values(S().ties).filter((/** @type {any} */ y) => y.tr?.from === a).length < L.ROUTES_MOST);
        if (!mineNear(k).length) { o.say(t('dff.town.tradeLord', 'Trade needs a town of your own within reach of {town}.', { town: p.name })); return; }
        if (!from) { o.say(t('dff.town.tradeFull', 'Your towns near here have {n} trade routes each, and carts for no more.', { n: L.ROUTES_MOST })); return; }
        if (rep(k) < 0) { o.say(t('dff.town.tradeNo', '{town} will not trade with you. Better your name there first.', { town: p.name })); return; }
        if (!o.pay(kind.gift * 2)) { poor(); return; }
        tie_(k).tr = { from, x: 0 };
        news(t('dff.town.tradeOpen', 'Carts now run between {a} and {b}. The gold goes to the treasury of {a}.', { a: nameOf(from), b: p.name }), true);
      }]);
      if (x?.a) {
        rows.push([t('dff.town.ask', 'Ask for soldiers'), () => askHelp(k)]);
        if (S().coal.includes(k)) rows.push([t('dff.town.unswear', 'Release from the coalition'), () => { S().coal = S().coal.filter((/** @type {string} */ y) => y !== k); o.say(t('dff.town.unsworn', '{town} leaves your coalition, and stays your ally.', { town: p.name })); }]);
        else rows.push([t('dff.town.swear', 'Call into your coalition'), () => swear(k)]);
      } else if (!friendLord(k)) rows.push([t('dff.town.offerAlly', 'Offer an alliance ({g} gold, {o} in 100)', { g: fee, o: allyOdds(k) }), () => {
        if (!myTowns().length) { o.say(t('dff.town.allyLord', 'Only a lord makes alliances. Win a town of your own first.')); return; }
        if (rep(k) < 10) { o.say(t('dff.town.allyName', '{town} asks for a good name there (10). Yours is {n}.', { town: p.name, n: Math.round(rep(k)) })); return; }
        if (!once(k, 'ally')) return;
        if (!o.pay(fee)) { poor(); return; }
        doing(k, 'ally');
        if (c.roll() * 100 < allyOdds(k)) { tie_(k).a = 1; addRep(k, 5); news(t('dff.town.allied', '{town} is now your ally.', { town: p.name }), true); }
        else o.say(t('dff.town.allyNo', 'The lord of {town} takes the gift and thinks it over. Try again tomorrow.', { town: p.name }));
      }]);
      rows.push([t('dff.town.send', 'Send soldiers to help it'), () => sendHelp(k)]);
      if (friendly && !friendLord(k)) rows.push([t('dff.town.conquer', 'Help it conquer another town'), () => helpConquer(k)]);
      if (x?.a) rows.push([t('dff.town.endAlly', 'End the alliance'), () => { const y = tie_(k); delete y.a; tidy(k); S().coal = S().coal.filter((/** @type {string} */ z) => z !== k); addRep(k, -15); c.crown().earn(c.house().person(k), 0, -20); news(t('dff.town.allyLeft', '{town} is your ally no more.', { town: p.name }), true); }]);
    }
    rows.push(...c.house().rowsFor(k));
    list([t('dff.town.talkHead', '{town}: {s}', { town: p.name, s: word(k) }), t('dff.town.talkRep', 'Your name there: {n}. Soldiers: {m}.', { n: Math.round(rep(k)), m: men(k) }), ...c.crown().linesFor(k),
      ...S().wars.filter((/** @type {any} */ w) => w.b === k || w.a === k).slice(0, 2).map((/** @type {any} */ w) => t('dff.town.talkWar', '{a} marches on {b}: {n} soldiers.', { a: nameOf(w.a), b: nameOf(w.b), n: w.n + L.total(w.h) }))], rows);
  }
  function swear(/** @type {string} */ k) {
    if (S().coal.length >= L.COALITION_MOST) { o.say(t('dff.town.coalFull', 'Your coalition has {n} towns, and room for no more.', { n: L.COALITION_MOST })); return; }
    if (rep(k) < 30) { o.say(t('dff.town.coalName', '{town} asks for a better name there (30) before it swears. Yours is {n}.', { town: nameOf(k), n: Math.round(rep(k)) })); return; }
    S().coal.push(k);
    news(t('dff.town.coalIn', '{town} swears to your coalition. Its soldiers march with yours and come to your defence.', { town: nameOf(k) }), true);
  }
  function coalitionPage() {
    const all = S().coal, could = Object.keys(S().ties).filter((k) => ally(k) && !all.includes(k));
    list([all.length ? t('dff.town.coalHead', 'Your coalition: {n} sworn, {m} soldiers.', { n: all.length, m: all.reduce((/** @type {number} */ s, /** @type {string} */ k) => s + men(k), 0) }) : t('dff.town.coalNone', 'You have no coalition. Call your allies together to found one.'),
      ...all.map((/** @type {string} */ k) => `${nameOf(k)}: ${men(k)}`), t('dff.town.coalHow', 'Sworn towns defend each other and yours, and can march with you.')], [
      ...could.slice(0, 7).map((k) => /** @type {[string, () => void]} */ ([t('dff.town.coalCall', 'Call {town}', { town: nameOf(k) }), () => swear(k)])),
      ...(all.length ? [/** @type {[string, () => void]} */ ([t('dff.town.coalEnd', 'Disband it'), () => { S().coal = []; news(t('dff.town.coalEnded', 'Your coalition is no more.'), true); }])] : []),
    ]);
  }
  /** Every settlement the player may treat with, those that matter first. @returns {string[]} */
  function known() {
    const from = [...myTowns(), ...(c.at() ? [c.at()] : [])], seen = new Set(from.filter(mine));
    const all = /** @type {string[]} */ ([]);
    for (const f of from) for (const q of [place(f), ...L.reachOf(place(f), inRegion(place(f).region))]) { const k = L.keyOf(q); if (!seen.has(k)) { seen.add(k); all.push(k); } }
    for (const k of Object.keys(S().ties)) if (!seen.has(k) && place(k)) { seen.add(k); all.push(k); }
    const rank = /** @type {Record<string, number>} */ ({ enemy: 0, ally: 1, hostile: 2, neutral: 3 }), order = new Map(all.map((k) => [k, rank[stance(k)] - (tie(k)?.tr ? 0.5 : 0)]));
    return all.sort((a, b) => /** @type {number} */ (order.get(a)) - /** @type {number} */ (order.get(b)));
  }
  /** The settlements round the player's own (or round where they stand), those that matter first; eight to a page. */
  function neighbours(page = 0) {
    const all = known();
    if (!all.length) { o.say(t('dff.town.noNear', 'Stand in a settlement, or rule one, to treat with its neighbours.')); return; }
    const show = all.slice(page * 8, page * 8 + 8);
    list([t('dff.town.nearHead', 'Whom do you send word to?')], [...show.map((k) => /** @type {[string, () => void]} */ ([`${nameOf(k)} (${word(k)})`, () => talk(k)])),
      ...(all.length > 8 ? [/** @type {[string, () => void]} */ ([t('dff.town.more', 'More'), () => neighbours((page + 1) * 8 >= all.length ? 0 : page + 1)])] : [])]);
  }
  function bandPage() {
    const b = S().band, room = L.banditsMost(o.level()) - b.n, away = L.total(S().wars.flatMap((/** @type {any} */ w) => [...(w.h ?? []), ...(w.g ?? [])]).filter((/** @type {any} */ p) => p.k === bandKey()));
    const free = room - away, rows = /** @type {[string, () => void][]} */ ([]);
    for (const n of [...new Set([1, 5, free])].filter((x) => x > 0 && x <= free)) rows.push([t('dff.town.bandHire', 'Hire {n} for {g} gold', { n, g: n * L.BANDIT_PRICE }), () => {
      if (!o.pay(n * L.BANDIT_PRICE)) { poor(); return; }
      S().band.n += n; o.say(t('dff.town.bandHired', '{n} bandits take your gold and wait for your word.', { n }));
    }]);
    if (b.n) {
      rows.push([t('dff.town.bandRaid', 'Send them to rob a settlement'), raid]);
      rows.push([t('dff.town.bandEnd', 'Send them away'), () => { S().band.n = 0; o.say(t('dff.town.bandGone', 'Your bandits scatter.')); }]);
    }
    list([t('dff.town.bandHead', 'Bandits in your pay: {n} of {m}. They cost {g} gold a day.', { n: b.n, m: L.banditsMost(o.level()), g: b.n * L.BANDIT_KEEP }),
      ...(away ? [t('dff.town.bandAway', '{n} more are out fighting.', { n: away })] : []), t('dff.town.bandHow', 'They fight beside you in attacks and defences, and on marches.')], rows);
  }
  function raid() {
    const from = c.at() ?? myTowns()[0], p = from && place(from);
    const to = p ? [p, ...L.reachOf(p, inRegion(p.region))].map(L.keyOf).filter((k) => !mine(k) && !ally(k) && !friendLord(k)).slice(0, 8) : [];
    if (!to.length) { o.say(t('dff.town.raidNone', 'There is nobody near to rob.')); return; }
    const n = S().band.n;
    list([t('dff.town.raidAsk', '{n} bandits rob by night. They may be beaten, and they may talk.', { n })], to.map((k) => [t('dff.town.raidRow', '{town}: {m} soldiers, {o} in 100', { town: nameOf(k), m: men(k), o: L.oddsOf(n, Math.ceil(men(k) * 0.5)) }), () => {
      if (!once(k, 'raid')) return;
      doing(k, 'raid');
      const q = place(k), out = L.reckon(n, Math.ceil(men(k) * 0.5), Math.floor(c.roll() * 1e9)), gold = Math.round(L.incomeOf(q, null, today()) * 3 + L.kindOf(q).gift * 0.5), told = c.roll() * 100 < (out.win ? 35 : 70);
      S().band.n = out.n; spend(k, Math.min(men(k), out.win ? Math.ceil(n * 0.2) : 1)); tell(k);
      if (out.win) o.give(gold);
      if (told) { addRep(k, -25); offend(k); o.disgrace(q.region, -4); }
      news((out.win ? t('dff.town.raidWon', 'Your bandits bring {g} gold from {town}. {n} came back.', { g: gold, town: q.name, n: out.n }) : t('dff.town.raidLost', '{town} has beaten your bandits. {n} came back.', { town: q.name, n: out.n }))
        + (told ? ` ${t('dff.town.raidTold', 'One was caught and named you.')}` : ''), true);
    }]));
  }
  return { stance, word, words: WORDS, ally, enemy, tie, offend, forget, trade, day, rally, take, band, bandKey, isBand, soldiersFor, march, talk, neighbours, known, sworn, mineNear, coalitionPage, bandPage, forces };
}
