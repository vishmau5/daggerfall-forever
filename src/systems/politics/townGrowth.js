// @ts-check
// TOWN POLITICS, THE GROWTH OF A SETTLEMENT (Daggerfall Ultimate): what each one knows and studies (its tech tree), the four factions that
// stand in it, and recruiting spoiled by spies. growthLaw.js holds the rules; townPolitics.js owns the records and lends what this needs.
import { t } from '../textManager.js';
import { mix } from '../cityEvents/cityEventLaw.js';
import * as L from './townLaw.js';
import * as G from './growthLaw.js';
import * as V from './villageLaw.js';

/** @param {any} c what townPolitics.js lends */
export function createGrowth(c) {
  const { o, place, nameOf, today, mine, myTowns, men, rec, open_, laws, addRep, tell, news, poor, once, doing, spend, days_ } = c;
  const NAME = (/** @type {string} */ x) => /** @type {any} */ ({ drillbook: t('dff.town.tcDrill', 'Drill book'), steel: t('dff.town.tcSteel', 'Good steel'), walls: t('dff.town.tcWalls', 'Stone walls'), siege: t('dff.town.tcSiege', 'Siege craft'),
    fields: t('dff.town.tcFields', 'Three fields'), roads: t('dff.town.tcRoads', 'Paved roads'), charter: t('dff.town.tcCharter', 'Market charter'), guildhall: t('dff.town.tcGuild', 'Guild hall'),
    couriers: t('dff.town.tcCouriers', 'Couriers'), healers: t('dff.town.tcHealers', 'Healers'), watch: t('dff.town.tcWatch', 'Secret watch'), academy: t('dff.town.tcAcademy', 'Academy') })[x];
  const IS = (/** @type {string} */ x) => /** @type {any} */ ({ drillbook: t('dff.town.tiDrill', 'Soldiers fight a little better.'), steel: t('dff.town.tiSteel', 'Soldiers fight better.'), walls: t('dff.town.tiWalls', 'Much harder to take.'), siege: t('dff.town.tiSiege', 'Its soldiers take towns much more easily.'),
    fields: t('dff.town.tiFields', 'A fifth more wood, fruit and ore.'), roads: t('dff.town.tiRoads', 'A quarter more from trade routes.'), charter: t('dff.town.tiCharter', '12 in 100 more tax.'), guildhall: t('dff.town.tiGuild', '10 in 100 more tax, and a fifth more goods.'),
    couriers: t('dff.town.tiCouriers', 'Everything after is learnt sooner.'), healers: t('dff.town.tiHealers', 'Twice as many settlers, and one in ten fallen soldiers lives.'), watch: t('dff.town.tiWatch', 'Plots against you fail more often.'), academy: t('dff.town.tiAcademy', 'Learns much faster, and the people are proud.') })[x];
  const BRANCH = () => ({ war: t('dff.town.tbWar', 'War'), trade: t('dff.town.tbTrade', 'Trade'), rule: t('dff.town.tbRule', 'Rule') });
  const WHO = () => ({ nobles: t('dff.town.faNobles', 'Nobles'), merchants: t('dff.town.faMerchants', 'Merchants'), temple: t('dff.town.faTemple', 'Temple'), commons: t('dff.town.faCommons', 'Commons') });
  const have = (/** @type {string} */ k) => G.techsOf(/** @type {L.Place} */ (place(k)), rec(k), today());
  const does = (/** @type {string} */ k, /** @type {string} */ what) => (place(k) ? G.techDoes(have(k), what) : 0);
  const mood = (/** @type {string} */ k) => G.moodOf(rec(k), laws(k), V.taxRate(laws(k)));
  /** What its factions give a player's town. */
  const gives = (/** @type {string} */ k) => (rec(k)?.l?.me ? G.factionsGive(mood(k), G.powersOf(/** @type {L.Place} */ (place(k)))) : { edge: 0, tax: 0, rep: 0, goods: 0 });
  const spoiled = (/** @type {string} */ k) => (rec(k)?.nr ?? 0) > today();
  const guard = () => Math.min(20, myTowns().reduce((/** @type {number} */ s, /** @type {string} */ k) => Math.max(s, does(k, 'guard')), 0));

  function study(/** @type {string} */ k, /** @type {string} */ id) {
    const p = /** @type {L.Place} */ (place(k)), r = open_(k), known = have(k), gold = G.techGold(id, p);
    if (r.tq) { o.say(t('dff.town.tcBusy', '{town} studies {what} already. One thing at a time.', { town: p.name, what: NAME(r.tq.id) })); return; }
    if (G.techState(known, id) !== 'open') return;
    if (!o.pay(gold)) { poor(); return; }
    r.tc = { ...known }; r.tq = { id, day: today() + G.techDays(id, known) }; tell(k);
    o.say(t('dff.town.tcBegun', '{town} begins to study {what}.', { town: p.name, what: NAME(id) }));
  }
  /** One day over a town: what is learnt, the spies gone, and in the player's own what its factions do. */
  function day(/** @type {string} */ k, /** @type {L.Place} */ p, /** @type {any} */ r, /** @type {number} */ d) {
    if (r.nr != null && r.nr <= d) delete r.nr;
    if (r.tq && d >= r.tq.day) { const id = r.tq.id; r.tc = { ...G.techsOf(p, r, d), [id]: 1 }; delete r.tq; if (r.l?.me && mine(k)) news(t('dff.town.tcDone', '{town} has learnt: {what}. {is}', { town: p.name, what: NAME(id), is: IS(id) }), true, d); tell(k); }
    if (r.fa) { for (const f of Object.keys(r.fa)) { r.fa[f] -= Math.sign(r.fa[f]) * 0.5; if (Math.abs(r.fa[f]) < 0.5) delete r.fa[f]; } if (!Object.keys(r.fa).length) delete r.fa; }
    if (!mine(k)) return;
    addRep(k, gives(k).rep + does(k, 'glad'));
    const m = mood(k), angry = G.FACTIONS.filter((f) => m[f] <= G.ANGRY).sort((a, b) => m[a] - m[b])[0];
    if (!angry || mix(mix(L.seedOf(p), d), 0xfa2) % 100 >= 5) return;
    if (angry === 'nobles') { const n = Math.ceil(men(k) * 0.15); if (!men(k)) return; spend(k, n); news(t('dff.town.faOutNobles', 'The nobles of {town} have called {n} soldiers home. They want lower taxes, and no votes.', { town: p.name, n }), true, d); }
    else if (angry === 'merchants') { const n = Math.floor((r.g ?? 0) * 0.3); r.g = (r.g ?? 0) - n; news(t('dff.town.faOutMerch', 'The merchants of {town} have shut their shops and kept back {g} gold. They want lower taxes, and no curfew.', { town: p.name, g: n }), true, d); }
    else if (angry === 'temple') { addRep(k, -8); news(t('dff.town.faOutTemple', 'The temple of {town} preaches against you.', { town: p.name }), true, d); }
    else { const n = Math.ceil(L.folkNow(p, r) * 0.05); r.v = Math.max(0, L.folkNow(p, r) - n); r.vf = (r.vf ?? 0) + n; addRep(k, -4); news(t('dff.town.faOutCommons', '{n} of the common people of {town} have packed up and gone. They want lower taxes, and no levy.', { town: p.name, n }), true, d); }
    tell(k);
  }
  const move = (/** @type {string} */ k, /** @type {string} */ f, /** @type {number} */ n) => { const r = open_(k), fa = (r.fa ??= {}); fa[f] = L.clamp((fa[f] ?? 0) + n, -50, 50); };
  /** A faction of the player's town given its wish: it is glad of it, and the others are a little less. */
  function favour(/** @type {string} */ k, /** @type {string} */ f) {
    const p = /** @type {L.Place} */ (place(k)), g = L.kindOf(p).gift * 2;
    if (!once(k, `fa ${f}`)) return;
    if (!o.pay(g)) { poor(); return; }
    doing(k, `fa ${f}`);
    for (const x of G.FACTIONS) move(k, x, x === f ? 15 : -3);
    tell(k); o.say(t('dff.town.faPleased', 'The {who} of {town} are pleased with you. The rest have noticed.', { who: /** @type {any} */ (WHO())[f].toLowerCase(), town: p.name }));
  }
  /** What a faction is asked for: it does it, and likes it little. */
  function demand(/** @type {string} */ k, /** @type {string} */ f) {
    const p = /** @type {L.Place} */ (place(k)), r = open_(k), m = mood(k)[f], power = G.powersOf(p)[f];
    if (m < 40) { o.say(t('dff.town.faNo', 'The {who} are in no mood to give you anything (40). They stand at {n}.', { who: /** @type {any} */ (WHO())[f].toLowerCase(), n: m })); return; }
    if (!once(k, 'demand')) return;
    let said = '';
    if (f === 'nobles') { const n = Math.min(L.menMost(p, laws(k), r) - men(k), Math.ceil(L.menOf(p) * power / 150)); if (n <= 0) { o.say(t('dff.town.full', '{town} has all the soldiers it can keep.', { town: p.name })); return; } c.raw(k, n); c.home(k, n); said = t('dff.town.faGotMen', 'The nobles send you {n} of their own soldiers.', { n }); }
    else if (f === 'merchants') { const g = Math.round(L.kindOf(p).fee * power / 100); o.give(g); said = t('dff.town.faGotGold', 'The merchants pay you {g} gold.', { g }); }
    else if (f === 'temple') { addRep(k, 8); said = t('dff.town.faGotWord', 'The temple blesses your rule, and the people listen.'); }
    else { const st = (r.st ??= { wood: 0, fruit: 0, ore: 0 }), n = Math.round(L.folkNow(p, r) * power / 250); for (const g of V.GOODS) st[g] = (st[g] ?? 0) + n; said = t('dff.town.faGotGoods', 'The commons give a day to fill your store: {n} of each good.', { n }); }
    doing(k, 'demand'); move(k, f, -20); tell(k); o.say(said);
  }
  function hunt(/** @type {string} */ k) {
    const g = L.kindOf(/** @type {L.Place} */ (place(k))).gift * 2;
    if (!o.pay(g)) { poor(); return; }
    delete open_(k).nr; tell(k); news(t('dff.town.nrFound', 'The spies who spoiled the recruiting of {town} are found, and gone.', { town: nameOf(k) }), true);
  }
  const huntRow = (/** @type {string} */ k) => ({ label: t('dff.town.nrHunt', 'Hunt the spies who spoil recruiting ({g} gold)', { g: L.kindOf(place(k)).gift * 2 }), kind: 'main', act: () => hunt(k) });
  const spoiledLine = (/** @type {string} */ k) => t('dff.town.nrNow', 'Spies spoil the recruiting here for {d} more days. Nobody will take up arms.', { d: (rec(k)?.nr ?? 0) - today() });

  function techView(/** @type {string} */ k) {
    const p = /** @type {L.Place} */ (place(k)), r = rec(k), known = have(k), own = mine(k), blocks = /** @type {any[]} */ ([]), n = G.TECHS.filter((x) => known[x]).length;
    blocks.push({ type: 'stats', wide: true, items: [{ label: t('dff.town.tcKnown', 'What {town} knows', { town: p.name }), value: n, max: G.TECHS.length, ink: '#5c86b0' }] });
    blocks.push({ type: 'text', wide: true, lines: [r?.tq ? t('dff.town.tcNow', 'Studying now: {what}, ready {when}.', { what: NAME(r.tq.id), when: days_(r.tq.day - today()) }) : own ? t('dff.town.tcIdle', 'Nothing is studied now. Choose the next step of any branch.') : t('dff.town.tcTheirs', 'Only its lord chooses what it studies.')] });
    for (const b of /** @type {const} */ (['war', 'trade', 'rule'])) blocks.push({ type: 'group', items: [{ type: 'rows', h: BRANCH()[b], items: G.BRANCHES[b].map((id, i) => { const s = G.techState(known, id); return { stance: s === 'known' ? 'ally' : r?.tq?.id === id ? 'mine' : s === 'open' ? 'neutral' : 'hostile', name: `${i + 1}. ${NAME(id)}`, meta: s === 'known' ? t('dff.town.tcHas', 'known') : r?.tq?.id === id ? t('dff.town.tcStudied', 'being studied') : s === 'open' ? t('dff.town.tcOpen', 'next') : t('dff.town.tcShut', 'later') }; }) },
      ...(() => { const id = G.BRANCHES[b].find((x) => !known[x]); if (!id) return [{ type: 'text', lines: [t('dff.town.tcAll', 'All of it is known here.')] }]; return [{ type: 'text', lines: [`${NAME(id)}: ${IS(id)}`] }, ...(own && !r?.tq ? [{ type: 'acts', items: [{ label: t('dff.town.tcStudy', 'Study {what} ({g} gold, {d} days)', { what: NAME(id), g: G.techGold(id, p), d: G.techDays(id, known) }), kind: 'main', act: () => study(k, id) }] }] : [])]; })()] });
    return blocks;
  }
  function factionView(/** @type {string} */ k) {
    const p = /** @type {L.Place} */ (place(k)), own = mine(k), m = mood(k), power = G.powersOf(p), blocks = /** @type {any[]} */ ([]), at = V.taxRate(laws(k));
    const WANTS = () => ({ nobles: t('dff.town.fwNobles', 'Want a levy, no votes, and swords worn in the street. Glad, your soldiers here fight better.'), merchants: t('dff.town.fwMerch', 'Want low taxes and no curfew. Glad, they pay more tax.'), temple: t('dff.town.fwTemple', 'Want quiet nights and no levy. Glad, your name here grows.'), commons: t('dff.town.fwCommons', 'Want low taxes, a vote and no levy. Glad, they bring in more goods.') });
    const word = (/** @type {number} */ n) => (n >= G.GLAD ? t('dff.town.fmGlad', 'glad') : n <= G.ANGRY ? t('dff.town.fmAngry', 'angry') : t('dff.town.fmQuiet', 'quiet'));
    blocks.push({ type: 'text', wide: true, lines: [own ? t('dff.town.faHow', 'From {a} a faction helps you. At {b} or under it works against you. Your laws and the tax ({t}%) decide most of it.', { a: G.GLAD, b: G.ANGRY, t: at }) : t('dff.town.faTheirs', 'These are the powers inside {town}. Win one over, and it speaks for you.', { town: p.name })] });
    for (const f of G.FACTIONS) blocks.push({ type: 'group', items: [{ type: 'stats', h: /** @type {any} */ (WHO())[f], items: [{ label: t('dff.town.faPower', 'Power here'), value: power[f], max: 100, text: `${power[f]}%`, ink: '#5c86b0' }, { label: t('dff.town.faMood', 'Mood: {word}', { word: word(m[f]) }), value: m[f], max: 100, ink: m[f] >= G.GLAD ? '#46b85c' : m[f] <= G.ANGRY ? '#e24040' : '#c9a24a' }] },
      { type: 'text', lines: [/** @type {any} */ (WANTS())[f]] }, { type: 'acts', items: own ? [{ label: t('dff.town.faGive', 'Grant them a favour ({g} gold)', { g: L.kindOf(p).gift * 2 }), act: () => favour(k, f) }, { label: /** @type {any} */ ({ nobles: t('dff.town.fdNobles', 'Ask for soldiers'), merchants: t('dff.town.fdMerch', 'Ask for gold'), temple: t('dff.town.fdTemple', 'Ask for a blessing'), commons: t('dff.town.fdCommons', 'Ask for goods') })[f], act: () => demand(k, f) }]
        : [{ label: t('dff.town.faCourt', 'Win them over ({g} gold)', { g: L.kindOf(p).gift }), act: () => court(k, f) }] }] });
    return blocks;
  }
  /** A faction of somebody else's town: its word is worth what it counts for there. */
  function court(/** @type {string} */ k, /** @type {string} */ f) {
    const p = /** @type {L.Place} */ (place(k));
    if (!once(k, 'court')) return;
    if (!o.pay(L.kindOf(p).gift)) { poor(); return; }
    const n = 2 + Math.round(G.powersOf(p)[f] / 10);
    doing(k, 'court'); addRep(k, n); c.votes(k, n);
    o.say(t('dff.town.faCourted', 'The {who} of {town} speak well of you. Your name here: +{n}.', { who: /** @type {any} */ (WHO())[f].toLowerCase(), town: p.name, n }));
  }
  return { have, does, mood, gives, spoiled, guard, study, day, favour, demand, hunt, huntRow, spoiledLine, techView, factionView, name: NAME,
    /** Of 100, what a settlement's learning is worth to its soldiers. */
    edge: (/** @type {string} */ k, /** @type {boolean} */ attacking) => does(k, 'edge') + does(k, attacking ? 'take' : 'hold') };
}
