// @ts-check
// THE SQUAD (Daggerfall Ultimate): the player's followers as people of their own - hired in the towns, paid, trained by what they do, armed out of the
// player's pack, and set to work while they are not at the player's side - and the page of who is on the roads near by. squadLaw.js holds the rules;
// systems/creator/creatorDesk.js keeps the followers and stands them; scenes/roadBandsHost.js and the living roads say who is about.
import { t } from '../textManager.js';
import { registerModSaveData } from '../modSaveData.js';
import * as Q from './squadLaw.js';

export const SQUAD_VENDOR = 'dff-squad';
const clean = (/** @type {any} */ d) => ({ day: Number.isFinite(d?.day) ? d.day : -1, gold: Math.max(0, Math.min(1e6, Math.round(Number(d?.gold) || 0))), meat: Math.max(0, Math.min(200, Math.round(Number(d?.meat) || 0))), hired: (Array.isArray(d?.hired) ? d.hired : []).filter((/** @type {any} */ x) => typeof x === 'string').slice(-60) });
let _s = clean(null);
registerModSaveData(SQUAD_VENDOR, { newSaveData: () => clean(null), getSaveData: () => ({ ..._s }), restoreSaveData: (/** @type {any} */ d) => { _s = clean(d); } });
export const squadRecord = () => _s;

export const skillWord = (/** @type {string} */ s) => ({ fight: t('dff.sq.fight', 'Fighting'), scout: t('dff.sq.scout', 'Scouting'), heal: t('dff.sq.heal', 'Healing'), craft: t('dff.sq.craft', 'Crafting'), trade: t('dff.sq.trade', 'Trading') }[s] ?? s);
export const jobWord = (/** @type {string|undefined} */ j) => ({ guard: t('dff.sq.jGuard', 'Guard my towns'), hunt: t('dff.sq.jHunt', 'Hunt for meat'), scout: t('dff.sq.jScout', 'Watch the roads'), heal: t('dff.sq.jHeal', 'Tend the wounded'), craft: t('dff.sq.jCraft', 'Mend my gear'), trade: t('dff.sq.jTrade', 'Trade for gold') }[j ?? ''] ?? t('dff.sq.jRest', 'Rest'));
export const traitWord = (/** @type {string} */ x) => ({ brave: t('dff.sq.tBrave', 'Brave'), loyal: t('dff.sq.tLoyal', 'Loyal: stays unpaid'), greedy: t('dff.sq.tGreedy', 'Greedy: costs more'), tough: t('dff.sq.tTough', 'Tough: more health'), quick: t('dff.sq.tQuick', 'Quick learner'), lucky: t('dff.sq.tLucky', 'Lucky'), gentle: t('dff.sq.tGentle', 'Gentle'), proud: t('dff.sq.tProud', 'Proud') }[x] ?? x);
const flat = (/** @type {ArrayLike<number>} */ a, /** @type {ArrayLike<number>} */ b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const WINDS = () => [t('dff.sq.n', 'north'), t('dff.sq.ne', 'north-east'), t('dff.sq.e', 'east'), t('dff.sq.se', 'south-east'), t('dff.sq.s', 'south'), t('dff.sq.sw', 'south-west'), t('dff.sq.w', 'west'), t('dff.sq.nw', 'north-west')];
export const wayTo = (/** @type {number} */ east, /** @type {number} */ north) => WINDS()[(Math.round(Math.atan2(east, north) / (Math.PI / 4)) + 8) % 8];

/**
 * `desk()` creatorDesk.js's `squad`; `town()` { k, name, size } where the player stands; `day()`, `level()`; `person(seed, female)` a name; `pay(n)`, `give(n)`, `gold()`;
 * `gear` { list(), take(it), give(it), name(it) }; `meat(n)` into the pack; `mend(share)` the player's worn things; `bodies()` those walking with the player; `me()` { feet, entity };
 * `foes()` the bodies about; `roads()` { list: [{ id, label, kind, east, north, n, mine }], track } ; `track(id|null)`; `wear(entity, weapon, armour)`; `window(ctrl)`, `say`, `roll`.
 * @param {any} o
 */
export function createSquadDesk(o) {
  const roll = o.roll ?? Math.random, S = () => _s, D = () => o.desk(), crew = () => /** @type {any[]} */ (D()?.crew() ?? []);
  let win = /** @type {any} */ (null), clock = 0, warned = new Map(), fallen = new WeakSet(), drank = new WeakMap(), mark = 0;
  const say = (/** @type {string} */ s) => { if (win && !win.done) win.say(s); else o.say(s); };
  const first = (/** @type {any} */ c) => String(c.name).split(' ')[0];
  const out = (/** @type {any} */ c) => c.st === 'with' || c.st === 'wait';

  // ---- hiring
  const offers = () => { const w = o.town(); return !w ? [] : Q.forHire(w.k, Math.floor(o.day() / 7), w.size, o.level()).filter((x) => !S().hired.includes(x.id)).map((x) => ({ ...x, name: o.person(x.seed, x.g === 1), town: w.name })); };
  function hire(/** @type {any} */ x) {
    if (o.gold() < x.price) { say(t('dff.sq.poor', 'You need {n} gold to hire {name}.', { n: x.price, name: x.name })); return false; }
    const c = D().add({ name: x.name, c: x.c, g: x.g, p: x.seed, pow: 0, st: 'home', say: [], x: x.x, tr: x.tr, w: x.w, from: x.town, hid: x.id, j: Q.jobFor(x.x) });
    if (!c) return false;
    o.pay(x.price); S().hired.push(x.id); S().hired = S().hired.slice(-60);
    if (!D().call(c)) say(t('dff.sq.hiredHome', '{name} is hired, and waits at home for your call.', { name: c.name }));
    return true;
  }
  function dismiss(/** @type {any} */ c) { for (const it of [c.gw, ...(c.ga ?? [])]) if (it) o.gear.give(it); D().drop(c.i); say(t('dff.sq.gone', '{name} shakes your hand and goes.', { name: c.name })); }

  // ---- their arms
  function arm(/** @type {any} */ c, /** @type {any} */ it) {
    const got = o.gear.take(it);
    if (!got) return;
    if (got.group === 'Weapons') { if (c.gw) o.gear.give(c.gw); c.gw = got; }
    else { const same = (c.ga ??= []).findIndex((/** @type {any} */ a) => a.templateIndex === got.templateIndex); if (same >= 0) o.gear.give(c.ga.splice(same, 1)[0]); else if (c.ga.length >= 8) o.gear.give(c.ga.shift()); c.ga.push(got); }
    D().restand(c); say(t('dff.sq.takes', '{name} takes the {item}.', { name: first(c), item: o.gear.name(got) }));
  }
  function strip(/** @type {any} */ c) { for (const it of [c.gw, ...(c.ga ?? [])]) if (it) o.gear.give(it); delete c.gw; delete c.ga; D().restand(c); }
  /** A body stood for one of them: their mettle, and what the player gave them. */
  function stood(/** @type {any} */ c, /** @type {any} */ rec, fresh = false) {
    const e = rec?.entity; if (!e) return;
    const m = Q.mettle(c);
    if (fresh) { e.maxHealth = Math.max(5, Math.round(e.maxHealth * m.health)); e.health = e.maxHealth; }
    e.damageScale = (e.damageScale > 0 ? e.damageScale : 1) * m.blow;
    if (c.gw || c.ga?.length) o.wear(rec, c.gw ?? null, c.ga ?? []);
  }

  // ---- the days
  function turn(/** @type {number} */ day) {
    const s = S();
    if (s.day < 0 || day < s.day) { s.day = day; return; }
    if (day === s.day || !crew().length) { s.day = day; return; }
    const got = { gold: 0, meat: 0, mend: 0 }, off = [];
    for (let d = Math.max(s.day, day - 7); d < day; d++) for (const c of [...crew()]) {
      if (c.w > 0 && !off.includes(c)) {
        if (o.pay(c.w)) delete c.owe;
        else { c.owe = (c.owe ?? 0) + 1; if (c.owe >= Q.PATIENCE && c.tr !== 'loyal') { off.push(c); continue; } }
      }
      if (c.st !== 'home' || !c.j || c.j === 'rest') continue;
      const r = Q.dayOf(c, roll);
      got.gold += r.gold ?? 0; got.meat += r.meat ?? 0; got.mend += r.mend ?? 0;
      if (r.lost) o.say(t('dff.sq.robbed', '{name} was robbed on the road and comes home with nothing.', { name: c.name }));
      Q.train(c, Q.JOBS[c.j].s, 0.8);
    }
    s.day = day; s.gold += got.gold; s.meat = Math.min(200, s.meat + got.meat);
    if (got.mend > 0) o.mend(Math.min(0.5, got.mend));
    for (const c of off) { o.say(t('dff.sq.leaves', '{name} has not been paid for {n} days, and leaves you.', { name: c.name, n: Q.PATIENCE })); for (const it of [c.gw, ...(c.ga ?? [])]) if (it) o.gear.give(it); D().drop(c.i); }
    const owed = crew().filter((c) => c.owe > 0);
    if (owed.length) o.say(t('dff.sq.owed', '{names} went unpaid today. They will leave after {n} days.', { names: owed.map(first).join(', '), n: Q.PATIENCE }));
    if (got.gold || got.meat) o.say(t('dff.sq.brought', 'Your squad brought home {what}.', { what: [got.gold ? t('dff.sq.nGold', '{n} gold', { n: got.gold }) : '', got.meat ? t('dff.sq.nMeat', '{n} meat', { n: got.meat }) : ''].filter(Boolean).join(', ') }));
    D().changed();
  }

  // ---- at the player's side
  function field(/** @type {number} */ dt) {
    const mates = o.bodies().filter((/** @type {any} */ b) => b.c && b.rec?.entity && !b.rec.dead), me = o.me();
    if (!mates.length || !me) return;
    const foes = o.foes().filter((/** @type {any} */ f) => f.ai?.feet && f.entity?.team !== 'PlayerAlly' && f.ai.isHostile !== false), live = foes.filter((/** @type {any} */ f) => !f.dead && flat(f.ai.feet, me.feet) < 40);
    // what falls near them teaches them
    for (const f of foes) if (f.dead && !fallen.has(f)) { fallen.add(f); for (const { c, rec } of mates) if (flat(rec.ai.feet, f.ai.feet) < 25) { c.k = (c.k ?? 0) + (f.killedBy === 'player' ? 0 : 1 / mates.length); if (Q.train(c, 'fight', 0.6)) grew(c, 'fight'); } }
    for (const { c, rec } of mates) {
      const e = rec.entity, share = e.health / Math.max(1, e.maxHealth);
      if (!o.gambits?.(rec) && share < 0.3 && live.length && !(drank.get(rec) > mark)) { drank.set(rec, mark + 90); e.health = Math.min(e.maxHealth, Math.round(e.health + e.maxHealth * 0.35)); o.say(t('dff.sq.drinks', '{name} staggers back and drinks a potion.', { name: first(c) })); }
      if (!o.gambits?.(rec) && (Q.bestOf(Q.known(c).x) === 'heal' || c.x.heal > 25)) {   // a healer goes to whoever is worst hurt
        const hurt = [{ e: me.entity, at: me.feet, you: true }, ...mates.map((/** @type {any} */ b) => ({ e: b.rec.entity, at: b.rec.ai.feet, you: false }))].filter((x) => x.e.health > 0 && x.e.health < x.e.maxHealth * 0.7 && flat(x.at, rec.ai.feet) < 14).sort((a, b) => a.e.health / a.e.maxHealth - b.e.health / b.e.maxHealth)[0];
        if (hurt && !(c._healAt > mark)) { c._healAt = mark + 5; hurt.e.health = Math.min(hurt.e.maxHealth, Math.round(hurt.e.health + Q.healOf(c))); if (hurt.you && !(c._saidAt > mark)) { c._saidAt = mark + 60; o.say(t('dff.sq.heals', '{name}: "Hold still. I have you."', { name: first(c) })); } if (Q.train(c, 'heal', 0.15)) grew(c, 'heal'); }
      }
    }
    const eyes = mates.map((/** @type {any} */ b) => b.c).sort((/** @type {any} */ a, /** @type {any} */ b) => Q.known(b).x.scout - Q.known(a).x.scout)[0];   // the sharpest eyes speak
    if (eyes && !live.length) for (const x of o.roads().list) if (x.mine === 'foe' && Math.hypot(x.east, x.north) < Q.sightOf(eyes) && !(warned.get(x.id) > mark)) {
      warned.set(x.id, mark + 300); o.say(t('dff.sq.warns', '{name}: "{who} to the {way}. {n} of them."', { name: first(eyes), who: x.label, way: wayTo(x.east, x.north), n: x.n })); if (Q.train(eyes, 'scout', 0.8)) grew(eyes, 'scout'); break;
    }
  }
  const grew = (/** @type {any} */ c, /** @type {string} */ s) => { const n = Math.floor(c.x[s]); if (n % 5 === 0) o.say(t('dff.sq.grew', '{name} is better at {skill}: {n}.', { name: first(c), skill: skillWord(s).toLowerCase(), n })); };

  // ---- THE PAGE
  const act = (/** @type {string} */ label, /** @type {() => void} */ fn, kind = '') => ({ label, act: fn, kind });
  const bars = (/** @type {Record<string, number>} */ x) => ({ type: 'stats', items: Q.SKILLS.map((s) => ({ label: skillWord(s), value: Math.floor(x[s]), max: 100, text: String(Math.floor(x[s])) })) });
  const place = (/** @type {any} */ c) => ({ with: t('dff.sq.with', 'With you'), wait: t('dff.sq.wait', 'Waiting'), rest: t('dff.sq.down', 'Recovering') }[/** @type {string} */ (c.st)] ?? jobWord(c.j));
  const far = (/** @type {any} */ x) => { const m = Math.hypot(x.east, x.north); return m < 950 ? t('dff.sq.m', '{n} m', { n: Math.round(m / 10) * 10 }) : t('dff.sq.km', '{n} km', { n: (m / 1000).toFixed(1) }); };

  function roadView(/** @type {string|null} */ at) {
    const r = o.roads(), list = [...r.list].sort((a, b) => Math.hypot(a.east, a.north) - Math.hypot(b.east, b.north)), one = list.find((x) => `r${x.id}` === at) ?? null;
    if (!list.length) return [{ type: 'text', wide: true, lines: [t('dff.sq.noRoads', 'Nobody is on the roads near here now. Most set out between 7 in the morning and noon.')] }];
    const stance = (/** @type {any} */ x) => ({ foe: 'enemy', own: 'mine' }[/** @type {string} */ (x.mine)] ?? 'neutral');
    const rows = { type: 'rows', wide: !one, h: t('dff.sq.near', 'On the road near you'), items: list.slice(0, 40).map((x) => ({ name: x.label, meta: `${far(x)}, ${wayTo(x.east, x.north)}${r.track === x.id ? ' \u25c6' : ''}`, stance: stance(x), key: `r${x.id}`, on: x === one })) };
    if (!one) return [{ type: 'text', wide: true, lines: [t('dff.sq.roadHelp', 'These people are really walking there. Pick one to follow, meet or rob it.')] }, rows];
    return [rows, { type: 'stick', items: [{ type: 'text', h: one.label, lines: [t('dff.sq.about', '{n} people, {far} to the {way}.', { n: one.n, far: far(one), way: wayTo(one.east, one.north) }), what(one)] },
      { type: 'acts', items: [r.track === one.id ? act(t('dff.sq.untrack', 'Stop tracking'), () => o.track(null)) : act(t('dff.sq.track', 'Track on the compass'), () => { o.track(one.id); say(t('dff.sq.tracking', 'A mark on your compass points to them.')); }, 'main')] }] }];
  }
  const what = (/** @type {any} */ x) => ({ gang: t('dff.sq.kGang', 'Outlaws. They will ask a toll or fight. Crouch to follow unseen, or strike their camp at night.'), army: x.mine === 'foe' ? t('dff.sq.kFoe', 'Soldiers marching on your town. Each one you stop will not be at its walls.') : t('dff.sq.kArmy', 'Soldiers marching to war.'), merchant: t('dff.sq.kMerchant', 'A caravan. Trade with the merchant, hire on as its guard, or beat its guards and take its goods.'), patrol: t('dff.sq.kPatrol', 'A patrol. It keeps the road safe, and stops wanted people.'),
    pedlar: t('dff.sq.kPedlar', 'A pedlar with a pack of goods to buy.'), carter: t('dff.sq.kCarter', 'A farmer on the way to market, with goods to buy.'), adventurer: t('dff.sq.kAdventurer', 'Adventurers on their way to or from a dungeon.') }[/** @type {string} */ (x.kind)] ?? t('dff.sq.kOther', 'Travellers. You may walk with them and talk.'));

  function squadView(/** @type {string|null} */ at) {
    const l = crew(), one = l.find((c) => `s${c.i}` === at) ?? null, s = S(), store = s.gold > 0 || s.meat > 0;
    const stash = store ? [{ type: 'group', wide: true, items: [{ type: 'text', h: t('dff.sq.stash', 'What they brought home'), lines: [[s.gold ? t('dff.sq.nGold', '{n} gold', { n: s.gold }) : '', s.meat ? t('dff.sq.nMeat', '{n} meat', { n: s.meat }) : ''].filter(Boolean).join(', ')] }, { type: 'acts', items: [act(t('dff.sq.take', 'Take it all'), () => { if (s.gold) o.give(s.gold); if (s.meat) o.meat(s.meat); s.gold = 0; s.meat = 0; }, 'main')] }] }] : [];
    if (!l.length) return [...stash, { type: 'text', wide: true, lines: [t('dff.sq.none', 'You have no squad yet. Stand in a town and open Hire, or make a follower in the Creator.')] }];
    const wages = l.reduce((n, c) => n + (c.w ?? 0), 0);
    const rows = { type: 'rows', wide: !one, h: t('dff.sq.squad', 'Your squad: {n} with you of {most}', { n: l.filter(out).length, most: Q.SQUAD_SLOTS }), items: l.map((c) => ({ name: c.name, meta: place(c), stance: c.owe ? 'hostile' : out(c) ? 'mine' : 'neutral', key: `s${c.i}`, on: c === one })) };
    const all = { type: 'acts', wide: true, items: [act(t('dff.sq.allCome', 'Everyone, follow me'), () => { for (const c of l) if (c.st === 'wait') c.st = 'with'; else if (c.st === 'home' && !D().call(c)) break; D().changed(); }), act(t('dff.sq.allWait', 'Everyone, wait'), () => { for (const c of l) if (c.st === 'with') c.st = 'wait'; D().changed(); }), act(t('dff.sq.allHome', 'Everyone, to your work'), () => { for (const c of l) if (out(c)) c.st = 'home'; D().changed(); })] };
    if (!one) return [...stash, all, rows, ...(wages ? [{ type: 'text', wide: true, lines: [t('dff.sq.wages', 'Wages: {n} gold a day.', { n: wages })] }] : [])];
    const c = Q.known(one), pack = o.gear.list();
    return [rows, { type: 'stick', items: [
      { type: 'text', h: c.name, lines: [[D().className(c.c), traitWord(c.tr), c.w ? t('dff.sq.aDay', '{n} gold a day', { n: c.w }) : ''].filter(Boolean).join('. '), ...(c.from ? [t('dff.sq.from', 'Hired in {town}.', { town: c.from })] : []), ...(c.k >= 1 ? [t('dff.sq.kills', 'Foes felled: {n}', { n: Math.floor(c.k) })] : []), ...(c.owe ? [t('dff.sq.owes', 'Unpaid for {n} days.', { n: c.owe })] : [])] }, bars(c.x),
      { type: 'acts', items: [...(c.st === 'home' ? [act(t('dff.sq.come', 'Come with me'), () => { D().call(c); }, 'main')] : c.st === 'with' ? [act(t('dff.sq.stay', 'Wait here'), () => { c.st = 'wait'; D().changed(); })] : c.st === 'wait' ? [act(t('dff.sq.follow', 'Follow me'), () => { c.st = 'with'; D().changed(); }, 'main')] : []),
        ...(out(c) ? [act(t('dff.sq.toWork', 'Go to your work'), () => { c.st = 'home'; D().changed(); })] : []), act(t('dff.sq.job', 'Job: {job}', { job: jobWord(c.j) }), () => win?.ask([t('dff.sq.jobAsk', 'What should {name} do while not with you?', { name: first(c) })], Object.keys(Q.JOBS).map((j) => [`${jobWord(j)}${Q.JOBS[j].s ? ` (${Math.floor(c.x[Q.JOBS[j].s])})` : ''}`, () => { c.j = j; D().changed(); }])))] },
      { type: 'text', h: t('dff.sq.arms', 'Given by you'), lines: [[c.gw, ...(c.ga ?? [])].filter(Boolean).map((it) => o.gear.name(it)).join(', ') || t('dff.sq.ownArms', 'Nothing. They use their own.')] },
      { type: 'acts', items: [...(pack.length ? [act(t('dff.sq.giveArms', 'Give a weapon or armour'), () => win?.ask([t('dff.sq.whichArms', 'What should {name} carry?', { name: first(c) })], pack.slice(0, 40).map((/** @type {any} */ it) => [o.gear.name(it), () => arm(c, it)])))] : []), ...(c.gw || c.ga?.length ? [act(t('dff.sq.takeArms', 'Take it back'), () => strip(c))] : []), act(t('dff.sq.dismiss', 'Send away for good'), () => win?.ask([t('dff.sq.sure', 'Send {name} away for good?', { name: c.name })], [[t('dff.sq.yes', 'Yes, goodbye'), () => dismiss(c)]]), 'danger')] }] }];
  }
  function hireView(/** @type {string|null} */ at) {
    const w = o.town(), l = offers(), one = l.find((x) => `h${x.id}` === at) ?? null;
    if (!w) return [{ type: 'text', wide: true, lines: [t('dff.sq.goTown', 'Stand in a village, town or city to see who is for hire there.')] }];
    if (!l.length) return [{ type: 'text', wide: true, lines: [t('dff.sq.noHire', 'Nobody in {town} is looking for work. New people come each week.', { town: w.name })] }];
    const rows = { type: 'rows', wide: !one, h: t('dff.sq.forHire', 'For hire in {town} this week', { town: w.name }), items: l.map((x) => ({ name: x.name, meta: `${D().className(x.c)}, ${t('dff.sq.nGold', '{n} gold', { n: x.price })}`, key: `h${x.id}`, on: x === one })) };
    return one ? [rows, { type: 'stick', items: [{ type: 'text', h: one.name, lines: [`${D().className(one.c)}. ${traitWord(one.tr)}.`, t('dff.sq.costs', '{n} gold now, then {w} a day.', { n: one.price, w: one.w })] }, bars(one.x), { type: 'acts', items: [act(t('dff.sq.hire', 'Hire {name}', { name: first(one) }), () => { hire(one); }, 'main')] }] }] : [rows];
  }
  const TABS = () => [{ id: 'squad', label: t('dff.sq.tabSquad', 'Squad') }, { id: 'hire', label: t('dff.sq.tabHire', 'Hire') }, { id: 'road', label: t('dff.sq.tabRoad', 'Roads') }];
  function open(tab = crew().length || !o.town() ? 'squad' : 'hire') {
    if (!o.on()) { o.say(t('dff.sq.off', 'The squad is off. Turn it on in Settings, under World.')); return; }
    win = o.window({ tabs: TABS, tab, name: t('dff.sq.title', 'Squad and roads'), closed: () => { win = null; },
      view: (/** @type {string} */ id, /** @type {string|null} */ at) => ({ title: t('dff.sq.title', 'Squad and roads'), sub: t('dff.sq.purse', '{n} gold', { n: o.gold() }), picked: at, blocks: id === 'road' ? roadView(at) : id === 'hire' ? hireView(at) : squadView(at) }) });
    if (!win) o.say(t('dff.make.noWindow', 'The Creator needs the enhanced interface.'));
  }
  return {
    /** GAMBITS: one of them used a skill in a fight. */
    trained(/** @type {any} */ c, /** @type {string} */ s, /** @type {number} */ n) { if (c && Q.train(c, s, n)) grew(c, s); },
    open, hire, offers, stood, turn, arm, strip, dismiss,
    /** Each frame of play, in every mode. */
    frame(/** @type {number} */ dt) { if (!o.on() || !(dt > 0) || (clock += dt) < 0.5) return; mark += clock; clock = 0; turn(o.day()); field(0.5); },
    guards: () => Q.guardEdge(crew()), healPace: () => Q.healPace(crew()), /** Whether somebody watches the roads for the player: farther off they are known. */
    watcher: () => crew().some((c) => c.st !== 'rest' && (c.j === 'scout' && c.st === 'home')), get window() { return win; },
  };
}
