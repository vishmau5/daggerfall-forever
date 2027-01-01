// @ts-check
// THE ANNALS, THE LAW (Daggerfall Ultimate): what has happened in the world, before the player and since. Pure: townAnnals.js plays it.
//
// An event is { id, d day | y year, t its kind, x the names in it, k the settlement, r the region, c the event it came of }. The hundred years
// before the game are worked out of each region's own number and never kept; what happens in play is written down, and the oldest forgotten.
// A settlement's record carries the state the world has put it in, `ws`: { s: 'hunger'|'chief'|'empty', d since, u until, n food still wanted, e its event }.
import { t } from '../textManager.js';
import { mix } from '../cityEvents/cityEventLaw.js';
import { AGE_KINDS, cleanSettings } from './agesLaw.js';

export const EVENTS_MOST = 260, PAST_YEARS = 100;
export const HUNGER_DAYS = 30, EMPTY_DAYS = 45, THRONE_DAYS = 30;
export const STATES = Object.freeze(['hunger', 'chief', 'empty']);
/** Food a starving settlement wants, and what one of it costs in gold. */
export const foodWanted = (/** @type {number} */ folk) => Math.max(4, Math.ceil(folk / 14)), GRAIN_PRICE = 25;
/** What a counter asks for there. */
export const statePrice = (/** @type {any} */ ws) => (ws?.s === 'hunger' ? 1.3 : ws?.s === 'chief' ? 1.2 : 1);
/** The share of its people still in the street, by its villagers left. A few always stay. */
export const streetShare = (/** @type {number} */ now, /** @type {number} */ all, /** @type {any} */ ws) => (ws?.s === 'empty' ? 0.05 : Math.max(0.15, Math.min(1, now / Math.max(1, all))) * (ws ? 0.8 : 1));

const isObj = (/** @type {any} */ v) => !!v && typeof v === 'object' && !Array.isArray(v);
export function cleanState(/** @type {any} */ w) {
  if (!isObj(w) || !STATES.includes(w.s) || !Number.isInteger(w.d)) return null;
  return { s: w.s, d: w.d, ...(Number.isInteger(w.u) ? { u: w.u } : {}), ...(w.n > 0 ? { n: Math.min(500, Math.ceil(w.n)) } : {}), ...(typeof w.e === 'string' ? { e: w.e.slice(0, 40) } : {}) };
}
/** ev what happened   th { region: { d, u until the seat is filled, e } } crowns nobody wears   sd the past's number */
/** w how the ages are made   rl { work: { s: 'found' | 'kept', k } | { s: 'held', f a figure } } what has become of the great works since */
export const freshAnnals = () => /** @type {any} */ ({ ev: /** @type {any[]} */ ([]), th: /** @type {Record<string, any>} */ ({}), sd: 0 });
export function cleanEvent(/** @type {any} */ e) {
  if (!isObj(e) || typeof e.id !== 'string' || !(e.t in KINDS()) || !Number.isInteger(e.d)) return null;
  const x = Object.fromEntries(Object.entries(isObj(e.x) ? e.x : {}).slice(0, 8).map(([k, v]) => [String(k).slice(0, 8), typeof v === 'number' ? v : String(v ?? '').slice(0, 60)]));
  return { id: e.id.slice(0, 40), d: e.d, t: e.t, x, ...(typeof e.k === 'string' ? { k: e.k.slice(0, 12) } : {}), ...(Number.isInteger(e.r) ? { r: e.r } : {}), ...(typeof e.c === 'string' ? { c: e.c.slice(0, 40) } : {}) };
}
export function cleanAnnals(/** @type {any} */ v) {
  const a = freshAnnals();
  if (!isObj(v)) return a;
  if (Number.isInteger(v.sd)) a.sd = v.sd;
  if (isObj(v.w)) a.w = cleanSettings(v.w);
  if (isObj(v.rl)) { const rl = Object.fromEntries(Object.entries(v.rl).filter(([k, x]) => /^\d{1,2}$/.test(k) && isObj(x) && (x.s === 'found' || (x.s === 'kept' && typeof x.k === 'string') || (x.s === 'held' && typeof x.f === 'string'))).map(([k, x]) => [k, x.s === 'found' ? { s: 'found' } : x.s === 'held' ? { s: 'held', f: x.f.slice(0, 12) } : { s: 'kept', k: x.k.slice(0, 12) }])); if (Object.keys(rl).length) a.rl = rl; }
  if (Array.isArray(v.ev)) a.ev = v.ev.map(cleanEvent).filter(Boolean).slice(-EVENTS_MOST);
  for (const [r, x] of Object.entries(v.th ?? {})) if (/^\d+$/.test(r) && isObj(x) && Number.isInteger(x.d) && Number.isInteger(x.u)) a.th[r] = { d: x.d, u: x.u, ...(typeof x.e === 'string' ? { e: x.e.slice(0, 40) } : {}) };
  return a;
}

// ---- the kinds of event: a title, and what is told of it
/** @type {Record<string, [string, string]>|null} */ let kinds = null;
export function KINDS() {
  return (kinds ??= {
    .../** @type {any} */ (AGE_KINDS),   // the ages before (agesLaw.js), and its great works found again
    // in play
    fell: ['Fall of {town}', '{by} conquered {town}. {now} rules it in place of {was}.'], youtook: ['{by} takes {town}', '{by} took {town} by force, and {was} lost the seat.'], sack: ['Sack of {town}', '{who} from {by} sacked {town} and left {n} dead.'],
    hunger: ['Famine in {town}', 'The stores of {town} ran empty, and its people began to starve.'], fed: ['{by} feeds {town}', '{by} brought food to {town} and ended the famine there.'], hungerend: ['Bread in {town}', 'The famine in {town} came to an end by itself, after many had died or left.'],
    chief: ['{by} seizes {town}', '{by} and a band of outlaws took {town} and ruled it by fear.'], freed: ['{by} frees {town}', '{by} broke the outlaws of {who} and gave {town} back to its people.'], freealone: ['{town} is free', 'The people of {town} threw out their masters and chose a lord of their own.'],
    empty: ['{town} is abandoned', 'The last families of {town} packed what they had and left. Only a handful stayed.'], settled: ['{town} lives again', 'Settlers came back to {town} and lit its hearths.'], yousettled: ['{by} resettles {town}', '{by} paid for settlers, and {town} lives again.'],
    kingdead: ['Death of {king}', '{king} of {land} is dead: {how}. No one sits on the throne.'], crowned: ['{king} is crowned', '{king} was crowned in {land}, and the lords bent the knee.'], usurped: ['{by} takes the crown', 'The soldiers of {by} marched into {town} and put {king} on the throne of {land}.'],
    lorddead: ['Death of {was}', '{was}, who ruled {town}, was found dead. {now} took the seat.'], executed: ['Execution of {was}', '{by} beat the soldiers of {town} and had {was} put to death in the square.'], land: ['{town} is won back', '{by} drove {who} out of {town}, and settlers followed.'],
    civil: ['Rising against {by}', 'Lords sworn to {by} rose together for {who}, and the realm broke in two.'],   // realmWar.js
    kwar: ['{a} against {b}', 'War broke out between {a} and {b}.'], kpeace: ['Peace: {a} and {b}', 'The war of {a} against {b} came to an end. {won}'], feudwar: ['{a} marches on {b}', '{a} marched on {b} to settle an old quarrel.'], held: ['{b} holds', '{b} threw back the soldiers of {a}.'],
    kpact: ['Pact of {a} and {b}', 'The crowns of {a} and {b} swore to stand together in war.'], kwed: ['Wedding of {a} and {b}', 'The heirs of {a} and {b} were married, and the soldiers went home.'], kbetray: ['{a} breaks its oath', 'The crown of {a} broke its sworn word and turned on {b}.'], kknife: ['A knife from {a}', 'The crown of {a} sent a killer after {foe}. The killer did not come back.'],   // the kings' courts (kingCourts.js)
    // the sagas (sagaLaw.js)
    sgkill: ['Killing of {of}', '{by} killed {of} in {town}.'], sgoath: ['Oath of {who}', '{who} of {town}, {rel} of {of}, swore to kill {foe}.'], sgtrain: ['{who} learns to fight', '{who} sold everything, bought a blade, and learned to use it on {foe}.'], sggaveup: ['{who} goes home', '{who} could not find {foe}, and went home to {town}.'],
    sgslain: ['Death of {who}', '{who} came to avenge {of}, and died at the hand of {foe}.'], sgpaid: ['Blood money for {of}', '{foe} paid {who} {n} gold for the death of {of}.'], sgforgave: ['{who} forgives', '{who} forgave {foe} for the death of {of}.'], sgmissed: ['{foe} gets away', '{foe} got away from {who}, who went to look for friends.'], sgspared: ['Mercy for {who}', '{foe} beat {who} in a fight, and put the blade away.'],
    sgroad: ['{who} takes to the road', '{who} left {town} with nothing, and joined the outlaws.'], sghanged: ['End of {who}', '{who} was caught stealing and hanged near {town}.'], sgband: ['Friends of {who}', '{who} began to gather friends to free {town}.'], sgfree: ['{who} frees {town}', '{who} killed {chief}, freed {town}, and was made its lord.'], sgfell: ['Death of {who}', '{who} tried to free {town}, and was killed by {chief}.'],
    sgexile: ['{who} in exile', '{who} went from door to door asking for soldiers to win back {town}.'], sgclaim: ['{who} comes back', '{who} marched on {town} with {n} soldiers of {by} to take back the seat.'], sgquit: ['{who} gives up', '{who} gave up on {town} and took up farming.'], sgthanks: ['Thanks of {who}', '{who} of {town} found {foe} and gave thanks for everyone.'],
    // beaten, not dead (systems/downfall/downfallLaw.js)
    dfrobbed: ['{who} robs {foe}', '{who} beat {foe} and left with everything worth having.'], dftaken: ['{foe} in chains', '{who} took {foe} prisoner and asked for a ransom.'], dfthrown: ['{foe} on the road', '{who} got tired of {foe} and threw the prisoner out on the road.'], dfransom: ['Ransom of {foe}', 'The ransom was paid, and {who} let {foe} go.'],
    dfescaped: ['Escape of {foe}', '{foe} slipped away from {who} in the dark.'], dfrescue: ['Rescue of {foe}', 'A friend cut {foe} loose from the camp of {who}.'], dftalked: ['{foe} talks', '{foe} talked the way out of the camp of {who}.'], dfworked: ['{foe} at work', '{foe} cut wood for {who} and was let go.'], dfbroke: ['End of {who}', '{foe} broke loose and killed {who} and the whole band.'],
    dfback: ['{foe} gets even', '{foe} found {who} and took back what was stolen.'], dfbought: ['{foe} buys back', '{foe} paid {who} for what {who} had stolen.'], dfsold: ['{who} gets rich', '{who} sold what was stolen from {foe} and went to sea.'], sgdone: ['{who} is avenged', '{who} struck {foe} down, left the body for dead, and went home to {town}.'],
    // the world's people (systems/worldSim/)
    fgdied: ['Death of {who}', '{who} of {town} died at the age of {n}.'], fgduel: ['{by} kills {who}', '{by} and {who} drew on each other near {town}. {who} did not get up.'], fgwed: ['Wedding of {who} and {by}', '{who} and {by} were married in {town}.'], fgfound: ['{who} finds {work}', '{who} of {town} dug {work} out of the ground and carries it now.'],
    // the years before
    crown: ['{king} is crowned', '{king} came to the throne of {land}.'], kage: ['Death of {king}', '{king} of {land} died old, in bed.'], kbattle: ['Death of {king}', '{king} of {land} fell in battle, sword in hand.'], kbeast: ['Death of {king}', '{king} of {land} rode out to hunt and was killed by {what}.'],
    kpoison: ['Murder of {king}', '{king} of {land} was poisoned at table. {by}, lord of {town}, had paid the cook.'], avenged: ['Vengeance on {by}', '{king} took {town} and had {by} hanged from its gate for the murder of a king.'],
    pwar: ['War with {b}', '{a} and {b} went to war over {why}. {won} won it.'], razed: ['Burning of {town}', 'Soldiers of {by} burned {town} to the ground.'], orphan: ['{who} takes to the road', '{who} saw {town} burn as a child, and grew up to lead outlaws against everyone who wore a crown.'],
    orphanend: ['End of {who}', '{who} was caught near {town} and hanged. Some still leave flowers there.'], orphanrule: ['{who} the lord', '{who} took {town} with a band of outlaws, ruled it well, and died its lord.'],
    raid: ['{a} raids {b}', '{a} raided {b} over {why}, and killed the lord\'s own son.'], raidback: ['{b} answers', '{b} burned the fields of {a} in return. The two have hated each other since.'], raidpeace: ['Wedding of {a} and {b}', 'A wedding ended the feud of {a} and {b}, though nobody danced.'],
    plague: ['Plague in {land}', 'A plague came to {land}. In {town} there were not enough left to bury the dead.'], healer: ['{who} of {town}', '{who} stayed in {town} when the priests had fled, and nursed the sick until the plague was gone.'],
    want: ['The hungry year', 'The harvest failed all over {land}.'], rising: ['Rising in {town}', 'The hungry people of {town} broke into the granary of {by} and threw their lord in the river.'],
    beast: ['{what} at {town}', '{what} came down on {town} and nobody could kill it.'], slayer: ['{who} the slayer', '{who} killed {what} of {town}, alone, and was given a farm and a song.'], slayerend: ['Death of {who}', '{who}, who had killed {what}, died {how}.'],
    betony: ['Cryngaine Field', 'The War of Betony ended at Cryngaine Field. King Lysandus of Daggerfall and King Camaron of Sentinel both died there.'],
  });
}
const WORDS = () => ({
  why: [t('dff.an.wWater', 'a river'), t('dff.an.wToll', 'a toll on the road'), t('dff.an.wBride', 'a broken promise of marriage'), t('dff.an.wInsult', 'an insult at a feast'), t('dff.an.wBorder', 'the border'), t('dff.an.wHeir', 'an inheritance'), t('dff.an.wCattle', 'stolen cattle')],
  what: [t('dff.an.bWolf', 'a werewolf'), t('dff.an.bGiant', 'a giant'), t('dff.an.bVampire', 'a vampire'), t('dff.an.bLich', 'a lich'), t('dff.an.bWyrm', 'a dragonling'), t('dff.an.bDaedra', 'a Daedra')],
  hunt: [t('dff.an.hBoar', 'a boar'), t('dff.an.hBear', 'a bear'), t('dff.an.hOrcs', 'orcs')],
  end: [t('dff.an.eInn', 'in a tavern fight over a game of dice'), t('dff.an.eOld', 'old and quarrelsome, with many grandchildren'), t('dff.an.eQuest', 'on another hunt, and was never found'), t('dff.an.ePoor', 'poor, having sold the farm')],
});
const cap = (/** @type {string} */ s) => s.charAt(0).toUpperCase() + s.slice(1);
export const titleOf = (/** @type {any} */ e) => cap(t(`dff.an.t.${e.t}`, KINDS()[e.t][0], e.x));
export const textOf = (/** @type {any} */ e) => cap(t(`dff.an.x.${e.t}`, KINDS()[e.t][1], e.x));

/**
 * The hundred years before `year` in a region: the same whenever it is asked. `lands` its neighbours [{ r, name }], `towns` [{ k, name, type }],
 * `person(seed)` a full name, `ruler` who sits there as the game begins, `seatName` the capital.
 * @param {{ seed: number, region: number, name: string, year: number, lands: { r: number, name: string }[], towns: { k: string, name: string, type: number }[], seatName: string|null, person: (seed: number) => string, ruler: string|null }} o
 * @returns {{ events: any[], feuds: { a: string, b: string, e: string }[] }}
 */
export function pastOf(o) {
  const base = mix(o.seed, o.region + 1), roll = (/** @type {number} */ i, /** @type {number} */ n) => mix(base, i) % n, from = o.year - PAST_YEARS, W = WORDS(), out = /** @type {any[]} */ ([]), feuds = /** @type {any[]} */ ([]);
  const small = o.towns.filter((p) => p.name !== o.seatName), town = (/** @type {number} */ i) => small[roll(i, small.length)], who = (/** @type {number} */ i) => o.person(mix(base, 5000 + i));
  const add = (/** @type {number} */ y, /** @type {string} */ kind, /** @type {any} */ x, /** @type {string|undefined} */ k = undefined, /** @type {any} */ c = null) => { if (y >= o.year) return null; const e = { id: `p${o.region}.${out.length}`, y, t: kind, x, r: o.region, ...(k ? { k } : {}), ...(c ? { c: c.id } : {}) }; out.push(e); return e; };
  if (!small.length) return { events: out, feuds };
  const land = o.name, betony = o.year > 403 && from < 403 && (land === 'Daggerfall' || land === 'Sentinel');
  // the crown
  if (o.seatName) {
    const royal = (/** @type {number} */ i) => { const p = mix(base, 5000 + i); return p & 1 ? t('dff.town.kgQueen', 'Queen {name}', { name: o.person(p) }) : t('dff.town.kgKing', 'King {name}', { name: o.person(p) }); };
    let y = from + roll(1, 6), i = 0, king = royal(100), cause = /** @type {any} */ (null);
    for (; i < 9; i++) {
      const last = betony ? 403 : o.year - 3 - roll(2, 9);
      let end = y + 11 + roll(10 + i, 22);
      const final = end >= last - 6;
      if (final) end = last;
      if (final && betony) king = land === 'Daggerfall' ? 'King Lysandus' : 'King Camaron';
      const up = add(y, 'crown', { king, land }, undefined, cause);
      const next = final ? o.ruler ?? royal(200) : royal(101 + i), how = roll(40 + i, 100), k = town(60 + i);
      let gone;
      if (final && betony) gone = add(403, 'betony', {}, undefined, up);
      else if (how < 45) gone = add(end, 'kage', { king, land }, undefined, up);
      else if (how < 62) gone = add(end, 'kbattle', { king, land }, undefined, up);
      else if (how < 74) gone = add(end, 'kbeast', { king, land, what: W.hunt[roll(80 + i, W.hunt.length)] }, undefined, up);
      else { const by = who(300 + i); gone = add(end, 'kpoison', { king, land, by, town: k.name }, k.k, up); add(end + 1 + roll(90 + i, 3), 'avenged', { king: next, by, town: k.name }, k.k, gone); }
      cause = gone; king = next; y = end;
      if (final) { add(y, 'crown', { king, land }, undefined, cause); break; }
    }
  }
  // wars with the neighbours: one roll for the pair, so both lands tell the same war
  for (const n of o.lands.slice(0, 5)) {
    const lo = Math.min(n.r, o.region), pr = mix(mix(o.seed, lo * 97 + Math.max(n.r, o.region)), 0x3e1);
    if (pr % 100 >= 45 || (betony && (n.name === 'Daggerfall' || n.name === 'Sentinel'))) continue;
    const y = from + 6 + (mix(pr, 1) % (PAST_YEARS - 20)), lost = (mix(pr, 2) & 1) === (lo === o.region ? 1 : 0);
    const w = add(y, 'pwar', { a: land, b: n.name, why: W.why[mix(pr, 3) % W.why.length], won: lost ? n.name : land });
    if (!lost || !w) continue;
    const k = town(400 + n.r), hurt = add(y + 1, 'razed', { town: k.name, by: n.name }, k.k, w), child = who(410 + n.r), grown = hurt && roll(420 + n.r, 100) < 70 ? add(y + 14 + roll(430 + n.r, 6), 'orphan', { who: child, town: k.name }, k.k, hurt) : null;
    if (grown) { const at = town(440 + n.r), won = roll(450 + n.r, 3) === 0; add(grown.y + 3 + roll(460 + n.r, 9), won ? 'orphanrule' : 'orphanend', { who: child, town: at.name }, at.k, grown); }
  }
  // feuds of its towns: those no wedding ended are carried into the game
  for (let i = 0; i < Math.min(3, Math.floor(small.length / 2)); i++) {
    const a = town(500 + i), b = small[(small.indexOf(a) + 1 + roll(510 + i, Math.min(6, small.length - 1))) % small.length];
    if (a === b) continue;
    const x = { a: a.name, b: b.name }, y = from + 30 + roll(520 + i, 64), one = add(y, 'raid', { ...x, why: W.why[roll(530 + i, W.why.length)] }, b.k), two = one && add(y + 1 + roll(540 + i, 4), 'raidback', x, a.k, one);
    if (!two) continue;
    if (roll(550 + i, 100) < 30) add(two.y + 5 + roll(560 + i, 8), 'raidpeace', x, a.k, two); else feuds.push({ a: a.k, b: b.k, e: two.id });
  }
  if (roll(600, 100) < 70) { const k = town(601), y = from + 5 + roll(602, 88), p = add(y, 'plague', { land, town: k.name }, k.k); add(y + 1, 'healer', { who: who(603), town: k.name }, k.k, p); }
  if (roll(610, 100) < 75) { const k = town(611), y = from + 5 + roll(612, 90), h = add(y, 'want', { land }); add(y, 'rising', { town: k.name, by: who(613) }, k.k, h); }
  for (let i = 0; i < 2; i++) if (roll(620 + i, 100) < 65) {
    const k = town(630 + i), y = from + 8 + roll(640 + i, 82), what = W.what[roll(650 + i, W.what.length)], hero = who(660 + i), b = add(y, 'beast', { what, town: k.name }, k.k), s = add(y + 1 + roll(670 + i, 3), 'slayer', { who: hero, what, town: k.name }, k.k, b);
    if (s) add(s.y + 4 + roll(680 + i, 30), 'slayerend', { who: hero, what, how: W.end[roll(690 + i, W.end.length)] }, k.k, s);
  }
  return { events: out.sort((p, q) => p.y - q.y || Number(p.id.split('.')[1]) - Number(q.id.split('.')[1])), feuds };
}
/** What an event at a place may have come of: the kinds that lead to it. */
export const COMES_OF = Object.freeze(/** @type {Record<string, string[]>} */ ({
  hunger: ['sack', 'fell', 'youtook', 'empty', 'held'], chief: ['hunger', 'sack', 'fell', 'executed', 'lorddead', 'held'], empty: ['hunger', 'sack', 'chief', 'fell'], fed: ['hunger'], hungerend: ['hunger'], freed: ['chief'], freealone: ['chief', 'fell'],
  settled: ['empty'], yousettled: ['empty'], fell: ['feudwar', 'chief', 'hunger'], youtook: ['chief', 'executed', 'empty', 'hunger'], held: ['feudwar'], sack: ['hunger', 'fell'], crowned: ['kingdead'], usurped: ['kingdead'], kpeace: ['kwar'], kwar: ['kbetray'], lorddead: ['fell'], executed: ['chief', 'fell'], kingdead: ['executed', 'usurped'],
}));
