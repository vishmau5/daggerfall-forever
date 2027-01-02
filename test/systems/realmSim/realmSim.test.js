// THE REALM SIMULATION (Daggerfall Ultimate), headless: people, titles, opinions, schemes, factions, wars, the succession, the days and what is kept.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { create, pass } from '../../../src/systems/realmSim/state.js';
import * as P from '../../../src/systems/realmSim/characters.js';
import * as O from '../../../src/systems/realmSim/opinions.js';
import * as T from '../../../src/systems/realmSim/titles.js';
import * as Sch from '../../../src/systems/realmSim/schemes.js';
import * as F from '../../../src/systems/realmSim/factions.js';
import * as W from '../../../src/systems/realmSim/wars.js';
import { apply } from '../../../src/systems/realmSim/commands.js';
import { die } from '../../../src/systems/realmSim/succession.js';
import { pack, unpack } from '../../../src/systems/realmSim/save.js';
import { createScheduler } from '../../../src/systems/realmSim/scheduler.js';

const LANDS = Array.from({ length: 44 }, (_, i) => { const r = i < 41 ? i : [41, 42, 43][i - 41], n = 10; return { r, seat: `${r},0`, people: r % 3 === 2 ? 1 : 0, at: [(r % 8) * 50, Math.floor(r / 8) * 60], towns: Array.from({ length: n }, (_, j) => ({ k: `${r},${j}`, p: (r * 1000 + j * 7 + 12345) * 2654435 % 0x7fffffff })) }; });
const world = (seed = 7) => create({ seed, day: 150000, lands: /** @type {any} */ (LANDS) });
const snapOf = (s, day, more = {}) => ({ day, holders: {}, men: Object.fromEntries(Object.values(s.titles).filter((t) => t.tier === 'county').map((t) => [t.id, 15 + (t.region * 7 + Number(t.place.split(',')[1]) * 3) % 40])), beside: Object.fromEntries(LANDS.map((l) => [l.r, [l.r - 1, l.r + 1, l.r - 8, l.r + 8].filter((q) => q >= 0 && q < 44)])), bound: [], busy: [], near: [], served: {}, named: {}, ...more });
const sane = (s) => {
  for (const t of Object.values(s.titles)) { assert.ok(t.holder && (P.isPlayer(t.holder) || (s.chars[t.holder] && !s.chars[t.holder].died)), `${t.id} is held by the living`); if (t.liege) { assert.ok(s.titles[t.liege]); assert.ok(!T.over(s, t.id, t.liege), 'no ring of lieges'); } }
  for (const c of Object.values(s.chars)) { for (const q of [c.father, c.mother, c.spouse]) if (q) assert.ok(s.chars[q]); if (c.spouse && !c.died) assert.equal(s.chars[c.spouse].spouse, c.id); }
};
const live = (s, days, more) => { const g = createScheduler({ state: () => s, snapshot: (d) => snapOf(s, d, more) }); const ev = []; for (let i = 0; i < days; i += 300) { g.come(s.day + Math.min(300, days - i)); ev.push(...g.run()); } return { g, ev }; };

test('headless: nothing of the page, the renderer or the game is asked for', () => {
  for (const f of readdirSync('src/systems/realmSim').filter((x) => x.endsWith('.js'))) { const s = readFileSync(`src/systems/realmSim/${f}`, 'utf8'); for (const m of s.matchAll(/from '([^']+)'/g)) assert.ok(/^\.\/|cityEventLaw\.js$|courtLaw\.js$|^\.\.\/\.\.\/\.\.\/data\/grand-strategy\/[^/]+\.json$/.test(m[1]), `${f} asks for ${m[1]}`); assert.ok(!/\b(document|window|Math\.random|Date\.now)\b/.test(s.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '')), f); }
});
test('the Bay as a tree: kingdoms by right, regions their own masters, towns under their region', () => {
  const s = world(); sane(s); assert.equal(Object.values(s.titles).filter((t) => t.tier === 'kingdom').length, 3); assert.equal(s.titles['d.17'].liege, 'k.17'); assert.equal(s.titles['d.5'].liege, null); assert.match(s.titles['d.5'].deJure, /^k\./); assert.equal(s.titles['c.5,3'].liege, 'd.5');
  const king = s.titles['k.17'].holder; assert.equal(T.primary(s, king).id, 'k.17'); assert.ok(T.vassalsOf(s, s.titles['d.5'].holder).length >= 8); assert.equal(T.causeFor(s, king, s.titles[Object.values(s.titles).find((t) => t.deJure === 'k.17' && t.tier === 'duchy' && !t.liege).id].holder)[0], 'dejure');
});
test('opinions: one-way, within a hundred, reasons fade, and the same reason adds to what is left', () => {
  const s = world(), [a, b] = [s.titles['d.3'].holder, s.titles['d.4'].holder], was = O.opinion(s, a, b), back = O.opinion(s, b, a); O.remember(s, a, b, 'gift', 30); assert.equal(O.opinion(s, a, b), Math.min(100, was + 30)); assert.equal(O.opinion(s, b, a), back);
  s.day += 300; assert.equal(Math.round(O.memory(s, a, b)), 10); O.remember(s, a, b, 'gift', 30); assert.equal(Math.round(O.memory(s, a, b)), 40); s.day += 3000; O.wear(s); assert.equal(s.opinions[`${a}>${b}`], undefined);
  O.remember(s, a, 'P:me', 'crime', -900); assert.ok(O.opinion(s, a, 'P:me') >= -100); assert.ok(O.reasons(s, a, s.chars[a].spouse).some(([w]) => w === 'spouse'));
});
test('the succession: children by the law, claims for the rest, a stranger where nobody is left', () => {
  const s = world(), d = Object.values(s.titles).find((t) => t.tier === 'duchy' && P.childrenOf(s, t.holder).length >= 2), c = s.chars[d.holder], kids = P.childrenOf(s, c.id), out = []; d.law = 'eldest'; const heir = die(s, c, 'age', undefined, out); assert.equal(heir, kids[0]); assert.equal(d.holder, heir.id); assert.equal(s.titles[`c.${d.place}`].holder, heir.id); assert.ok(d.claims.some((x) => x.by === kids[1].id)); assert.ok(out.some((e) => e.t === 'succession') && out.some((e) => e.t === 'holder' && e.k === d.place)); sane(s);
  const t = s.titles['c.5,4'], q = s.chars[t.holder]; die(s, q, 'age', undefined, out); assert.notEqual(t.holder, q.id); sane(s);
  const e = Object.values(s.titles).find((x) => x.tier === 'duchy' && x !== d && P.childrenOf(s, x.holder).length >= 2), x = s.chars[e.holder], far = s.titles['c.6,6']; e.law = 'partition'; pass(s, far, x.id); T.index(s); die(s, x, 'age', undefined, out); assert.notEqual(far.holder, e.holder, 'the rest goes round the others'); sane(s);
});
test('hooks and schemes: a murder leaves an heir who knows, or does not; nobody of the story dies', () => {
  const s = world(), [a, b] = [s.titles['d.8'].holder, s.titles['d.9'].holder]; s.chars[a].skills.intrigue = 20; s.chars[b].skills.intrigue = 1; let dead = 0; const out = [];
  for (let i = 0; i < 40 && !dead; i++) { Sch.begin(s, 'murder', a, b); for (let k = 0; k < 200; k++) { s.day++; Sch.day(s, out); } dead = s.chars[b].died ? 1 : 0; } assert.ok(dead); assert.notEqual(s.titles['d.9'].holder, b); sane(s);
  const k = s.chars[s.titles['d.10'].holder]; k.kept = true; assert.equal(Sch.begin(s, 'murder', a, k.id), null); assert.equal(die(s, k, 'age', undefined, out), null);
  Sch.grant(s, a, k.id); assert.ok(Sch.press(s, a, k.id)); assert.ok(!Sch.press(s, a, k.id), 'a weak one is spent'); Sch.grant(s, a, k.id, true); assert.ok(Sch.press(s, a, k.id) && !Sch.press(s, a, k.id)); s.day += Sch.HOOK_REST; assert.ok(Sch.press(s, a, k.id));
});
test('factions: those who cannot bear their liege join, and rise; dread and a hook keep them home', () => {
  const s = world(), d = s.titles['d.12'], L = d.holder, serve = T.vassalsOf(s, L), hate = () => { for (const v of serve) O.remember(s, v, L, 'seized', -90); }; hate(); s.chars[L].dread = 0; const out = [];
  for (let i = 0; i < 8 && !s.risings?.length && !out.length; i++) { s.day += 30; hate(); F.weigh(s, snapOf(s, s.day), L, out); } assert.ok(out.some((e) => e.t === 'rising' || e.t === 'duesCut'));
  if (s.risings?.length) { s.day += F.RISING_DAYS + 1; F.day(s, out); assert.ok(out.some((e) => e.t === 'risingOver')); } sane(s);
});
test('wars: a king presses his right, and a region won serves him; one fought near the player is left to the game', () => {
  const s = world(), d = Object.values(s.titles).find((t) => t.deJure === 'k.17' && t.tier === 'duchy' && !t.liege), w = { a: 'd.17', b: d.id, cause: 'dejure', since: s.day, by: s.titles['d.17'].holder }, out = []; s.wars.push(w); apply(s, { t: 'warOver', a: 17, b: d.region, won: 'a' }, out); assert.equal(d.liege, 'k.17'); assert.equal(s.wars.length, 0); sane(s);
  s.wars.push({ ...w, a: 'd.1', b: 'd.2', cause: 'claim', by: s.titles['d.1'].holder }); s.day += W.FAR_DAYS + 1; W.day(s, snapOf(s, s.day, { near: [1] }), out); assert.equal(s.wars.length, 1, 'the game has not said'); W.day(s, snapOf(s, s.day), out); assert.equal(s.wars.length, 0);
});
test('what the towns say is so: a conqueror takes the title, the one put out keeps a claim, and a player holds as one', () => {
  const s = world(), t = s.titles['c.20,0'], was = t.holder; live(s, 1, { holders: { 'c.20,0': { player: 'me' } }, served: { 'c.20,3': 'me' } }); assert.equal(t.holder, 'P:me'); assert.equal(s.titles['k.20'].holder, 'P:me'); assert.ok(t.claims.some((c) => c.by === was)); assert.equal(s.titles['c.20,3'].liege, 'k.20'); live(s, 1); assert.ok(!P.isPlayer(t.holder)); sane(s);
});
test('a hundred years: nobody missing, no crowd, and the same twice', () => {
  const a = world(3), b = world(3), x = live(a, 9000), y = live(b, 9000); sane(a); assert.deepEqual(pack(a), pack(b)); assert.equal(x.ev.length, y.ev.length); const n = Object.values(a.chars).filter((c) => !c.died).length, all = Object.keys(a.chars).length; assert.ok(n > 400 && n < 1100, `${n}`); assert.ok(all < 2500, `${all}`);
  const count = {}; for (const e of x.ev) count[e.t] = (count[e.t] ?? 0) + 1; for (const t of ['succession', 'murder', 'plotFound', 'rising', 'war', 'warSettled']) assert.ok(count[t] > 0, `${t} ${JSON.stringify(count)}`); if (process.env.SHOW) console.log('SHOW', n, all, JSON.stringify(count), x.g.stats, JSON.stringify(pack(a)).length, Object.values(a.titles).filter((t) => t.tier === 'duchy' && t.liege).length, Object.keys(a.opinions).length);
});
test('kept: packed and read back it is the same world, and lives on the same; nonsense is no world', () => {
  const s = world(5); live(s, 700); const k = JSON.parse(JSON.stringify(pack(s))), q = unpack(k); assert.deepEqual(JSON.parse(JSON.stringify(pack(q))), k); live(s, 90); live(q, 90); assert.deepEqual(Object.values(q.titles).map((t) => t.holder), Object.values(s.titles).map((t) => t.holder)); for (const v of [null, {}, { v: 1, seed: 1, day: 1, next: 1, c: [1], t: [] }, { ...k, t: [['z', 1]] }]) assert.equal(unpack(v), null);
});
test('a piece at a time: it stops when its time is up, and ends where one go would have', () => {
  const a = world(9), b = world(9); live(a, 60); let t = 0; const g = createScheduler({ state: () => b, snapshot: (d) => snapOf(b, d), clock: () => (t += 1) }); g.come(b.day + 60); let runs = 0; while (g.owed) { g.run(3); runs++; } assert.ok(runs > 60); assert.deepEqual(pack(a), pack(b));
  g.come(b.day - 500); assert.equal(g.owed, false, 'another calendar owes nothing'); sane(b);
});
