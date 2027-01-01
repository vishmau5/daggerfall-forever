// @ts-check
// THE CREATION KIT, THE PLAY (Daggerfall Ultimate): the mods that are on, running. Quests, talk and events are one small machine over
// one record per save: it asks the world (`h`) what is so and tells it what to do, and holds no rule of the world itself. Pure but for `h`.
import { find } from './kitLaw.js';
import { t } from '../textManager.js';

export const emptyState = () => /** @type {any} */ ({ v: {}, q: {}, e: {}, gone: {}, f: {}, got: {}, d: {} });
/** A state read back from a save: whatever is not one is an empty one. */
export function readState(/** @type {any} */ d) {
  const s = emptyState();
  for (const k of Object.keys(s)) if (d?.[k] && typeof d[k] === 'object' && !Array.isArray(d[k])) for (const [id, v] of Object.entries(d[k])) if (/^[a-z0-9]{2,16}:[a-z0-9]{2,16}$/.test(id)) s[k][id] = k === 'q' ? { s: String(/** @type {any} */ (v)?.s ?? ''), n: Number(/** @type {any} */ (v)?.n) || 0, t: Number(/** @type {any} */ (v)?.t) || 0, x: ['on', 'done', 'fail'].includes(/** @type {any} */ (v)?.x) ? /** @type {any} */ (v).x : 'on' } : Number(v) || 0;
  return s;
}
const op = (/** @type {number} */ a, /** @type {string} */ o, /** @type {number} */ b) => (o === 'least' ? a >= b : o === 'most' ? a <= b : o === 'not' ? a !== b : a === b);
const DEEP = 24;

export function createKitRun(/** @type {any} */ h) {
  let mods = /** @type {any[]} */ ([]), S = emptyState(), deep = 0, begun = false, hour = -1;
  const key = (/** @type {any} */ m, /** @type {string} */ id) => `${m.id}:${id}`;
  const questOf = (/** @type {any} */ m, /** @type {string} */ id) => S.q[key(m, id)] ?? null;
  const varOf = (/** @type {any} */ m, /** @type {string} */ id) => S.v[key(m, id)] ?? find(m, 'vars', id)?.n ?? 0;
  const sameFoe = (/** @type {any} */ m, /** @type {any} */ want, /** @type {any} */ dead) => (want.c ? dead.kit === key(m, want.c) : want.b === dead.b);

  /** How one of a mod's people takes the player: as their maker said, and what has passed since. */
  const likes = (/** @type {any} */ m, /** @type {string} */ who) => Math.max(-100, Math.min(100, (find(m, 'people', who)?.like ?? 0) + (S.d[key(m, who)] ?? 0)));
  // ---- asked
  const ASK = /** @type {Record<string, (m: any, a: any) => boolean>} */ ({
    level: (_m, a) => h.level() >= a.n, have: (m, a) => h.count(key(m, a.item)) >= Math.max(1, a.n), gold: (_m, a) => h.gold() >= a.n,
    on: (m, a) => questOf(m, a.quest)?.x === 'on', stage: (m, a) => { const q = questOf(m, a.quest); return q?.x === 'on' && q.s === a.stage; },
    past: (m, a) => { const q = questOf(m, a.quest), all = find(m, 'quests', a.quest)?.stages ?? [], at = (/** @type {string} */ id) => all.findIndex((/** @type {any} */ s) => s.id === id); return !!q && (q.x === 'done' || (q.x === 'on' && at(q.s) > at(a.stage))); },
    done: (m, a) => questOf(m, a.quest)?.x === 'done', fresh: (m, a) => !questOf(m, a.quest), var: (m, a) => op(varOf(m, a.v), a.op, a.n),
    rep: (_m, a) => h.rep() >= a.n, liked: (m, a) => likes(m, a.who) >= a.n, night: () => h.night(), sex: (_m, a) => (h.female() ? 1 : 0) === a.g, luck: (_m, a) => Math.random() * 100 < a.n,
  });
  const ask = (/** @type {any} */ m, /** @type {any} */ a) => { const ok = !!ASK[a.k]?.(m, a); return a.no ? !ok : ok; };
  const all = (/** @type {any} */ m, /** @type {any[]} */ l) => l.every((a) => ask(m, a));

  // ---- done
  const DO = /** @type {Record<string, (m: any, d: any) => void>} */ ({
    say: (_m, d) => h.say(d.text), box: (_m, d) => h.box(d.text),
    start: (m, d) => start(m, d.quest), stage: (m, d) => toStage(m, d.quest, d.stage), finish: (m, d) => finish(m, d.quest), fail: (m, d) => fail(m, d.quest),
    give: (m, d) => { const it = find(m, 'items', d.item); if (it) h.give(m, it, Math.max(1, Math.min(20, Math.round(d.n)))); }, take: (m, d) => h.take(key(m, d.item), Math.max(1, Math.round(d.n))),
    gold: (_m, d) => h.addGold(Math.round(d.n)), spell: (m, d) => { const s = find(m, 'spells', d.spell); if (s) h.learn(m, s); },
    spawn: (m, d) => h.spawn(m, d.foe, Math.max(1, Math.min(8, Math.round(d.n)))), talk: (m, d) => { const tk = find(m, 'talks', d.talk); if (tk) h.later(() => open(m, tk, null, null)); },
    set: (m, d) => { S.v[key(m, d.v)] = d.n; }, add: (m, d) => { S.v[key(m, d.v)] = varOf(m, d.v) + d.n; }, rep: (_m, d) => h.addRep(Math.round(d.n)), heal: () => h.heal(), hurt: (_m, d) => h.hurt(Math.max(0, Math.round(d.n))),
    follow: (m, d) => { S.f[key(m, d.who)] = 1; h.peopleChanged(); }, leave: (m, d) => { delete S.f[key(m, d.who)]; h.peopleChanged(); }, gone: (m, d) => { S.gone[key(m, d.who)] = 1; delete S.f[key(m, d.who)]; h.peopleChanged(); },
    like: (m, d) => { S.d[key(m, d.who)] = Math.max(-200, Math.min(200, (S.d[key(m, d.who)] ?? 0) + d.n)); h.peopleChanged(); },
    fight: (m, d) => { const p = find(m, 'people', d.who); if (p) { h.fight(m, p); S.gone[key(m, d.who)] = 1; delete S.f[key(m, d.who)]; h.peopleChanged(); } },
    enter: (m, d) => { const x = find(m, 'dungeons', d.dungeon); if (x) h.enter(m, x); }, out: () => h.out(), wait: (_m, d) => h.pass(Math.max(0, Math.min(72, d.n))), sound: (_m, d) => h.sound(Math.round(d.n)),
  });
  /** Each in turn; one that fails is told and the rest still happen, and a mod that answers itself for ever is stopped. */
  function act(/** @type {any} */ m, /** @type {any[]} */ l) {
    if (deep > DEEP) return;
    deep++;
    for (const d of l) { try { DO[d.k]?.(m, d); } catch (e) { console.warn('[kit]', m.name, d.k, /** @type {any} */ (e)?.message ?? e); } }
    deep--;
  }

  // ---- quests
  const stageOf = (/** @type {any} */ m, /** @type {string} */ quest) => { const q = questOf(m, quest); return q?.x === 'on' ? find(m, 'quests', quest)?.stages.find((/** @type {any} */ s) => s.id === q.s) ?? null : null; };
  function enterStage(/** @type {any} */ m, /** @type {any} */ quest, /** @type {any} */ s) {
    S.q[key(m, quest.id)] = { s: s.id, n: 0, t: h.minutes(), x: 'on' };
    if (s.log) h.say(s.log);
    h.changed();
  }
  function start(/** @type {any} */ m, /** @type {string} */ id) {
    const quest = find(m, 'quests', id), had = questOf(m, id);
    if (!quest?.stages.length || (had && (had.x === 'on' || !quest.again))) return false;
    h.say(t('dff.kit.begun', 'New quest: {name}', { name: quest.name }));
    enterStage(m, quest, quest.stages[0]);
    return true;
  }
  function toStage(/** @type {any} */ m, /** @type {string} */ id, /** @type {string} */ stage) { const quest = find(m, 'quests', id), s = quest?.stages.find((/** @type {any} */ x) => x.id === stage); if (s) enterStage(m, quest, s); }
  function finish(/** @type {any} */ m, /** @type {string} */ id) {
    const quest = find(m, 'quests', id), q = questOf(m, id);
    if (!quest || q?.x === 'done') return;
    S.q[key(m, id)] = { s: q?.s ?? '', n: 0, t: h.minutes(), x: 'done' };
    h.say(t('dff.kit.finished', 'Quest complete: {name}', { name: quest.name }));
    if (quest.gold > 0) h.addGold(quest.gold);
    act(m, quest.reward); h.changed();
    for (const e of m.events) if (e.when.k === 'done' && e.when.quest === id) fire(m, e);
  }
  function fail(/** @type {any} */ m, /** @type {string} */ id) { const quest = find(m, 'quests', id), q = questOf(m, id); if (!quest || q?.x !== 'on') return; q.x = 'fail'; h.say(t('dff.kit.failed', 'Quest failed: {name}', { name: quest.name })); h.changed(); }
  /** The step is done: what it does, then the next - unless what it did already moved the quest. */
  function done(/** @type {any} */ m, /** @type {any} */ quest, /** @type {any} */ s) {
    const q = questOf(m, quest.id), was = q;
    act(m, s.do);
    if (questOf(m, quest.id) !== was || q.x !== 'on') return;
    const next = s.to ? quest.stages.find((/** @type {any} */ x) => x.id === s.to) : quest.stages[quest.stages.indexOf(s) + 1];
    if (next) enterStage(m, quest, next); else finish(m, quest.id);
  }
  const live = function* () { for (const m of mods) for (const quest of m.quests) { const s = stageOf(m, quest.id); if (s) yield { m, quest, s, q: questOf(m, quest.id) }; } };

  // ---- events
  function fire(/** @type {any} */ m, /** @type {any} */ e) { const k = key(m, e.id); if ((e.once && S.e[k]) || !all(m, e.if)) return false; S.e[k] = (S.e[k] ?? 0) + 1; act(m, e.do); return true; }
  const inside = new Set();   // the reach events the player stands in: told once as they come in

  // ---- talk
  const withPerson = (/** @type {any} */ m, /** @type {any} */ person) => [...live()].filter((x) => x.m === m && x.s.goal.who === person.id);
  function open(/** @type {any} */ m, /** @type {any} */ talk, /** @type {string|null} */ at, /** @type {any} */ person) {
    const node = at ? talk.nodes.find((/** @type {any} */ n) => n.id === at) : talk.nodes.find((/** @type {any} */ n) => n.if.length && all(m, n.if) && !pointed(talk, n.id)) ?? talk.nodes.find((/** @type {any} */ n) => !n.if.length) ?? talk.nodes[0];
    if (!node) return;
    act(m, node.do);
    const pick = (/** @type {any} */ o) => () => { act(m, o.do); if (o.to) h.later(() => open(m, talk, o.to, person)); };
    const options = [...(at ? [] : gifts(m, person)), ...(at ? [] : h.trades?.(m, person) ?? []), ...node.opts.filter((/** @type {any} */ o) => o.say && all(m, o.if)).map((/** @type {any} */ o) => ({ label: o.say, onPick: pick(o) }))];
    if (!node.opts.some((/** @type {any} */ o) => o.say && !o.to && all(m, o.if))) options.push({ label: t('dff.make.bye', 'Goodbye.'), onPick: () => {} });
    h.choose([person?.name ?? '', node.say].filter(Boolean), options);
  }
  /** A line some answer leads to never opens a talk by itself. */
  const pointed = (/** @type {any} */ talk, /** @type {string} */ id) => talk.nodes.some((/** @type {any} */ n) => n.opts.some((/** @type {any} */ o) => o.to === id));
  const gifts = (/** @type {any} */ m, /** @type {any} */ person) => (person ? withPerson(m, person) : []).filter((x) => x.s.goal.k === 'bring' && h.count(key(m, x.s.goal.item)) >= x.s.goal.n)
    .map(({ quest, s }) => ({ label: t('dff.kit.hand', 'Give {item}', { item: `${find(m, 'items', s.goal.item)?.name ?? ''}${s.goal.n > 1 ? ` x${s.goal.n}` : ''}` }), onPick: () => { h.take(key(m, s.goal.item), s.goal.n); done(m, quest, s); } }));
  function talkTo(/** @type {any} */ m, /** @type {any} */ person) {
    const talk = find(m, 'talks', person.talk);
    if (talk) open(m, talk, null, person); else h.choose([person.name, person.say || t('dff.make.hello', 'Good day to you.')], [...gifts(m, person), ...(h.trades?.(m, person) ?? []), { label: t('dff.make.bye', 'Goodbye.'), onPick: () => {} }]);
    for (const { quest, s } of withPerson(m, person)) if (s.goal.k === 'talk') done(m, quest, s);
  }

  return {
    get mods() { return mods; }, get state() { return S; },
    setMods(/** @type {any[]} */ l) { mods = l; inside.clear(); begun = false; },
    load(/** @type {any} */ d) { S = readState(d); inside.clear(); begun = false; hour = -1; },
    talkTo, start, act, ask, all, questOf, likes,
    isGone: (/** @type {any} */ m, /** @type {any} */ p) => !!S.gone[key(m, p.id)], follows: (/** @type {any} */ m, /** @type {any} */ p) => !!S.f[key(m, p.id)] || [...live()].some((x) => x.m === m && x.s.goal.k === 'escort' && x.s.goal.who === p.id),
    /** Something died by the player's hand: `{ kit, b }`. */
    killed(/** @type {any} */ dead) {
      for (const { m, quest, s, q } of [...live()]) if (s.goal.k === 'kill' && sameFoe(m, s.goal.foe, dead)) { q.n++; if (q.n >= s.goal.n) done(m, quest, s); else h.say(t('dff.kit.tally', '{name}: {n} of {most}', { name: quest.name, n: q.n, most: s.goal.n })); h.changed(); }
      for (const m of mods) for (const e of m.events) if (e.when.k === 'kill' && sameFoe(m, e.when.foe, dead)) fire(m, e);
    },
    entered(/** @type {any} */ m, /** @type {string} */ dungeon) { for (const e of m.events) if (e.when.k === 'enter' && e.when.dungeon === dungeon) fire(m, e); },
    touched(/** @type {any} */ m, /** @type {string} */ event) { const e = find(m, 'events', event); return e ? fire(m, e) : false; },
    /** About once a second while the game runs. */
    tick() {
      if (!begun) { begun = true; for (const m of mods) { for (const quest of m.quests) if (quest.auto) start(m, quest.id); for (const e of m.events) if (e.when.k === 'begin') fire(m, e); } }
      const now = h.minutes(), nowHour = h.hour();
      for (const { m, quest, s, q } of [...live()]) {
        const g = s.goal;
        if (g.k === 'fetch' ? h.count(key(m, g.item)) >= g.n : g.k === 'reach' ? h.at(m, g.at) : g.k === 'escort' ? h.at(m, g.at) && h.near(m, g.who) : g.k === 'wait' ? now - q.t >= g.n * 60 : false) done(m, quest, s);
      }
      for (const m of mods) for (const e of m.events) {
        const k = key(m, e.id);
        if (e.once && S.e[k]) continue;
        if (e.when.k === 'reach') { const here = h.at(m, e.when.at); if (here && !inside.has(k)) { inside.add(k); fire(m, e); } else if (!here) inside.delete(k); }
        else if (e.when.k === 'hour') { if (nowHour !== hour && nowHour === e.when.n) fire(m, e); }
        else if (e.when.k === 'got') { const has = h.count(key(m, e.when.item)) > 0; if (has && !S.got[k]) { S.got[k] = 1; fire(m, e); } else if (!has) delete S.got[k]; }
      }
      hour = nowHour;
    },
    /** The journal: [{ mod, name, x, log, n, most, about }], the running ones first. */
    journal() {
      const out = [];
      for (const m of mods) for (const quest of m.quests) { const q = questOf(m, quest.id); if (!q) continue; const s = quest.stages.find((/** @type {any} */ y) => y.id === q.s); out.push({ mod: m, quest, name: quest.name, x: q.x, log: q.x === 'on' ? s?.log ?? '' : '', about: quest.about, n: q.n, most: s?.goal.k === 'kill' ? s.goal.n : 0, goal: q.x === 'on' ? s?.goal : null }); }
      return out.sort((a, b) => Number(b.x === 'on') - Number(a.x === 'on'));
    },
  };
}
