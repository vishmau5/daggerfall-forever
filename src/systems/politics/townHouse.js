// @ts-check
// TOWN POLITICS, THE HOUSE AND THE COURT (Daggerfall Ultimate): the player's family and the village it holds, their council and who
// inherits, titles, vassals and lieges, what every lord thinks of the player and why, and the plots, secrets and hooks between them.
// courtLaw.js holds the rules; townPolitics.js owns the settlements and lends what this needs. The player's own (never shared):
//   house { name, k the family village, law, kin: [{ id, n, rel, sex, age, tr, op, job, dead, wed }] }   kin[0] is the head while alive
//   court { tr the player's traits, op { person: { n, why } }, known { person: 1 }, hooks { person: { s, u } }, claim { town: 1 }, wed { person: 1 }, plots [], cap }
import { t } from '../textManager.js';
import { mix } from '../cityEvents/cityEventLaw.js';
import * as L from './townLaw.js';
import * as C from './courtLaw.js';
import * as U from './cultureLaw.js';
import { SCORE, subjectOf } from './crownLaw.js';
import { RECRUIT_DAYS } from './growthLaw.js';

export const freshCourt = () => ({ tr: /** @type {number[]} */ ([]), op: /** @type {Record<string, any>} */ ({}), known: /** @type {Record<string, number>} */ ({}), hooks: /** @type {Record<string, any>} */ ({}),
  claim: /** @type {Record<string, number>} */ ({}), wed: /** @type {Record<string, number>} */ ({}), plots: /** @type {any[]} */ ([]) });
const isObj = (/** @type {any} */ v) => !!v && typeof v === 'object' && !Array.isArray(v);
const KEY = /^-?\d+,-?\d+$/;
const traitList = (/** @type {any} */ v) => (Array.isArray(v) ? v.filter((x) => Number.isInteger(x) && x >= 0 && x < 16).slice(0, C.TRAITS_EACH) : []);
export function cleanCourt(/** @type {any} */ v) {
  const c = freshCourt();
  if (!isObj(v)) return c;
  c.tr = traitList(v.tr);
  for (const [p, x] of Object.entries(v.op ?? {})) if (/^\d+$/.test(p) && isObj(x) && Number.isFinite(x.n)) c.op[p] = { n: L.clamp(x.n, -100, 100) };
  for (const f of /** @type {const} */ (['known', 'wed'])) for (const p of Object.keys(v[f] ?? {})) if (/^\d+$/.test(p)) c[f][p] = 1;
  for (const [p, x] of Object.entries(v.hooks ?? {})) if (/^\d+$/.test(p) && isObj(x)) c.hooks[p] = { s: x.s ? 1 : 0, ...(Number.isInteger(x.u) ? { u: x.u } : {}) };
  for (const k of Object.keys(v.claim ?? {})) if (KEY.test(k)) c.claim[k] = 1;
  if (v.free) /** @type {any} */ (c).free = 1;
  const x = /** @type {any} */ (c);   // the peoples' own intrigue: informants and spies till a day, smugglers, the side taken
  for (const f of ['eyes', 'rings']) { const m = isObj(v[f]) ? Object.fromEntries(Object.entries(v[f]).filter(([k, n]) => KEY.test(k) && Number.isFinite(n)).slice(0, 40)) : {}; if (Object.keys(m).length) x[f] = m; }
  for (const f of ['spies', 'loot', 'turned']) if (Number.isFinite(v[f]) && v[f] > 0) x[f] = v[f];
  if (v.side === 'crown' || v.side === 'forebear') x.side = v.side;
  if (Array.isArray(v.plots)) c.plots = v.plots.filter((/** @type {any} */ x) => isObj(x) && KEY.test(String(x.k)) && Number.isInteger(x.p) && Object.hasOwn(C.PLOTS, x.kind) && Number.isFinite(x.pr)).slice(0, C.PLOTS_MOST);
  return c;
}
export function cleanHouse(/** @type {any} */ v) {
  if (!isObj(v) || !KEY.test(String(v.k)) || !Array.isArray(v.kin)) return null;
  const kin = v.kin.filter((/** @type {any} */ x) => isObj(x) && typeof x.id === 'string' && typeof x.n === 'string' && Number.isFinite(x.age)).slice(0, 12)
    .map((/** @type {any} */ x) => ({ ...x, tr: traitList(x.tr), op: L.clamp(Number(x.op) || 0, -100, 100), job: C.ROLES.includes(x.job) ? x.job : 'none' }));
  return { name: String(v.name ?? ''), k: v.k, law: C.HEIR_LAWS.includes(v.law) ? v.law : 'choice', head: String(v.head ?? ''), age: Number(v.age) || 24, kin };
}

/** @param {any} c what townPolitics.js lends */
export function createHouse(c) {
  const { o, S, place, nameOf, today, rep, addRep, setRep, mine, myTowns, men, rec, tell, news, list, lord, poor, inRegion, roll, me } = c;
  const H = () => S().house, K = () => S().court;
  const dip = () => c.dip();
  const st = () => { const x = c.strife?.(); return x?.on() ? x : null; };   // THE REALM IN DANGER (realmStrife.js)
  const TRAIT = () => [t('dff.town.trBrave', 'brave'), t('dff.town.trCraven', 'craven'), t('dff.town.trGenerous', 'generous'), t('dff.town.trGreedy', 'greedy'), t('dff.town.trHonest', 'honest'), t('dff.town.trDeceitful', 'deceitful'),
    t('dff.town.trJust', 'just'), t('dff.town.trArbitrary', 'arbitrary'), t('dff.town.trCalm', 'calm'), t('dff.town.trWrathful', 'wrathful'), t('dff.town.trAmbitious', 'ambitious'), t('dff.town.trContent', 'content'),
    t('dff.town.trTrusting', 'trusting'), t('dff.town.trParanoid', 'paranoid'), t('dff.town.trKind', 'kind'), t('dff.town.trCruel', 'cruel')];
  const traitWords = (/** @type {number[]} */ tr) => tr.map((x) => TRAIT()[x]).join(', ');
  const SECRET = () => [t('dff.town.seEmbezzler', 'steals from the treasury'), t('dff.town.seAffair', 'keeps a secret lover'), t('dff.town.sePoisoner', 'poisoned a kinsman for the seat'), t('dff.town.seDaedra', 'worships a Daedra lord'),
    t('dff.town.seTraitor', 'sells secrets to a rival court'), t('dff.town.seCoward', 'fled a battle and hid it'), t('dff.town.seImposter', 'is not of the blood at all')];
  const RANK = () => [t('dff.town.rk0', 'Commoner'), t('dff.town.rk1', 'Lord'), t('dff.town.rk2', 'Baron'), t('dff.town.rk3', 'Count'), t('dff.town.rk4', 'Duke'), t('dff.town.rk5', 'King')];
  const PLOT = () => ({ sway: t('dff.town.plSway', 'Win their friendship'), spy: t('dff.town.plSpy', 'Search for a secret'), hook: t('dff.town.plHook', 'Bring them into your debt'), claim: t('dff.town.plClaim', 'Forge a claim to the seat'), murder: t('dff.town.plMurder', 'Have them killed'),
    informant: t('dff.town.plInformant', 'Place an informant among their knights'), scandal: t('dff.town.plScandal', 'Stage a scandal at court, for blackmail'), sabotage: t('dff.town.plSabotage', 'Burn their stores by night'), recruit: t('dff.town.plRecruit', 'Sabotage their recruiting'), falseflag: t('dff.town.plFalse', 'Attack under a false flag'), merchants: t('dff.town.plMerchants', 'Hide spies among their merchants'), ring: t('dff.town.plRing', 'Set up a smuggler ring') });
  const SIDES = () => ({ crown: t('dff.town.crowns', 'Crowns'), forebear: t('dff.town.forebears', 'Forebears') });
  const JOB = () => ({ none: t('dff.town.jbNone', 'no office'), marshal: t('dff.town.jbMarshal', 'marshal'), steward: t('dff.town.jbSteward', 'steward'), spymaster: t('dff.town.jbSpy', 'spymaster') });
  const HEIR = () => ({ choice: t('dff.town.hlChoice', "the head's choice"), eldest: t('dff.town.hlEldest', 'the eldest'), vote: t('dff.town.hlVote', 'a family vote') });
  const REL = () => ({ father: t('dff.town.reFather', 'father'), mother: t('dff.town.reMother', 'mother'), brother: t('dff.town.reBrother', 'brother'), sister: t('dff.town.reSister', 'sister'), uncle: t('dff.town.reUncle', 'uncle'), aunt: t('dff.town.reAunt', 'aunt') });

  // ---- the player, and those who serve them
  const mineTraits = () => K().tr;
  const living = () => (H()?.kin ?? []).filter((/** @type {any} */ x) => !x.dead);
  const holds = (/** @type {string} */ job) => living().find((/** @type {any} */ x) => x.job === job) ?? null;
  /** How good at an office one of the family is, 0..20: born to it, helped or hindered by what they are. */
  const skillAt = (/** @type {any} */ x, /** @type {string} */ job) => L.clamp(6 + (mix(x.seed ?? 1, job.length * 77) % 10) + Math.round((job === 'marshal' ? C.does(x.tr, 'war') : job === 'steward' ? C.does(x.tr, 'tax') : C.does(x.tr, 'scheme')) / 3), 1, 20);
  const help = (/** @type {string} */ job) => { const x = holds(job); return x ? skillAt(x, job) : 0; };
  const power = () => L.clamp(Math.round(o.speech() * 0.5 + (o.stealth?.() ?? 20) * 0.3 + C.does(mineTraits(), 'scheme') + help('spymaster')), 0, 100);
  const guard = () => L.clamp(15 + C.does(mineTraits(), 'guard') + help('spymaster') * 2 + (c.watch?.() ?? 0) + (st()?.lords.gives('whispers') ?? 0), 0, 80);
  // ---- informants, spies and smugglers
  const eyes = (/** @type {string} */ k) => (K().eyes?.[k] ?? 0) > today();
  const eyesEdge = (/** @type {string} */ k) => (eyes(k) ? 10 : 0);
  const spiesTax = () => ((K().spies ?? 0) > today() ? U.SPIES_TAX : 0);
  const rings = () => Object.keys(K().rings ?? {});
  const oddsAt = (/** @type {keyof typeof C.PLOTS} */ kind, /** @type {string} */ k, /** @type {number} */ p) => C.plotChance(kind, Math.min(100, power() + (kind !== 'informant' && eyes(k) ? 25 : 0)), opinion(k), 10 + C.does(C.traitsOf(p), 'guard'));
  /** Who will be blamed for the player's work: the nearest town of the other side, or the nearest of any. */
  const rival = (/** @type {string} */ k) => { const near = L.reachOf(place(k), inRegion(place(k).region)).map(L.keyOf).filter((/** @type {string} */ x) => !mine(x) && !lord(x).me && !dip().ally(x)), of = c.culture(k); return near.find((/** @type {string} */ x) => U.redguard(c.culture(x)) && c.culture(x) !== of) ?? near[0] ?? null; };

  // ---- titles: whose the lands are, and under whom
  const vassals = () => Object.keys(S().ties).filter((k) => S().ties[k].v && !mine(k) && place(k));
  const worth = () => myTowns().reduce((/** @type {number} */ s, /** @type {string} */ k) => s + C.landWorth(place(k)), 0) + vassals().reduce((s, k) => s + C.landWorth(place(k)) / 2, 0);
  const rank = () => (o.rulesRegion(o.region()) ? Math.max(4, C.rankOf(worth())) : C.rankOf(worth()));
  const rankName = (/** @type {number} */ r) => RANK()[r] ?? '';
  const over = () => Math.max(0, myTowns().length - C.landsMost(rank()));
  const liege = (/** @type {string} */ k) => { const p = place(k); if (!p) return null; const q = C.liegeOf(p, inRegion(p.region)); return q ? L.keyOf(q) : null; };
  const owesLiege = (/** @type {string} */ k) => { const l = liege(k), p = l && place(l); return !!p && !mine(l) && !S().ties[l]?.v && rank() < C.seatRank(p) && !S().court.free; };
  /** What the player keeps of a settlement's income, of 1: the steward's hand, a greedy one, the lands past what one can hold, the liege and the living head of the house. */
  function keeps(/** @type {string} */ k) {
    let n = 1 + (C.does(mineTraits(), 'tax') + help('steward') + (st()?.lords.gives('coin') ?? 0)) / 100;
    n *= Math.max(0.3, 1 - over() * 0.1);
    if (owesLiege(k)) n -= C.LIEGE_TAKES;
    if (H()?.k === k && head()) n *= 0.5;
    return Math.max(0, n);
  }

  // ---- opinions
  const person = (/** @type {string} */ k) => { const l = lord(k); return l.me ? null : l.p; };
  const opinionAdd = (/** @type {number} */ p, /** @type {number} */ n) => { const x = (K().op[p] ??= { n: 0 }); x.n = L.clamp(x.n + n, -100, 100); if (Math.abs(x.n) < 1) delete K().op[p]; };
  /** Why the lord of a town thinks what they do of the player: [[why, points]]. */
  function reasons(/** @type {string} */ k) {
    const p = person(k), out = /** @type {[string, number][]} */ ([]);
    if (p == null) return out;
    const put = (/** @type {string} */ why, /** @type {number} */ n) => { if (Math.round(n)) out.push([why, Math.round(n)]); };
    put(t('dff.town.whyName', 'Your name in the town'), rep(k) * 0.4);
    put(t('dff.town.whyNature', 'Your natures'), C.natures(mineTraits(), C.traitsOf(p)));
    put(t('dff.town.whyDeeds', 'What passed between you'), K().op[p]?.n ?? 0);
    if (K().wed[p]) put(t('dff.town.whyWed', 'Joined by marriage'), 35);
    if (S().ties[k]?.a) put(t('dff.town.whyAlly', 'Your alliance'), 15);
    if (S().ties[k]?.tr) put(t('dff.town.whyTrade', 'Your trade'), 8);
    put(t('dff.town.whySide', 'The side you took'), U.sideThinks(K().side, c.culture(k)));
    if (S().ties[k]?.v) put(t('dff.town.whyVassal', 'Bound to serve you'), -10);
    put(t('dff.town.whyFear', 'Your aggressive expansion'), -c.crown().fear(place(k).region) * 0.4);
    if (dip().enemy(k)) put(t('dff.town.whyWar', 'You are enemies'), -40);
    if (rec(k)?.l?.kin) put(t('dff.town.whyKin', 'Your own blood'), 40);
    for (const [why, n] of st()?.reasons(k) ?? []) put(why, n);
    put(t('dff.sm.whyRecall', 'What they remember of you'), c.realm?.()?.recall(p) ?? 0);
    return out;
  }
  const opinion = (/** @type {string} */ k) => L.clamp(reasons(k).reduce((s, [, n]) => s + n, 0), -100, 100);

  // ---- the house
  const head = () => { const h = H(); return h?.head ? h.kin.find((/** @type {any} */ x) => x.id === h.head && !x.dead) ?? null : null; };
  const kinName = (/** @type {any} */ x) => `${x.n} ${H().name}`;
  const kinLine = (/** @type {any} */ x) => `${/** @type {any} */ (REL())[x.rel] ?? ''}, ${Math.floor(x.age)}, ${traitWords(x.tr)}`;
  /** The family, and the village it holds: once for a new character, or when one asks for it. */
  function found() {
    if (H()) return false;
    const pixel = o.pixel?.(), region = o.region(), all = inRegion(region).filter((/** @type {any} */ p) => p.type === 2 && !rec(L.keyOf(p))?.l?.me);
    if (!all.length || !(today() >= 0)) return false;
    const far = (/** @type {any} */ p) => (pixel ? Math.max(Math.abs(p.px - pixel.px), Math.abs(p.py - pixel.py)) : 0);
    const p = [...all].sort((a, b) => far(a) - far(b) || a.px - b.px || a.py - b.py)[0], k = L.keyOf(p);
    let seed = 7;
    for (const ch of `${me()}|${o.name()}`) seed = mix(seed, ch.charCodeAt(0));
    const words = String(o.name() ?? '').trim().split(/\s+/), name = words.length > 1 ? words[words.length - 1] : words[0] || 'Ashcroft';
    const man = seed & 1;   // which parent holds the seat
    const kin = [], put = (/** @type {string} */ rel, /** @type {number} */ sex, /** @type {number} */ age) => {
      const i = kin.length; let s = mix(seed, 100 + i);
      if ((s & 1) !== sex) s = ((mix(s, 3) & ~1) | sex) >>> 0;
      kin.push({ id: `k${i}`, seed: s, n: String(o.person(s, region)).split(' ')[0], rel, sex, age, tr: C.traitsOf(s), op: 20 + (mix(s, 9) % 41), job: 'none' });
    };
    const age = 20 + (mix(seed, 1) % 9);
    put(man ? 'mother' : 'father', man ? 1 : 0, 48 + (mix(seed, 2) % 14));
    put(man ? 'father' : 'mother', man ? 0 : 1, 46 + (mix(seed, 3) % 12));
    for (let i = 0; i < 2 + (seed % 2); i++) { const s = mix(seed, 20 + i) & 1; put(s ? 'sister' : 'brother', s, 18 + (mix(seed, 30 + i) % 14)); }
    { const s = mix(seed, 40) & 1; put(s ? 'aunt' : 'uncle', s, 40 + (mix(seed, 41) % 15)); }
    kin[0].op = 45 + (mix(seed, 5) % 30);   // the parent who chose you to run the village
    S().house = { name, k, law: 'choice', head: 'k0', age, kin };
    const r = c.open_(k);
    r.l = { me: me(), name: o.name() }; r.w = { tax: 1, curfew: 0, arms: 0, levy: 0, vote: 0 }; r.g = 100; delete r.own; delete r.c;
    setRep(k, 35);
    tell(k);
    news(t('dff.town.houseIs', 'Your family, the House of {name}, holds the village of {town}. Your {rel} {head} is its lord, and has given it into your hands. It is marked in gold on your map.', { name, town: p.name, rel: /** @type {any} */ (REL())[kin[0].rel], head: kin[0].n }), true);
    return true;
  }
  /** Those who may follow the head, with what each law counts. */
  function heirs() {
    const h = H(), top = head();
    if (!h) return [];
    const kin = living().filter((/** @type {any} */ x) => x !== top && ['brother', 'sister'].includes(x.rel)), voters = living().filter((/** @type {any} */ x) => x !== top);
    const list_ = [{ id: 'me', name: o.name(), age: h.age, liked: top ? top.op : 50, votes: 1 }, ...kin.map((/** @type {any} */ x) => ({ id: x.id, name: x.n, age: x.age, liked: top ? L.clamp(20 + C.natures(top.tr, x.tr) + (mix(x.seed, 8) % 25), -100, 100) : 0, votes: 1 }))];
    for (const v of voters) {   // each gives a voice to who they like best
      let best = list_[0], n = v.op;
      for (const x of list_) { if (x.id === 'me' || x.id === v.id) continue; const y = kin.find((/** @type {any} */ z) => z.id === x.id), like = 15 + C.natures(v.tr, y.tr); if (like > n) { n = like; best = x; } }
      best.votes++;
    }
    return list_;
  }
  const nextHead = () => C.inherits(H()?.law ?? 'choice', heirs());
  function headDies(/** @type {any} */ x, /** @type {string} */ how) {
    const h = H(), won = nextHead();
    x.dead = 1; h.head = ''; st()?.war.shaken();
    news(t('dff.town.headDead', 'Your {rel} {n} is dead{how}. The House of {name} mourns.', { rel: /** @type {any} */ (REL())[x.rel], n: x.n, how, name: h.name }), true);
    if (!mine(h.k)) return;
    if (!won || won.id === 'me') { news(t('dff.town.youInherit', '{town} is yours now, and the headship of your house.', { town: nameOf(h.k) }), true); addRep(h.k, 10); return; }
    const y = h.kin.find((/** @type {any} */ z) => z.id === won.id), r = c.open_(h.k);
    r.l = { p: y.seed, n: kinName(y), kin: 1 }; delete r.w; delete r.g;
    S().ties[h.k] = { a: 1 }; K().claim[h.k] = 1; h.head = y.id;
    tell(h.k);
    news(t('dff.town.kinInherits', 'Your {rel} {n} inherits {town} by {law}. You keep a claim to it.', { rel: /** @type {any} */ (REL())[y.rel], n: y.n, town: nameOf(h.k), law: /** @type {any} */ (HEIR())[h.law] }), true);
  }
  function kinDies(/** @type {any} */ x, /** @type {string} */ how) {
    if (x.id === H().head) { headDies(x, how); return; }
    x.dead = 1; x.job = 'none';
    news(t('dff.town.kinDead', 'Your {rel} {n} is dead{how}.', { rel: /** @type {any} */ (REL())[x.rel], n: x.n, how }), true);
  }

  // ---- the days
  /** A settlement's lord gone by a plot or in disgrace: the next in the seat. */
  function unseat(/** @type {string} */ k, /** @type {number} */ p, how = '') {
    const r = c.open_(k), kin = r.l?.kin && H()?.kin.find((/** @type {any} */ x) => x.seed === p);
    if (kin) kin.dead = 1;
    const was = c.lordName(lord(k), place(k).region), region = place(k).region, king = c.crown().seat(region) === k ? c.crown().king(region) : null;
    r.l = { p: C.heirOf(p) }; delete r.w;
    c.realm?.()?.died(p, how ? 'murder' : 'gone');
    tell(k);
    if (how) { const e = c.annals()?.write('lorddead', { was, town: nameOf(k), now: c.lordName(lord(k), region) }, { k }); if (king) c.annals()?.kingDies(region, king, how, today(), e); }
  }
  function resolve(/** @type {any} */ x) {
    const k = x.k, p = x.p, chance = oddsAt(x.kind, k, p), won = roll() * 100 < chance, who = c.lordName(lord(k), place(k).region), town = nameOf(k);
    if (!won) {
      news(t('dff.town.plotFailed', 'Your plan against {who} of {town} has come to nothing.', { who, town }), true);
      if (x.kind === 'murder' && roll() < 0.6) caught(x);
      return;
    }
    if (x.kind === 'sway') { opinionAdd(p, 25); news(t('dff.town.plotSway', '{who} of {town} thinks better of you.', { who, town }), true); }
    else if (x.kind === 'spy') {
      const s = C.secretOf(p);
      K().known[p] = 1;
      news(s == null ? t('dff.town.plotClean', '{who} of {town} has nothing to hide.', { who, town }) : t('dff.town.plotSpy', 'You know it now: {who} of {town} {secret}.', { who, town, secret: SECRET()[s] }), true);
    } else if (x.kind === 'hook') { K().hooks[p] = K().hooks[p] ?? { s: 0 }; news(t('dff.town.plotHook', '{who} of {town} owes you a favour.', { who, town }), true); }
    else if (x.kind === 'claim') { K().claim[k] = 1; news(t('dff.town.plotClaim', 'The papers say {town} is yours by right. You may take it with no crime in the eyes of the region.', { town }), true); }
    else if (x.kind === 'informant') { K().eyes = { ...(K().eyes ?? {}), [k]: today() + U.EYES_DAYS }; K().known[p] = 1; const s = C.secretOf(p); news(t('dff.town.plotInformant', 'A knight of {town} writes to you now. Your plans there go better, your soldiers know theirs, and {who} {secret}.', { who, town, secret: s == null ? t('dff.town.hidesNothing', 'has nothing to hide') : SECRET()[s] }), true); }
    else if (x.kind === 'scandal') { K().hooks[p] = { s: 1 }; opinionAdd(p, -15); news(t('dff.town.plotScandal', '{who} of {town} was found where no lord should be, and you hold the letters: a strong hook.', { who, town }), true); }
    else if (x.kind === 'sabotage') {
      const n = Math.ceil(men(k) * 0.25), war = S().wars.find((/** @type {any} */ w) => w.a === k && mine(w.b));
      if (n) c.spend(k, n);
      c.crown().blow(k, SCORE.burn);
      if (war) c.callOff(k);
      tell(k);
      news(t('dff.town.plotSabotage', 'The stores of {town} burn all night. {n} of its soldiers are gone.', { town, n }) + (war ? ` ${t('dff.town.plotSabWar', 'Its march on you is called off.')}` : ''), true);
    } else if (x.kind === 'falseflag') {
      const b = rival(k), n = Math.floor(men(k) * 0.6);
      if (b && n > 0 && c.addWar({ a: k, b, day: today() + L.MARCH_DAYS, n })) { c.spend(k, n); tell(k); news(t('dff.town.plotFalse', '{town} finds the colours of {b} on its dead, and marches on it with {n} soldiers. Nobody thinks of you.', { town, b: nameOf(b), n }), true); }
      else news(t('dff.town.plotFalseNone', '{town} was struck, but found nobody to blame.', { town }), true);
    } else if (x.kind === 'merchants') { K().spies = Math.max(K().spies ?? 0, today()) + U.SPIES_DAYS; news(t('dff.town.plotMerchants', 'Your merchants know what {town} pays and to whom. Your towns earn a tenth more for {d} days.', { town, d: U.SPIES_DAYS }), true); }
    else if (x.kind === 'ring') { K().rings = { ...(K().rings ?? {}), [k]: today() }; news(t('dff.town.plotRing', 'Smugglers work for you in {town}. Their gold waits for you under Intrigue.', { town }), true); }
    else if (x.kind === 'recruit') { c.open_(k).nr = today() + RECRUIT_DAYS; c.crown().blow(k, SCORE.burn); tell(k); news(t('dff.town.plotRecruit', 'Your spies tell every young man of {town} what happened to the last ones. Nobody joins its soldiers for {d} days.', { town, d: RECRUIT_DAYS }), true); }
    else if (x.kind === 'murder') {
      unseat(k, p, t('dff.an.how3', 'a knife in the dark'));
      delete K().hooks[p]; delete K().op[p];
      news(t('dff.town.plotMurder', '{who} of {town} is dead, and nobody knows why. {heir} takes the seat.', { who, town, heir: c.lordName(lord(k), place(k).region) }), true);
    }
  }
  function caught(/** @type {any} */ x) {
    opinionAdd(x.p, x.kind === 'murder' ? -60 : -25);
    addRep(x.k, x.kind === 'murder' ? -30 : -8);
    if (x.kind === 'murder') { st()?.rule.did('murder'); dip().offend(x.k); o.disgrace(place(x.k).region, -10); }
    news(t('dff.town.plotCaught', '{town} has found out your plan: {plot}.', { town: nameOf(x.k), plot: /** @type {any} */ (PLOT())[x.kind].toLowerCase() }), true);
  }
  function day(/** @type {number} */ d) {
    const court = K(), h = H();
    // plots
    for (const x of [...court.plots]) {
      if (person(x.k) !== x.p) { court.plots = court.plots.filter((/** @type {any} */ y) => y !== x); continue; }   // another sits there now
      x.pr += C.plotStep(x.kind, power());
      if (!(/** @type {any} */ (C.PLOTS[x.kind])).quiet && roll() < 0.025) { court.plots = court.plots.filter((/** @type {any} */ y) => y !== x); caught(x); continue; }
      if (x.pr >= 100) { court.plots = court.plots.filter((/** @type {any} */ y) => y !== x); resolve(x); }
    }
    // smugglers: their gold, and the night the watch finds them
    for (const k of rings()) {
      if (!place(k) || mine(k) || rec(k)?.l?.me) { delete court.rings[k]; continue; }
      court.loot = (court.loot ?? 0) + Math.max(2, Math.round(L.incomeOf(place(k), { ...(rec(k) ?? {}), l: undefined }, d) * U.RING_SHARE));
      if (roll() < U.RING_BUST * (eyes(k) ? 0.5 : 1)) { delete court.rings[k]; addRep(k, -12); o.disgrace(place(k).region, -4); news(t('dff.town.ringBust', 'The watch of {town} has broken your smuggler ring, and somebody talked.', { town: nameOf(k) }), true); }
    }
    for (const k of Object.keys(court.eyes ?? {})) if (court.eyes[k] <= d) { delete court.eyes[k]; news(t('dff.town.eyesGone', 'Your informant in {town} writes no more.', { town: nameOf(k) })); }
    if (d % 6 === 0) for (const p of Object.keys(court.op)) opinionAdd(Number(p), court.op[p].n > 0 ? -1 : 1);   // time dulls both love and hate
    // vassals: their share, and those who will not bear it
    const seat = myTowns()[0];
    for (const k of Object.keys(S().ties)) {
      if (!S().ties[k].v) continue;
      if (mine(k)) { delete S().ties[k].v; continue; }
      if (!seat || (!st() && opinion(k) <= -30 && mix(L.seedOf(place(k)), d) % 100 < 8)) { delete S().ties[k].v; news(t('dff.town.vassalOut', '{town} serves you no more.', { town: nameOf(k) }), true); continue; }
      const p = place(k), r = rec(seat);
      r.g = (r.g ?? 0) + Math.round(L.incomeOf(p, { ...(rec(k) ?? {}), l: undefined }, d) * subjectOf(S().ties[k].v).gold * ((st()?.X().low ?? 0) > d ? 0.5 : 1));
    }
    for (const k of myTowns()) { const n = C.does(mineTraits(), 'rep') - (over() ? 0.15 : 0); if (n) addRep(k, n); }
    // the family
    if (h) {
      const y = 1 / 360;
      h.age += y;
      for (const x of living()) {
        x.age += y;
        if (mix(mix(x.seed, d), 0xdea) % 100000 < C.deathOdds(x.age) * 100000) kinDies(x, '');
      }
    }
    // those who wish the player ill
    const lands = myTowns();
    if (lands.length && !c.realm?.()?.on() && mix(mix(d, 0x111), L.seedOf(place(lands[0]))) % 100 < 4) {
      const k = lands[mix(d, 0x112) % lands.length], foe = L.reachOf(place(k), inRegion(place(k).region)).slice(0, 12).map(L.keyOf).filter((/** @type {string} */ q) => person(q) != null && !S().ties[q]?.a && opinion(q) <= -20)[0];
      if (foe) plotAgainst(k, foe);
    }
  }
  function plotAgainst(/** @type {string} */ k, /** @type {string} */ foe) {
    const p = /** @type {number} */ (person(foe)), who = c.lordName(lord(foe), place(foe).region), town = nameOf(foe), d_ = mix(today(), p);
    const stopped = eyes(foe) || roll() * 100 < guard();
    if (stopped) {
      K().hooks[p] = { s: 1 };
      news(t('dff.town.foePlotStopped', 'Your people have caught a plot of {who} of {town} against you. You hold the proof: a strong hook.', { who, town }), true);
      return;
    }
    if (d_ % 4 === 1 && !((rec(k)?.nr ?? 0) > today())) {   // spies among the recruits
      c.open_(k).nr = today() + 15; tell(k);
      news(t('dff.town.foeRecruit', 'Nobody in {town} will take up arms. Somebody\'s spies are at work there. Hunt them down under Army and news.', { town: nameOf(k) }), true);
      return;
    }
    if (U.redguard(c.culture(foe)) && roll() < 0.5) {   // Hammerfell's way
      const r = c.open_(k), n = Math.ceil(men(k) * 0.15);
      if (r.st) for (const g of Object.keys(r.st)) r.st[g] = Math.floor(r.st[g] / 2);
      if (men(k)) c.spend(k, n);
      tell(k);
      news(t('dff.town.foeSabotage', 'Fire in the stores of {town}, and {n} soldiers dead. The burners wore no colours.', { town: nameOf(k), n: men(k) || n ? n : 0 }), true);
      return;
    }
    const kin = living().filter((/** @type {any} */ x) => x.id !== H()?.head), kind = Math.floor(roll() * 3);
    if (kind === 0 && kin.length > 1 && opinion(foe) <= -45) kinDies(kin[Math.floor(roll() * kin.length)], t('dff.town.howPoison', ', poisoned at table'));
    else if (kind === 1) { const r = rec(k), n = Math.floor((r.g ?? 0) * 0.5); r.g = (r.g ?? 0) - n; news(t('dff.town.foeStole', 'Thieves have emptied half the treasury of {town}: {n} gold.', { town: nameOf(k), n }), true); }
    else { addRep(k, -10); news(t('dff.town.foeRumour', 'Ugly stories about you go round {town}. Somebody paid for them.', { town: nameOf(k) }), true); }
  }

  // ---- what can be done with a lord
  function startPlot(/** @type {string} */ k, /** @type {keyof typeof C.PLOTS} */ kind) {
    const p = person(k), fee = Math.round(L.kindOf(place(k)).fee * C.PLOTS[kind].cost);
    if (p == null) return;
    if (K().plots.length >= C.PLOTS_MOST) { o.say(t('dff.town.plotFull', 'You have {n} plans in hand, and hands for no more.', { n: C.PLOTS_MOST })); return; }
    if (K().plots.some((/** @type {any} */ x) => x.k === k && x.kind === kind)) { o.say(t('dff.town.plotSame', 'That is already in hand.')); return; }
    if (!o.pay(fee)) { poor(); return; }
    K().plots.push({ k, p, kind, pr: 0 });
    o.say(t('dff.town.plotBegun', 'It is begun. Your people will send word.'));
  }
  function plotPage(/** @type {string} */ k) {
    const p = person(k);
    if (p == null) return;
    const kinds = /** @type {(keyof typeof C.PLOTS)[]} */ (Object.keys(C.PLOTS)).filter((x) => (x !== 'spy' || !K().known[p]) && (x !== 'hook' || !K().hooks[p]) && (x !== 'claim' || !K().claim[k]) && U.plotFits(x, c.culture(k)) && (x !== 'informant' || !eyes(k)) && (x !== 'scandal' || !K().hooks[p]?.s) && (x !== 'falseflag' || rival(k)) && (x !== 'recruit' || !((rec(k)?.nr ?? 0) > today())) && (x !== 'ring' || (!K().rings?.[k] && rings().length < U.RINGS_MOST)) && !(x === 'murder' && rec(k)?.l?.kin));
    list([t('dff.town.plotHead', 'What do you plan for {who} of {town}?', { who: c.lordName(lord(k), place(k).region), town: nameOf(k) }), t('dff.town.plotHow', 'Speech, stealth, a deceitful nature and a good spymaster help. All but the first anger them if found out.')],
      kinds.map((x) => [t('dff.town.plotRow', '{plot} ({g} gold, about {d} days, {o} in 100)', { plot: /** @type {any} */ (PLOT())[x], g: Math.round(L.kindOf(place(k)).fee * C.PLOTS[x].cost), d: Math.ceil(100 / C.plotStep(x, power())), o: oddsAt(x, k, p) }), () => startPlot(k, x)]));
  }
  /** A hook used: a weak one is spent, a strong one rests. */
  function hookPage(/** @type {string} */ k) {
    const p = /** @type {number} */ (person(k)), hook = K().hooks[p];
    if (!hook) return;
    if (hook.u != null && today() - hook.u < C.HOOK_REST) { o.say(t('dff.town.hookRest', 'You pressed them lately. Wait {d} days.', { d: C.HOOK_REST - (today() - hook.u) })); return; }
    const spent = () => { if (hook.s) hook.u = today(); else delete K().hooks[p]; opinionAdd(p, -8); };
    const kind = L.kindOf(place(k)), gold = Math.round(kind.fee / 2), n = Math.floor(men(k) * 0.4), to = myTowns()[0], rows = /** @type {[string, () => void][]} */ ([]);
    rows.push([t('dff.town.hkGold', 'Demand {g} gold', { g: gold }), () => { spent(); o.give(gold); o.say(t('dff.town.hkPaid', 'The gold comes by night, with no letter.')); }]);
    if (dip().enemy(k)) rows.push([t('dff.town.hkPeace', 'Demand peace'), () => { spent(); c.callOff(k); if (S().ties[k]) delete S().ties[k].e; if (rep(k) < -10) setRep(k, -10); news(t('dff.town.peaceMade', 'There is peace between you and {town}.', { town: nameOf(k) }), true); }]);
    else if (!S().ties[k]?.a && to) rows.push([t('dff.town.hkAlly', 'Demand an alliance'), () => { spent(); (S().ties[k] ??= {}).a = 1; if (rep(k) < 10) setRep(k, 10); news(t('dff.town.allied', '{town} is now your ally.', { town: nameOf(k) }), true); }]);
    if (n > 0 && to) rows.push([t('dff.town.hkMen', 'Demand {n} soldiers for {town}', { n, town: nameOf(to) }), () => { spent(); c.spend(k, n); c.home(to, n); tell(k); tell(to); o.say(t('dff.town.hkSent', '{n} soldiers march to {town}.', { n, town: nameOf(to) })); }]);
    if (hook.s && !S().ties[k]?.v && rank() > C.seatRank(place(k))) rows.push([t('dff.town.hkFealty', 'Demand that they serve you'), () => { spent(); bind(k); }]);
    list([hook.s ? t('dff.town.hkStrong', 'You hold a strong hook on them. It can be used again after {d} days.', { d: C.HOOK_REST }) : t('dff.town.hkWeak', 'They owe you one favour.')], rows);
  }
  const bind = (/** @type {string} */ k) => { const x = (S().ties[k] ??= {}); x.v = x.v || 1; x.a = 1; delete x.e; c.sworn?.(k); if (rep(k) < 10) setRep(k, 10); news(t('dff.town.vassalIn', '{town} swears to serve you: a share of its taxes, and its soldiers when you call.', { town: nameOf(k) }), true); };
  /** Rows for the page of another lord. */
  function rowsFor(/** @type {string} */ k) {
    const p = person(k), rows = /** @type {[string, () => void][]} */ ([]), pl = place(k);
    if (p == null || !pl) return rows;
    rows.push([t('dff.town.rwPlot', 'Plan something in secret'), () => plotPage(k)]);
    if (K().hooks[p]) rows.push([K().hooks[p].s ? t('dff.town.rwHookS', 'Use your strong hook') : t('dff.town.rwHook', 'Call in the favour'), () => hookPage(k)]);
    const s = C.secretOf(p);
    if (K().known[p] && s != null) {
      if (!K().hooks[p]?.s) rows.push([t('dff.town.rwBlack', 'Blackmail them'), () => { K().hooks[p] = { s: 1 }; opinionAdd(p, -30); o.say(t('dff.town.blackDone', 'They go pale, and ask what you want. You hold a strong hook.')); }]);
      rows.push([t('dff.town.rwExpose', 'Tell the town their secret'), () => {
        const who = c.lordName(lord(k), pl.region);
        unseat(k, p); delete K().hooks[p]; addRep(k, 8);
        news(t('dff.town.exposed', '{town} has cast out {who}. {heir} takes the seat.', { town: nameOf(k), who, heir: c.lordName(lord(k), pl.region) }), true);
      }]);
    }
    const single = living().filter((/** @type {any} */ x) => ['brother', 'sister'].includes(x.rel) && !x.wed && x.age >= 18);
    if (single.length && !K().wed[p] && !rec(k)?.l?.kin) rows.push([t('dff.town.rwWed', 'Offer a marriage'), () => {
      const odds = L.clamp(Math.round(40 + opinion(k) * 0.6 + (rank() - C.seatRank(pl)) * 12), 5, 95);
      list([t('dff.town.wedAsk', 'Who of your house marries into the house of {town}? They agree {o} times in 100.', { town: nameOf(k), o: odds })], single.map((/** @type {any} */ x) => [`${x.n} (${kinLine(x)})`, () => {
        if (!c.once(k, 'wed')) return;
        c.doing(k, 'wed');
        if (roll() * 100 >= odds) { o.say(t('dff.town.wedNo', 'They thank you, and say no. Ask another day.')); return; }
        x.wed = nameOf(k); K().wed[p] = 1; (S().ties[k] ??= {}).a = 1; delete S().ties[k].e; if (rep(k) < 10) setRep(k, 10); x.op = L.clamp(x.op + (x.tr.includes(10) ? 10 : -5), -100, 100);
        news(t('dff.town.wedYes', '{n} is wed into the house of {town}. The two houses are allies.', { n: x.n, town: nameOf(k) }), true);
      }]));
    }]);
    if (!S().ties[k]?.v && myTowns().length && !dip().enemy(k)) {
      const up = rank() - C.seatRank(pl), odds = C.fealtyChance(opinion(k) + (c.crown().trust(p) - 40) / 2, myTowns().reduce((/** @type {number} */ s2, /** @type {string} */ x) => s2 + men(x), 0), men(k), up);
      if (up >= 1) rows.push([t('dff.town.rwFealty', 'Ask them to serve you ({o} in 100)', { o: odds }), () => {
        if (!c.once(k, 'bind')) return;
        c.doing(k, 'bind');
        if (roll() * 100 < odds) bind(k); else { opinionAdd(p, -6); o.say(t('dff.town.fealtyNo', '"I kneel to nobody of your rank." Be greater, or better liked.')); }
      }]);
    } else if (S().ties[k]?.v) rows.push([t('dff.town.rwFree', 'Release them from your service'), () => { delete S().ties[k].v; opinionAdd(p, 20); news(t('dff.town.vassalOut', '{town} serves you no more.', { town: nameOf(k) }), true); }]);
    rows.push(...c.crown().rowsFor(k));
    return rows;
  }
  function grant() {
    const h = H(), who = living().filter((/** @type {any} */ x) => x.id !== h?.head && !x.seat), what = myTowns().filter((/** @type {string} */ k) => k !== h?.k);
    if (!who.length || !what.length) { o.say(t('dff.town.grantNone', 'You need a second town to give, and one of your family to give it to.')); return; }
    list([t('dff.town.grantWhat', 'Which do you give? Its new lord serves you: a quarter of its taxes, and its soldiers when you call.')], what.map((/** @type {string} */ k) => [nameOf(k), () => list([t('dff.town.grantWho', 'Who is to hold {town}?', { town: nameOf(k) })], who.map((/** @type {any} */ x) => [`${x.n} (${kinLine(x)})`, () => {
      const r = c.open_(k);
      r.l = { p: x.seed, n: kinName(x), kin: 1 }; delete r.w; delete r.g; delete r.own; x.seat = 1; x.op = L.clamp(x.op + 30, -100, 100);
      S().ties[k] = { a: 1, v: 1 }; tell(k);
      news(t('dff.town.granted', '{n} is lord of {town} now, and serves you.', { n: kinName(x), town: nameOf(k) }), true);
    }]))]));
  }
  function kinPage(/** @type {any} */ x) {
    const rows = /** @type {[string, () => void][]} */ ([]), same = (/** @type {string} */ what) => { const key = `${what} ${x.id}`; if (S().did[key] === today()) { o.say(t('dff.town.once', 'You have done what you can here today. Come back tomorrow.')); return false; } S().did[key] = today(); return true; };
    rows.push([t('dff.town.knTalk', 'Spend the day with them'), () => { if (!same('kin')) return; const n = 4 + Math.round(o.personality() / 20) + (C.natures(mineTraits(), x.tr) > 0 ? 3 : 0); x.op = L.clamp(x.op + n, -100, 100); o.say(t('dff.town.knTalked', '{n} is glad of you. (+{p})', { n: x.n, p: n })); }]);
    for (const job of C.ROLES) if (job !== x.job) rows.push([job === 'none' ? t('dff.town.knNoJob', 'Relieve them of their office') : t('dff.town.knJob', 'Make them {job} (skill {s} of 20)', { job: /** @type {any} */ (JOB())[job], s: skillAt(x, job) }), () => {
      const was = job === 'none' ? null : holds(job);
      if (was) { was.job = 'none'; was.op = L.clamp(was.op - 8, -100, 100); }
      x.job = job; if (job !== 'none') x.op = L.clamp(x.op + 5, -100, 100);
      o.say(t('dff.town.knJobDone', '{n}: {job}.', { n: x.n, job: /** @type {any} */ (JOB())[job] }));
    }]);
    list([`${kinName(x)}: ${kinLine(x)}`, t('dff.town.knOp', 'What they think of you: {n}. Office: {job}.', { n: Math.round(x.op), job: /** @type {any} */ (JOB())[x.job] }) + (x.wed ? ` ${t('dff.town.knWed', 'Wed into the house of {town}.', { town: x.wed })}` : '')], rows);
  }
  function natureSheet() {
    const have = mineTraits();
    if (have.length >= C.TRAITS_EACH) { o.say(t('dff.town.trDone', 'You are who you are.')); return; }
    list([t('dff.town.trAsk', 'What are you like? Choose {n} more. Lords who share your nature like you; their opposites do not. It cannot be changed.', { n: C.TRAITS_EACH - have.length })],
      C.TRAITS.map((_, i) => i).filter((i) => !have.some((x) => x >> 1 === i >> 1)).map((i) => [`${TRAIT()[i]}${what(i)}`, () => { have.push(i); if (have.length < C.TRAITS_EACH) natureSheet(); }]));
  }
  /** What a trait does, in a few words. */
  function what(/** @type {number} */ i) {
    const d = /** @type {any} */ (C.TRAIT_DOES[i]), w = /** @type {any} */ ({ war: t('dff.town.dWar', 'soldiers'), tax: t('dff.town.dTax', 'taxes'), ally: t('dff.town.dAlly', 'alliances'), scheme: t('dff.town.dScheme', 'plots'), guard: t('dff.town.dGuard', 'safety from plots'), rep: t('dff.town.dRep', 'your name') });
    return ` (${Object.entries(d).map(([k, n]) => `${w[k]} ${Number(n) > 0 ? '+' : '-'}`).join(', ')})`;
  }

  // ---- the window's tabs
  const acts = c.acts;
  function houseView() {
    const h = H(), blocks = /** @type {any[]} */ ([]), r = rank(), need = C.RANK_AT[r + 1];
    const nature = { type: 'group', items: [{ type: 'text', h: t('dff.town.hNature', 'Your nature'), lines: [mineTraits().length ? traitWords(mineTraits()) : t('dff.town.natureNone', 'Not chosen yet.')] }, ...(mineTraits().length < C.TRAITS_EACH ? [{ type: 'acts', items: acts([[t('dff.town.natureAsk', 'Choose your nature'), natureSheet]]) }] : [])] };
    if (h) {
      const top = head(), next = nextHead(), all = living();
      blocks.push({ type: 'rows', h: t('dff.town.hHouse', 'House of {name}', { name: h.name }), items: all.map((/** @type {any} */ x) => ({ name: `${x.n}${x === top ? ` (${t('dff.town.headWord', 'head')})` : ''}`, meta: `${kinLine(x)}${x.job !== 'none' ? `, ${/** @type {any} */ (JOB())[x.job]}` : ''}`, act: () => kinPage(x) })) });
      const order = C.HEIR_LAWS[(C.HEIR_LAWS.indexOf(h.law) + 1) % 3];
      blocks.push({ type: 'group', items: [nature, { type: 'text', h: t('dff.town.hHeir', 'Succession'), lines: [
        top ? t(next?.id === 'me' ? 'dff.town.heirYou' : 'dff.town.heirIs', next?.id === 'me' ? '{head} holds {town}. By {law}, you are next.' : '{head} holds {town}. By {law}, {who} is next.', { head: top.n, town: nameOf(h.k), law: /** @type {any} */ (HEIR())[h.law], who: next?.name ?? '?' }) : t('dff.town.headIsYou', 'You are the head of your house.')] },
      ...(top ? [{ type: 'acts', items: acts([[t('dff.town.heirLaw', 'Ask for another law: {law}', { law: /** @type {any} */ (HEIR())[order] }), () => { if (top.op < 40) { o.say(t('dff.town.heirNo', '{n} will not hear of it. Be closer first (40).', { n: top.n })); return; } h.law = order; o.say(t('dff.town.heirYes', '{n} agrees: {law}.', { n: top.n, law: /** @type {any} */ (HEIR())[order] })); }]]) }] : [])] });
    } else blocks.push(nature, { type: 'acts', h: t('dff.town.hNoHouse', 'Your family'), items: acts([[t('dff.town.foundHouse', 'Seek out your family and their village'), () => { if (!found()) o.say(t('dff.town.noVillage', 'There is no village near for a family to hold.')); }]]) });
    const v = vassals();
    blocks.push({ type: 'group', items: [{ type: 'stats', h: t('dff.town.hTitle', 'Your title: {rank}', { rank: rankName(r) }), items: [{ label: t('dff.town.landWord', 'Lands and vassals'), value: Math.floor(worth()), max: need ?? Math.floor(worth()), text: need ? t('dff.town.landTo', '{n} of {m} to be a {rank}', { n: Math.floor(worth()), m: need, rank: rankName(r + 1) }) : String(Math.floor(worth())), ink: '#e0b03a' }] },
      { type: 'text', lines: [t('dff.town.landHow', 'A village counts 1, a town 3, a city 8, a vassal half.'), ...(over() ? [t('dff.town.landOver', 'You hold {n} more than you can rule well: less gold, and grumbling. Give one away.', { n: over() })] : [])] }, { type: 'acts', items: acts([[t('dff.town.grant', 'Give a town to one of the family'), grant]]) }] });
    const chain = myTowns().slice(0, 6).map((/** @type {string} */ k) => { const l = liege(k); return { stance: 'mine', name: nameOf(k), meta: owesLiege(k) ? t('dff.town.under', 'under {town}', { town: nameOf(/** @type {string} */ (l)) }) : t('dff.town.underNone', 'answers to nobody') }; });
    blocks.push({ type: 'group', items: [{ type: 'rows', h: t('dff.town.hUnder', 'Who serves whom'), items: [...chain, ...v.map((k) => ({ stance: 'ally', name: nameOf(k), meta: t('dff.town.serves', 'serves you, {n}', { n: opinion(k) }) }))].concat(chain.length || v.length ? [] : [{ stance: 'neutral', name: t('dff.town.noLands', 'You are lord of no settlement.'), meta: '' }]) },
      ...(myTowns().some(owesLiege) ? [{ type: 'acts', items: acts([[t('dff.town.freeLiege', 'Refuse to pay your liege'), () => list([t('dff.town.freeAsk', 'You keep the tenth they take, and make an enemy of every one of them.')], [[t('dff.town.yes', 'Yes'), () => { const all = new Set(myTowns().filter(owesLiege).map(liege)); K().free = 1; for (const l of all) { addRep(/** @type {string} */ (l), -20); dip().offend(/** @type {string} */ (l)); } news(t('dff.town.freed', 'You bow to nobody now.'), true); }]])]]) }] : [])] });
    return blocks;
  }
  function plotView() {
    const blocks = /** @type {any[]} */ ([]), court = K(), near = dip().known().filter((/** @type {string} */ k) => person(k) != null).slice(0, 24);
    blocks.push({ type: 'stats', wide: true, h: t('dff.town.hPlots', 'Plans in hand ({n} of {m})', { n: court.plots.length, m: C.PLOTS_MOST }), items: court.plots.length ? court.plots.map((/** @type {any} */ x) => ({ label: `${/** @type {any} */ (PLOT())[x.kind]}: ${c.lordName(lord(x.k), place(x.k).region)}, ${nameOf(x.k)}`, value: Math.round(x.pr), max: 100, text: `${Math.min(99, Math.round(x.pr))}%`, ink: '#9a5fc0' })) : [{ label: t('dff.town.noPlots', 'None. Choose a lord below.'), value: 0, max: 0, text: '' }] });
    const land = o.people?.(o.region()), agents = Object.keys(court.eyes ?? {}).filter(eyes);
    const side = (/** @type {'crown'|'forebear'} */ x) => () => {
      if (court.turned && today() - court.turned < U.SIDE_REST) { o.say(t('dff.town.sideRest', 'You have only just taken a side. Wait {d} days.', { d: U.SIDE_REST - (today() - court.turned) })); return; }
      if (court.side === x) delete court.side; else court.side = x;
      court.turned = today();
      news(court.side ? t('dff.town.sideSet', 'You stand with the {side} now, and all Hammerfell hears of it.', { side: SIDES()[x] }) : t('dff.town.sideNone', 'You stand with neither the Crowns nor the Forebears.'), true);
    };
    blocks.push({ type: 'text', wide: true, lines: [land === 1 ? t('dff.town.inHammer', 'In Hammerfell the Crowns and the Forebears fight in the dark: burned stores, false flags, and spies among the merchants.') : land === 0 ? t('dff.town.inHighRock', 'In High Rock the courts fight with letters: spymasters, blackmail, and informants among the knights.') : t('dff.town.inOther', 'Every court has its secrets.')] });
    if (land === 1 || court.side) blocks.push({ type: 'acts', wide: true, h: t('dff.town.hSide', 'Crowns or Forebears'), items: /** @type {const} */ (['crown', 'forebear']).map((x) => ({ label: court.side === x ? t('dff.town.sideOn', 'You stand with the {side}', { side: SIDES()[x] }) : t('dff.town.sideTake', 'Stand with the {side}', { side: SIDES()[x] }), kind: court.side === x ? 'main' : '', act: side(x) })) });
    blocks.push({ type: 'group', wide: true, items: [{ type: 'rows', h: t('dff.town.hRings', 'Smugglers and informants'), items: [...rings().map((k) => ({ stance: 'mine', name: nameOf(k), meta: t('dff.town.ringRow', 'smuggler ring') })), ...agents.map((k) => ({ stance: 'ally', name: nameOf(k), meta: t('dff.town.eyesRow', 'informant, {d} days left', { d: court.eyes[k] - today() }) })),
      ...(spiesTax() ? [{ stance: 'ally', name: t('dff.town.spiesRow', 'Spies among the merchants'), meta: t('dff.town.spiesLeft', '{d} days left', { d: court.spies - today() }) }] : [])].concat(rings().length || agents.length || spiesTax() ? [] : [/** @type {any} */ ({ name: t('dff.town.noneRings', 'None. Choose a lord below, and plan something in secret.') })]) },
    ...((court.loot ?? 0) >= 1 ? [{ type: 'acts', items: [{ label: t('dff.town.ringGold', 'Take the smugglers\' gold ({g})', { g: Math.floor(court.loot) }), kind: 'main', act: () => { const g = Math.floor(court.loot); court.loot = 0; o.give(g); o.say(t('dff.town.ringPaid', '{g} gold, and no questions.', { g })); } }] }] : [])] });
    blocks.push({ type: 'rows', h: t('dff.town.hOpinions', 'What lords think of you'), items: near.map((/** @type {string} */ k) => { const n = opinion(k); return { stance: n >= 20 ? 'ally' : n <= -20 ? 'enemy' : 'neutral', name: `${c.lordName(lord(k), place(k).region)}`, meta: `${n > 0 ? '+' : ''}${n}, ${nameOf(k)}`, act: () => lordPage(k) }; }) });
    const held = near.filter((/** @type {string} */ k) => K().hooks[/** @type {number} */ (person(k))]), known = near.filter((/** @type {string} */ k) => K().known[/** @type {number} */ (person(k))]);
    blocks.push({ type: 'group', items: [
      { type: 'text', h: t('dff.town.hPower', 'Your hand in this'), lines: [t('dff.town.powerIs', 'Skill at plots: {p} of 100. Safety from others\': {g} of 100.', { p: power(), g: guard() })] },
      { type: 'rows', h: t('dff.town.hHooks', 'Hooks you hold'), items: held.length ? held.map((/** @type {string} */ k) => ({ name: nameOf(k), meta: K().hooks[/** @type {number} */ (person(k))].s ? t('dff.town.strongWord', 'strong') : t('dff.town.weakWord', 'one favour'), act: () => hookPage(k) })) : [{ name: t('dff.town.noneWord', 'None') }] },
      { type: 'text', h: t('dff.town.hSecrets', 'Secrets you know'), lines: known.length ? known.map((/** @type {string} */ k) => { const s = C.secretOf(/** @type {number} */ (person(k))); return s == null ? t('dff.town.cleanRow', '{town}: nothing to hide', { town: nameOf(k) }) : t('dff.town.secretRow', 'The lord of {town} {secret}.', { town: nameOf(k), secret: SECRET()[s] }); }) : [t('dff.town.noneWord', 'None')] }] });
    return blocks;
  }
  /** One lord: their nature, why they think what they do of the player, what they think of the neighbours, and what can be done. */
  function lordPage(/** @type {string} */ k) {
    const p = /** @type {number} */ (person(k)), pl = place(k);
    const others = L.reachOf(pl, inRegion(pl.region)).slice(0, 8).map(L.keyOf).filter((/** @type {string} */ x) => person(x) != null).map((/** @type {string} */ x) => [x, c.realm?.()?.think(p, person(x)) ?? C.lordsThink(p, /** @type {number} */ (person(x)))]).sort((/** @type {any} */ a, /** @type {any} */ b) => b[1] - a[1]);
    list([`${c.lordName(lord(k), pl.region)}, ${nameOf(k)}: ${traitWords(C.traitsOf(p))}`,
      t('dff.town.opIs', 'Thinks of you: {n}.', { n: opinion(k) }) + ` ${reasons(k).map(([why, n]) => `${why} ${n > 0 ? '+' : ''}${n}`).join(', ')}`,
      ...(others.length ? [t('dff.town.opOthers', 'Likes best {a} ({x}), least {b} ({y}).', { a: nameOf(others[0][0]), x: others[0][1], b: nameOf(others[others.length - 1][0]), y: others[others.length - 1][1] })] : [])],
    [...rowsFor(k), [t('dff.town.rwDip', 'Diplomacy'), () => dip().talk(k)]]);
  }
  return { found, day, keeps, opinion, reasons, person, rowsFor, houseView, plotView, traitWords, rank, rankName, vassals, liege, head, power, help, opinionAdd, plotPage, hookPage, guard, eyesEdge, spiesTax, nextHead, kinDies, unseat, plotAgainst, bind, startPlot,
    /** What the player's traits and marshal add to an army, of 100. */
    warEdge: () => C.does(mineTraits(), 'war') + help('marshal') + (st()?.lords.gives('war') ?? 0) * 0.5, allyEdge: () => C.does(mineTraits(), 'ally') };
}
