// @ts-check
// THE GAMBITS' PAGE (Daggerfall Ultimate): who fights by which list, and the lists themselves - written, tried, copied, kept and handed on. gambitLaw.js
// holds the rules of it, gambitBrain.js reads them in the fight.
import { t } from '../textManager.js';
import { registerModSaveData } from '../modSaveData.js';
import * as G from './gambitLaw.js';

export const GAMBIT_VENDOR = 'dff-gambits', LIB_MAX = 12;
const KEY = /^[\w:.~-]{1,60}$/;
const clean = (/** @type {any} */ d) => ({ p: Object.fromEntries(Object.entries(d?.p && typeof d.p === 'object' ? d.p : {}).filter(([k]) => KEY.test(k) && k !== '__proto__').slice(0, 60).map(([k, v]) => [k, G.cleanProfile(v)]).filter((x) => x[1])), lead: typeof d?.lead === 'string' && KEY.test(d.lead) ? d.lead : null,
  lib: (Array.isArray(d?.lib) ? d.lib : []).slice(0, LIB_MAX).map((/** @type {any} */ l) => G.cleanProfile({ l: [l] })?.l[0]).filter((/** @type {any} */ l) => l?.r.length) });
let _s = /** @type {any} */ (clean(null)), born = /** @type {Map<string, any>} */ (new Map());
registerModSaveData(GAMBIT_VENDOR, { newSaveData: () => clean(null), getSaveData: () => JSON.parse(JSON.stringify(_s)), restoreSaveData: (/** @type {any} */ d) => { _s = clean(d); born = new Map(); } });
export const gambitRecord = () => _s;
export const leaderKey = () => _s.lead;
/** Whose list: the one written, or the one they were born with until it is touched. */
export function profileOf(/** @type {string} */ key, /** @type {any} */ who) {
  const kept = _s.p[key]; if (kept) return kept;
  let p = born.get(key);
  if (!p) born.set(key, p = String(key).startsWith('rank:') ? { on: 1, s: 0, l: [G.preset(rankList(key), who), G.preset('careful', who), G.preset('tank', who)] } : G.freshProfile(who));
  return p;
}
const rankList = (/** @type {string} */ k) => (k === 'rank:archer' ? 'archer' : k === 'rank:knight' ? 'tank' : k === 'rank:rogue' ? 'rogue' : 'line');
/** A list touched is a list kept. */
export function keep(/** @type {string} */ key, /** @type {any} */ p) { if (KEY.test(key)) _s.p[key] = p; }
export const rankWord = (/** @type {string} */ r) => ({ foot: t('dff.gb.rFoot', 'Foot soldiers'), archer: t('dff.gb.rArcher', 'Archers'), knight: t('dff.gb.rKnight', 'Knights'), shock: t('dff.gb.rShock', 'Shock troops'), horse: t('dff.gb.rHorse', 'Horsemen'), elite: t('dff.gb.rElite', 'School fighters'), rogue: t('dff.gb.rRogue', 'Hired bandits') }[r] ?? r);
export const RANKS = Object.freeze(['foot', 'archer', 'knight', 'shock', 'horse', 'elite', 'rogue']);

/**
 * `people()` [{ key, name, who, meta, unit? }] the followers; `ranks()` the soldiers' ranks, the same; `brain`; `window(ctrl)`; `say`; `on()`; `copy(text)`.
 * @param {any} o
 */
export function createGambitDesk(o) {
  let win = /** @type {any} */ (null), at = /** @type {string|null} */ (null);
  const act = (/** @type {string} */ label, /** @type {() => void} */ fn, kind = '') => ({ label, act: fn, kind });
  const all = () => [...o.people(), ...o.ranks()], find = (/** @type {string|null} */ k) => all().find((x) => x.key === k) ?? null;
  const say = (/** @type {string} */ s) => { if (win && !win.done) win.say(s); else o.say(s); };

  // ---- asked a step at a time
  /** A list of choices; one chosen may ask again. */
  const ask = (/** @type {string} */ head, /** @type {[string, () => void][]} */ rows) => win?.ask([head], rows);
  function askCond(/** @type {any} */ x, /** @type {(c: any) => void} */ done) {
    ask(t('dff.gb.askWho', 'If... who?'), G.WHO.map((w) => [G.whoWord(w), () => {
      const tests = Object.keys(G.TESTS).filter((q) => G.TESTS[q].w.includes(w));
      ask(`${G.whoWord(w)}...`, tests.map((q) => [G.testWord(q), () => {
        const T = G.TESTS[q], made = (/** @type {number} */ n) => done({ not: false, who: w, q, n });
        if (!T.n) made(0); else ask(`${G.whoWord(w)}: ${G.testWord(q)}`, T.n.map((n) => [G.testWord(q, n), () => made(n)]));
      }]));
    }]));
  }
  function askDeed(/** @type {any} */ x, /** @type {(d: string, n: number) => void} */ done, passive = false) {
    ask(t('dff.gb.askDo', 'Then... what?'), G.SHELVES.filter((g) => !passive || g !== 'plan').map((g) => [G.shelfWord(g), () => {
      const l = Object.keys(G.DEEDS).filter((d) => G.DEEDS[d].g === g), can = l.filter((d) => G.canDo(x.who, d)), not = l.filter((d) => !can.includes(d));
      ask(G.shelfWord(g), [...can.map((d) => /** @type {[string, () => void]} */ ([`${G.deedWord(d)}${G.costOf(d) ? ` \u25c6${G.costOf(d)}` : ''}`, () => { const n = G.DEEDS[d].n; if (!n) done(d, 0); else ask(G.deedWord(d), n.map((v) => [G.deedWord(d, v), () => done(d, v)])); }])),
        ...not.map((d) => /** @type {[string, () => void]} */ ([`${G.deedWord(d)} (${need(d)})`, () => say(t('dff.gb.cannot', '{name} cannot do this yet: {need}.', { name: x.name, need: need(d) }))]))]);
    }]));
  }
  const need = (/** @type {string} */ d) => { const D = G.DEEDS[d]; return D.magic ? t('dff.gb.needMagic', 'needs a spellcaster') : t('dff.gb.needSkill', 'needs {s} {n}', { s: ({ fight: t('dff.sq.fight', 'Fighting'), scout: t('dff.sq.scout', 'Scouting'), heal: t('dff.sq.heal', 'Healing') })[/** @type {string} */ (D.s)] ?? D.s, n: D.k }); };

  // ---- one of them
  function page(/** @type {any} */ x, /** @type {string|null} */ picked) {
    const p = profileOf(x.key, x.who), l = p.l[p.s], most = G.slotsOf(x.who.x), touch = () => { keep(x.key, p); if (x.unit) o.brain.calm(x.unit); };
    const m_ = /^([gq])(\d+)$/.exec(picked ?? ''), passive = m_?.[1] === 'q', book = passive ? (l.q ??= []) : l.r, rules = book.map((/** @type {string} */ r) => G.parse(r)), i = m_ ? Number(m_[2]) : -1, r = /** @type {any} */ (rules[i] ?? null), tag = passive ? 'q' : 'g';
    const put = (/** @type {any} */ rule_, at_ = i) => { book[at_] = G.write(rule_); touch(); }, tried = x.unit ? o.brain.trial(x.unit) : null, trial = passive ? null : tried;
    const move = (/** @type {number} */ by) => { const j = i + by; if (j < 0 || j >= book.length) return; [book[i], book[j]] = [book[j], book[i]]; touch(); win?.pick(`${tag}${j}`); };
    const add = () => askCond(x, (c) => askDeed(x, (d, n) => { l.r.push(G.write({ on: true, ev: '', w: [c], d, n, wait: 0, odds: 100, more: false })); touch(); win?.pick(`g${l.r.length - 1}`); }));
    const addQ = () => ask(t('dff.gb.askWhen', 'When does it answer?'), G.EVENTS.map((ev) => [G.eventWord(ev), () => askCond(x, (c) => askDeed(x, (d, n) => { (l.q ??= []).push(G.write({ on: true, ev, w: [c], d, n, wait: 0, odds: 100, more: false })); touch(); win?.pick(`q${l.q.length - 1}`); }, true))]));
    const row = G.rowOf(p, x.who), men = x.key.startsWith('rank:'), leads = _s.lead === x.key;
    const head = { type: 'acts', wide: true, items: [act(`\u2039 ${t('dff.gb.back', 'Everyone')}`, () => { at = null; win?.pick(null); }), act(p.on ? t('dff.gb.on', 'Gambits: on') : t('dff.gb.off', 'Gambits: off'), () => { p.on = p.on ? 0 : 1; touch(); }, p.on ? 'main' : ''),
      ...p.l.map((/** @type {any} */ q, /** @type {number} */ k) => act(`${k + 1}. ${q.n || t('dff.gb.listN', 'List {n}', { n: k + 1 })}`, () => { p.s = k; touch(); win?.pick(null); }, k === p.s ? 'main' : '')),
      act(t('dff.gb.behaveNow', 'Behaviour: {b}', { b: G.behaveWord(l.b) }), () => ask(t('dff.gb.askBehave', 'How should {name} act when no rule fits?', { name: x.name }), G.BEHAVIOURS.map((b) => [`${G.behaveWord(b)}: ${G.behaveHelp(b)}`, () => { l.b = b; touch(); }]))),
      ...(men ? [] : [act(row === 1 ? t('dff.gb.isFront', 'Row: front') : t('dff.gb.isBack', 'Row: back'), () => { p.row = row === 1 ? 2 : 1; touch(); }), act(leads ? t('dff.gb.isLead', 'Leader') : t('dff.gb.makeLead', 'Make leader'), () => { _s.lead = leads ? null : x.key; if (!leads) say(t('dff.gb.leads', '{name} leads: {what}.', { name: x.name, what: G.leadWord(G.leadOf(x.who)) })); }, leads ? 'main' : '')])] };
    const rowsOf = (/** @type {string[]} */ b, /** @type {string} */ k0, /** @type {number} */ cap, /** @type {string[]|null} */ tr) => b.map((z) => G.parse(z)).map((/** @type {any} */ q, /** @type {number} */ k) => ({ long: true, name: `${k + 1}. ${q.on ? '' : `(${t('dff.gb.wOff', 'turned off')}) `}${G.ruleWord(q)}${G.costOf(q.d) ? ` \u25c6${G.costOf(q.d)}` : ''}`, meta: k >= cap ? t('dff.gb.over', 'too many') : tr?.[k] && tr[k] !== 'unread' ? G.whyWord(tr[k], q) : '', stance: !q.on || k >= cap ? 'neutral' : tr?.[k] === 'done' ? 'mine' : G.canDo(x.who, q.d) ? 'ally' : 'enemy', key: `${k0}${k}`, on: tag === k0 && k === i }));
    const rows = { type: 'group', items: [{ type: 'rows', h: t('dff.gb.rules', 'Active: read from the top ({n} of {most})', { n: l.r.length, most }), items: [...rowsOf(l.r, 'g', most, tried), ...(l.r.length < most ? [{ name: `+ ${t('dff.gb.add', 'Add a rule')}`, act: add }] : [])] },
      { type: 'rows', h: t('dff.gb.passives', 'Passive: answers what happens ({n} of {most})', { n: (l.q ?? []).length, most: G.PASSIVES_MOST }), items: [...rowsOf(l.q ?? [], 'q', G.PASSIVES_MOST, null), ...((l.q ?? []).length < G.PASSIVES_MOST ? [{ name: `+ ${t('dff.gb.addQ', 'Add a passive')}`, act: addQ }] : [])] }] };
    if (r) return [head, rows, { type: 'stick', items: [
      { type: 'laws', one: true, h: passive ? t('dff.gb.passiveN', 'Passive {n}', { n: i + 1 }) : t('dff.gb.ruleN', 'Rule {n}', { n: i + 1 }), items: [
        ...(passive ? [{ label: t('dff.gb.when', 'When'), value: G.eventWord(r.ev), act: () => ask(t('dff.gb.askWhen', 'When does it answer?'), G.EVENTS.map((ev) => [G.eventWord(ev), () => { r.ev = ev; put(r); }])) }] : []),
        ...r.w.map((/** @type {any} */ c, /** @type {number} */ k) => ({ label: k ? t('dff.gb.andIf', 'and if') : t('dff.gb.if', 'If'), value: G.condWord(c), act: () => ask(G.condWord(c), [
          [t('dff.gb.change', 'Change it'), () => askCond(x, (n) => { r.w[k] = n; put(r); })], ...(G.TESTS[c.q].pick ? [] : [/** @type {[string, () => void]} */ ([c.not ? t('dff.gb.unturn', 'Take away "not"') : t('dff.gb.turn', 'Turn it round: "not"'), () => { c.not = !c.not; c.rather = false; put(r); }]), ...(c.who === 'foe' || c.who === 'ally' ? [/** @type {[string, () => void]} */ ([c.rather ? t('dff.gb.only', 'Only these') : t('dff.gb.prefer', 'These first, others if there are none'), () => { c.rather = !c.rather; c.not = false; put(r); }])] : [])]),
          ...(r.w.length > 1 ? [/** @type {[string, () => void]} */ ([t('dff.gb.without', 'Take it away'), () => { r.w.splice(k, 1); put(r); }])] : [])]) })),
        ...(r.w.length < G.CONDS ? [{ label: '+', value: t('dff.gb.addCond', 'and another condition'), act: () => askCond(x, (c) => { r.w.push(c); put(r); }) }] : []),
        { label: t('dff.gb.then', 'Then'), value: `${G.deedWord(r.d, r.n)}${G.costOf(r.d) ? ` \u25c6${G.costOf(r.d)}` : ''}`, act: () => askDeed(x, (d, n) => { r.d = d; r.n = n; put(r); }, passive) },
        { label: t('dff.gb.every', 'At most every'), value: r.wait ? t('dff.gb.secs', '{n} s', { n: r.wait }) : t('dff.gb.asReady', 'when ready'), act: () => ask(t('dff.gb.askEvery', 'How often, at most?'), [0, 3, 5, 10, 15, 20, 30, 60, 120].map((n) => [n ? t('dff.gb.secs', '{n} s', { n }) : t('dff.gb.asReady', 'when ready'), () => { r.wait = n; put(r); }])) },
        { label: t('dff.gb.chance', 'Chance'), value: `${r.odds}%`, act: () => ask(t('dff.gb.askChance', 'How likely?'), [100, 75, 50, 25, 10].map((n) => [`${n}%`, () => { r.odds = n; put(r); }])) },
        ...(passive ? [] : [{ label: t('dff.gb.after', 'After it'), value: r.more ? t('dff.gb.goOn', 'read on') : t('dff.gb.stop', 'stop reading'), act: () => { r.more = !r.more; put(r); } }])] },
      { type: 'acts', items: [act(`\u25b2 ${t('dff.gb.up', 'Up')}`, () => move(-1)), act(`\u25bc ${t('dff.gb.downW', 'Down')}`, () => move(1)), act(r.on ? t('dff.gb.turnOff', 'Turn off') : t('dff.gb.turnOn', 'Turn on'), () => { r.on = !r.on; put(r); }), ...(book.length < (passive ? G.PASSIVES_MOST : most) ? [act(t('dff.gb.copy', 'Copy'), () => { book.splice(i + 1, 0, book[i]); touch(); win?.pick(`${tag}${i + 1}`); })] : []), act(t('dff.gb.delete', 'Delete'), () => { book.splice(i, 1); touch(); win?.pick(null); }, 'danger')] },
      ...(trial?.[i] ? [{ type: 'text', lines: [t('dff.gb.lately', 'Lately: {w}', { w: G.whyWord(trial[i], r) })] }] : [])] }];
    const others = all().filter((y) => y.key !== x.key);
    return [head, rows, { type: 'stick', items: [
      { type: 'text', h: x.name, lines: [[x.meta, t('dff.gb.slots', '{n} rules at most, more with skill', { n: most })].filter(Boolean).join('. '), G.behaveHelp(l.b)] },
      { type: 'acts', h: t('dff.gb.whole', 'The whole list'), items: [
        act(t('dff.gb.start', 'Begin from a ready list'), () => ask(t('dff.gb.askStart', 'Which one? It takes the place of this list.'), [...G.PRESETS.map((id) => /** @type {[string, () => void]} */ ([G.presetWord(id), () => { p.l[p.s] = G.preset(id, x.who); touch(); win?.pick(null); }])), ..._s.lib.map((/** @type {any} */ q) => /** @type {[string, () => void]} */ ([`\u2605 ${q.n || t('dff.gb.mineList', 'My list')}`, () => { p.l[p.s] = JSON.parse(JSON.stringify(q)); touch(); win?.pick(null); }]))]), 'main'),
        ...(others.length ? [act(t('dff.gb.give', 'Give it to...'), () => ask(t('dff.gb.askGive', 'Who else should fight by it?'), [[t('dff.gb.toAll', 'Everyone'), () => { for (const y of others) giveTo(y, l); say(t('dff.gb.given', 'Done.')); }], ...others.map((y) => /** @type {[string, () => void]} */ ([y.name, () => { giveTo(y, l); say(t('dff.gb.given', 'Done.')); }]))]))] : []),
        act(t('dff.gb.save', 'Keep in my lists'), () => { if (!l.r.length) return; const same = _s.lib.findIndex((/** @type {any} */ q) => q.n === l.n); const c = JSON.parse(JSON.stringify(l)); if (same >= 0) _s.lib[same] = c; else { _s.lib.push(c); if (_s.lib.length > LIB_MAX) _s.lib.shift(); } say(t('dff.gb.kept', 'Kept under Lists.')); }),
        act(t('dff.gb.share', 'Copy as a code'), () => { o.copy(G.toCode(l)); say(t('dff.gb.copied', 'The code is on your clipboard. A friend can paste it.')); }),
        ...(l.r.length ? [act(t('dff.gb.clear', 'Empty it'), () => ask(t('dff.gb.sure', 'Take every rule out of this list?'), [[t('dff.gb.yes', 'Yes, empty it'), () => { l.r = []; l.q = []; touch(); }]]), 'danger')] : [])] },
      { type: 'fields', items: [{ label: t('dff.gb.name', "This list's name"), value: l.n, max: 24, set: (/** @type {string} */ v) => { l.n = v.replace(/[<>]/g, ''); touch(); } },
        { label: t('dff.gb.paste', "Paste a friend's code here"), value: '', max: 6000, set: (/** @type {string} */ v) => { const g = G.fromCode(v); if (g) { p.l[p.s] = g; touch(); say(t('dff.gb.pasted', 'The list is in place.')); } } }] }] }];
  }
  function giveTo(/** @type {any} */ y, /** @type {any} */ l) { const q = profileOf(y.key, y.who); q.l[q.s] = JSON.parse(JSON.stringify(l)); keep(y.key, q); }

  const list = (/** @type {any[]} */ l, /** @type {string} */ h) => ({ type: 'rows', wide: true, h, items: l.map((x) => { const p = profileOf(x.key, x.who), now = x.unit ? o.brain.doing(x.unit)?.text : ''; return { name: x.name, meta: now || (p.on ? `${p.l[p.s].n || t('dff.gb.listN', 'List {n}', { n: p.s + 1 })}, ${G.behaveWord(p.l[p.s].b)}` : t('dff.gb.offW', 'off')), stance: p.on ? 'mine' : 'neutral', act: () => { at = x.key; win?.pick(null); } }; }) });
  const everyone = (/** @type {any[]} */ l) => ({ type: 'acts', wide: true, items: [act(t('dff.gb.allOn', 'All on'), () => { for (const x of l) { const p = profileOf(x.key, x.who); p.on = 1; keep(x.key, p); } }), act(t('dff.gb.allOff', 'All off'), () => { for (const x of l) { const p = profileOf(x.key, x.who); p.on = 0; keep(x.key, p); } }),
    ...[0, 1, 2].map((k) => act(t('dff.gb.allList', 'All to list {n}', { n: k + 1 }), () => { for (const x of l) { const p = profileOf(x.key, x.who); if (p.l[k]) { p.s = k; keep(x.key, p); } } }))] });
  function view(/** @type {string} */ tab, /** @type {string|null} */ picked) {
    const x = find(at), blocks = () => {
      if (tab === 'lists') return [{ type: 'text', wide: true, lines: [t('dff.gb.libHelp', 'Lists you kept. Use one on anybody with "Begin from a ready list".')] }, ...(_s.lib.length ? [{ type: 'rows', wide: true, items: _s.lib.map((/** @type {any} */ q, /** @type {number} */ k) => ({ name: q.n || t('dff.gb.mineList', 'My list'), meta: t('dff.gb.nRules', '{n} rules', { n: q.r.length }), act: () => ask(q.n || t('dff.gb.mineList', 'My list'), [[t('dff.gb.share', 'Copy as a code'), () => { o.copy(G.toCode(q)); say(t('dff.gb.copied', 'The code is on your clipboard. A friend can paste it.')); }], [t('dff.gb.delete', 'Delete'), () => { _s.lib.splice(k, 1); }]]) })) }] : [])];
      if (tab === 'help') return [{ type: 'text', wide: true, h: t('dff.gb.howH', 'How gambits work'), lines: [t('dff.gb.how1', 'Each fighter reads their list from the top a few times a second and does the first rule that fits.'), t('dff.gb.how2', 'Put what matters most at the top: first staying alive, then helping, then attacking.'), t('dff.gb.how3', 'A rule can have three conditions. All must be true. "Not" turns one round.'), t('dff.gb.how4', 'When no rule fits, their behaviour decides.'), t('dff.gb.how5', 'In Tactical Mode, tap a fighter, then an order, then the target. Your order comes before their list.'), t('dff.gb.how7', 'Orders marked \u25c6 cost points. Action points come back every {a} s, passive points every {b} s.', { a: G.AP.every, b: G.PP.every }), t('dff.gb.how8', 'A passive answers what happens, such as "When I am hit", without taking a turn.'), t('dff.gb.how9', 'The front row fights hand to hand and hits harder. The back row keeps its distance. A leader helps everyone, each calling in its own way.'), t('dff.gb.how10', 'Enemies you fell give valor. Spend it in Tactical Mode on a battle cry, healing, dread, arrows or raising the fallen.'), t('dff.gb.how6', 'Heavy blows, stabs and aimed shots hurt far more when the enemy is held, stunned or its guard is broken. Let one hold and another strike.')] }];
      const l = tab === 'men' ? o.ranks() : o.people();
      if (x && l.some((/** @type {any} */ y) => y.key === x.key)) return page(x, picked);
      if (!l.length) return [{ type: 'text', wide: true, lines: [t('dff.gb.nobody', 'You have no followers yet. Hire some in a town from Squad and Roads.')] }];
      return [everyone(l), list(l, tab === 'men' ? t('dff.gb.hMen', 'Your soldiers, by rank') : t('dff.gb.hPeople', 'Your followers'))];
    };
    return { title: t('dff.gb.title', 'Gambits'), sub: x && (tab === 'people' || tab === 'men') ? x.name : '', picked, blocks: blocks() };
  }
  return {
    open(/** @type {string|null} */ key = null) {
      if (!o.on()) { o.say(t('dff.gb.isOff', 'Gambits are off. Turn them on in Settings, under World.')); return; }
      at = key;
      win = o.window({ tab: key?.startsWith('rank:') || (!key && !o.people().length && o.ranks().length) ? 'men' : 'people', tabs: () => [{ id: 'people', label: t('dff.gb.tabPeople', 'Followers') }, { id: 'men', label: t('dff.gb.tabMen', 'Soldiers') }, { id: 'lists', label: t('dff.gb.tabLists', 'Lists') }, { id: 'help', label: t('dff.gb.tabHelp', 'Help') }], name: t('dff.gb.title', 'Gambits'), closed: () => { win = null; }, view });
      if (!win) o.say(t('dff.make.noWindow', 'The Creator needs the enhanced interface.'));
    },
    get window() { return win; }, view,
  };
}
