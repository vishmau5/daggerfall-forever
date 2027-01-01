// @ts-check
// THE WORLD'S PEOPLE, WIRED TO THE TOWNS (Daggerfall Ultimate): systems/worldSim/ keeps the historical figures and knows nothing of this folder; here it
// is lent the settlements, the chronicle and the great works (townAnnals.js), and what it answers becomes news, gossip, a page and somebody in the
// street. The player's own world only: friends in one game share no figures yet. S().fg is kept.
import { t } from '../textManager.js';
import * as L from './townLaw.js';
import * as A from './annalsLaw.js';
import { freshFigures, SPANS } from '../worldSim/figureLaw.js';
import { SITE, siteState } from '../worldSim/siteState.js';
import { createWorldSim, START_YEAR } from '../worldSim/worldSim.js';
import { getTotalSettlementProsperityShift, setSettlementProsperity } from '../living/settlementProsperity.js';

const BURNT_DAYS = 15, NEWS_DAYS = 60;
export const roleWord = (/** @type {string} */ r) => /** @type {any} */ ({ knight: t('dff.ws.knight', 'knight'), seeker: t('dff.ws.seeker', 'treasure seeker'), healer: t('dff.ws.healer', 'healer'), trader: t('dff.ws.trader', 'trader'), scholar: t('dff.ws.scholar', 'scholar'), outlaw: t('dff.ws.outlaw', 'outlaw') })[r] ?? r;

/** @param {any} c what townPolitics.js lends */
export function createTownFigures(c) {
  const { o, S, place, nameOf, today, rec, inRegion, regions, isWild, news, addWar, men } = c;
  const an = () => c.annals(), on = () => !!o.solo && o.figures?.() === true && an()?.on() === true;
  const yearOf = (/** @type {number} */ d) => o.date?.(d)?.year ?? START_YEAR;
  const townsKept = /** @type {Map<number, { of: any, l: any[] }>} */ (new Map());
  const towns = (/** @type {number} */ r) => { const all = inRegion(r), was = townsKept.get(r); if (was?.of === all) return was.l; const l = all.filter((/** @type {any} */ p) => !p.wild).map((/** @type {any} */ p) => ({ k: L.keyOf(p), name: p.name, type: p.type })); townsKept.set(r, { of: all, l }); return l; };
  let quiet = false;
  const sim = createWorldSim({
    on, today, yearOf, regions, towns, kept: () => (S().fg ??= freshFigures()), put: (s) => { S().fg = s; for (const e of S().an.ev) delete e.x.f; }, seed: () => an().seed(), pastKey: () => (SPANS[S().fg?.sp ?? 1] > A.PAST_YEARS ? JSON.stringify(S().an.w ?? {}) : ''), person: (s, r) => o.person(s, r),
    past: (r, from) => [...(from < START_YEAR - A.PAST_YEARS ? an().ages().events.filter((/** @type {any} */ e) => e.r === r && e.y >= from) : []), ...an().past(r).events],
    works: () => an().ages().works.map((/** @type {any} */ w) => { const n = an().workNow(w); return { id: w.id, r: w.place.r, name: w.name, state: n.state, by: n.f ?? null }; }),
    give: (w, id) => an().carry(w, id), drop: (w, k) => an().leaveWork(w, k),
    write: (kind, x, at) => { const id = an().write(kind, x, at); if (id && !quiet && at.r === o.region() && today() - at.d < 7) news(A.textOf({ t: kind, x }), false, at.d); },
  });

  /** How a settlement stands: systems/worldSim/siteState.js. */
  function site(/** @type {string} */ k) {
    const p = place(k), d = today(); if (!p || isWild(k)) return SITE.normal;
    return siteState({ day: d, state: rec(k)?.ws?.s ?? null, burnt: S().an?.ev.some((/** @type {any} */ e) => e.k === k && d - e.d <= BURNT_DAYS && ['sack', 'fell', 'youtook'].includes(e.t)), foe: S().wars.find((/** @type {any} */ w) => w.b === k)?.day ?? null, prosperity: p.mapId == null ? 0 : getTotalSettlementProsperityShift(p.mapId, p.region) });
  }
  const here = (/** @type {string} */ k) => (on() && place(k) && !isWild(k) && rec(k)?.ws?.s !== 'empty' ? sim.hydrate(k, place(k).region, today()) : []);

  // ---- the player comes in
  let told = /** @type {string[]} */ ([]);
  /** What a newcomer sees at once, for the word on coming in. Readies what its people will talk of. */
  function enter(/** @type {string} */ k) {
    told = [];
    if (!on() || !place(k) || isWild(k)) return '';
    const p = place(k), d = today(), st = site(k); if (st !== SITE.ruined && st !== SITE.besieged) sim.arrive(k, p.region, d);
    const who = here(k), late = S().an.ev.filter((/** @type {any} */ e) => e.r === p.region && d - e.d < NEWS_DAYS);
    const top = late.findLast((/** @type {any} */ e) => e.k === k) ?? late.at(-1); if (top) told.push(t('dff.an.rumorNew', 'Have you heard? {text}', { text: A.textOf(top) }));
    if (who.length) told.push(aboutOne(who[0], d));
    return [st === SITE.besieged ? t('dff.ws.siege', 'An army stands before {town}.', { town: p.name }) : st === SITE.thriving ? t('dff.ws.thriving', '{town} is prospering.', { town: p.name }) : '', who.length ? t('dff.ws.here', 'In town today: {who}.', { who: who.map((f) => sim.name(f)).join(', ') }) : ''].filter(Boolean).join(' ');
  }
  const carried = (/** @type {any} */ f) => !Object.values(S().an.rl ?? {}).some((/** @type {any} */ x) => x.s === 'held' && x.f === f.id) ? [] : an().ages().works.filter((/** @type {any} */ w) => an().workNow(w).f === f.id);
  /** What is said of one of them: what they carry, the last thing told of them, or who they are. */
  function aboutOne(/** @type {any} */ f, /** @type {number} */ d) {
    const w = carried(f)[0]; if (w) return an().heldLine(w);
    const e = deeds(f).at(-1); return e ? t('dff.an.rumorNew', 'Have you heard? {text}', { text: A.textOf(e) }) : lifeLine(f, d);
  }
  /** The first townspeople asked tell what is new here, each thing once. */
  function rumor(/** @type {any} */ session = {}) {
    if (!on() || !told.length || !session || !(session.isSpyMaster || (session.numAnswersGivenTellMeAboutOrRumors | 0) < 1)) return null;
    session.numAnswersGivenTellMeAboutOrRumors = (session.numAnswersGivenTellMeAboutOrRumors | 0) + 1;
    return /** @type {string} */ (told.shift());
  }

  // ---- in the flesh (scenes/worldSimHost.js stands them)
  /** Those a settlement's street should carry: [{ id, name, female, role, seed, level }]. */
  const folk = (/** @type {string} */ k) => here(k).map((f) => ({ id: f.id, name: sim.name(f), female: !!(f.p & 1), role: f.role, seed: f.p, level: 4 + (f.p % 12) }));
  function word(/** @type {string|null|undefined} */ id) {
    const f = on() ? sim.get(id) : null; if (!f) return null;
    const e = deeds(f).at(-1);
    return `${t('dff.ws.word', 'I am {who}, {role}, of {town}.', { who: sim.name(f), role: roleWord(f.role), town: nameOf(f.home) })}${e ? ` ${A.textOf(e)}` : ''}`;
  }
  /** One of them struck down in the street. The chronicle has it once, whoever else writes of it. */
  function slain(/** @type {string} */ id, /** @type {string|null} */ k, byPlayer = false) {
    const d = today(), got = sim.dehydrate(id, d, byPlayer); if (!got) return;
    const at = k ?? got.f.home, who = sim.name(got.f);
    if (byPlayer) an().write('sgkill', { by: String(o.name()), of: who, town: nameOf(at), f: id }, { k: at, d });
    else an().write('fgdied', { who, town: nameOf(got.f.home), n: sim.ageOn(got.f, d), f: id }, { k: at, d });
    for (const w of got.works) if (!an().takeWork(w, at)) an().leaveWork(w, got.f.home);
  }

  // ---- the page
  const deeds = (/** @type {any} */ f) => [...f.ev.map((/** @type {string} */ id) => an().byId(id)).filter(Boolean), ...S().an.ev.filter((/** @type {any} */ e) => e.x.f === f.id)];
  function lifeLine(/** @type {any} */ f, /** @type {number} */ d) {
    const died = f.d ?? (sim.diedOn(f) == null ? null : yearOf(/** @type {number} */ (sim.diedOn(f))));
    return t('dff.ws.life', '{who}, {role}, {town}: 3E {a} – {b}', { who: sim.name(f), role: roleWord(f.role), town: nameOf(f.home), a: f.b, b: died ?? `(${sim.ageOn(f, d)})` });
  }
  /** The figures of a land for the Legends page: the living first, then the dead, the latest first. [{ key, name, meta, living, lines() }] */
  function page(/** @type {number} */ r, /** @type {(e: any) => string} */ when) {
    if (!on()) return [];
    const d = today(), endOf = (/** @type {any} */ f) => f.d ?? yearOf(sim.diedOn(f) ?? d), all = sim.of(r), live = all.filter(sim.alive), dead = all.filter((f) => !sim.alive(f)).sort((a, b) => endOf(b) - endOf(a));
    return [...live, ...dead.slice(0, 20)].map((f) => ({ key: `fg${f.id}`, name: sim.name(f), living: sim.alive(f), meta: `${roleWord(f.role)}, ${sim.alive(f) ? sim.ageOn(f, d) : `3E ${endOf(f)}`}`, lines: () => {
      const q = sim.spouse(f), par = sim.parent(f), k = sim.where(f, d);
      return [lifeLine(f, d), ...(par ? [t('dff.ws.childOf', 'Child of {who}.', { who: sim.name(par) })] : []), ...(q ? [t('dff.ws.wedTo', 'Married to {who}.', { who: sim.name(q) })] : []), ...(sim.alive(f) ? [k ? t('dff.ws.nowAt', 'Now in {town}.', { town: nameOf(k) }) : t('dff.ws.onRoad', 'Somewhere on the road.')] : []), ...carried(f).map((/** @type {any} */ w) => an().heldLine(w)), ...deeds(f).map((e) => `${when(e)}: ${A.textOf(e)}`)];
    } }));
  }
  /** The button that sets how many years are lived through; not once something of that past is in the player's hands. */
  const spanRow = () => ({ label: t('dff.ws.span', 'Remembered: {n} years', { n: sim.span() }), act: () => { sim.setSpan((S().fg.sp + 1) % SPANS.length); } });

  /** The ages were made anew: figures who lived in them are others now. */
  const remade = () => { if (on() && sim.span() > A.PAST_YEARS) sim.setSpan(S().fg.sp); };

  /** The console's hand: `worldsim status | figures | here | bring | weeks <n> | find | siege | thrive`. */
  function force(/** @type {string} */ what, /** @type {any} */ arg, /** @type {string|null} */ at) {
    if (!on()) return 'Historical figures are off (they need Town Politics, World history and a single player world).';
    const r = o.region(), d = today(), say = (/** @type {any} */ f) => `${sim.name(f)} [${f.id} ${f.role} ${sim.ageOn(f, d)} ${sim.where(f, d) ? nameOf(/** @type {string} */ (sim.where(f, d))) : 'road'}]`;
    if (what === 'figures') return sim.living(r).map(say).join(' | ') || 'Nobody.';
    if (what === 'weeks') { const n = Math.max(1, Math.min(5200, Number(arg) || 4)), t0 = performance.now(), was = S().an.ev.length; sim.span(); quiet = true; try { S().fg.wk -= n; sim.tick(d); } finally { quiet = false; } return `${n} weeks lived in ${(performance.now() - t0).toFixed(0)} ms, ${S().an.ev.length - was} more events kept.`; }
    if (what === 'find') { const f = sim.living(r)[0], w = an().ages().works.find((/** @type {any} */ x) => an().workNow(x).state === 'lost'); if (!f || !w) return 'Nobody, or nothing lost.'; an().carry(w.id, f.id); return `${w.name}: ${say(f)}`; }
    if (what === 'status') { const t0 = performance.now(), n = regions().reduce((/** @type {number} */ s, /** @type {number} */ q) => s + sim.living(q).length, 0); return `${n} living figures over ${regions().length} lands, ${sim.span()} years (${(performance.now() - t0).toFixed(0)} ms), week ${S().fg.wk}, ${JSON.stringify(S().fg).length} bytes kept${at ? `, ${nameOf(at)}: ${site(at)}` : ''}`; }
    if (!at) return 'Stand in a city, town or village first.';
    if (what === 'here') return here(at).map(say).join(' | ') || 'Nobody of note here.';
    if (what === 'bring') { const f = sim.arrive(at, r, d, true); return f ? `${say(f)} is here.` : 'Nobody is on the road, or somebody is here already.'; }
    if (what === 'siege') { const a = L.reachOf(place(at), inRegion(r))[0]; if (!a) return 'No neighbour in reach.'; return addWar({ a: L.keyOf(a), b: at, day: d + 1, n: Math.max(3, Math.floor(men(L.keyOf(a)) * 0.7)) }) ? 'An army is before the walls. It strikes tomorrow.' : 'A march is on its way already.'; }
    if (what === 'thrive') { if (place(at).mapId == null) return 'This place has no number on the maps.'; setSettlementProsperity(place(at).mapId, 5, d); return `${nameOf(at)}: ${site(at)}`; }
    return 'worldsim status | figures | here | bring | weeks <n> | find | siege | thrive';
  }
  let rest = 0, warmed = /** @type {any} */ (null);
  /** Every two seconds one land's past, until all are ready. `dt` seconds. */
  function frame(/** @type {number} */ dt) { if (warmed === S().fg || (rest += dt) < 2) return; rest = 0; if (on() && !sim.warm()) warmed = S().fg; }
  return { on, frame, tick: (/** @type {number} */ d) => sim.tick(d), site, enter, rumor, folk, word, slain, page, spanRow, remade, force, clear: () => { told = []; }, get: sim.get, name: sim.name, where: (/** @type {string} */ id) => { const f = on() ? sim.get(id) : null; return f && sim.alive(f) ? { f, k: sim.where(f, today()) } : null; }, sim };
}
