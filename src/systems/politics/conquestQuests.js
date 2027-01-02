// @ts-check
// TOWN POLITICS, THE CONQUEST QUESTS (Daggerfall Ultimate): small quests in the main story's place. THE CONQUEROR'S ROAD is eleven steps from the
// family's village to a crown, one at a time; JOBS are what the lords the player meets ask for: a lawless place cleared, a rival town taken or bled,
// soldiers sent. townPolitics.js lends the settlements and says what has happened (`did`); the journal and the tracker read `entries`.
//   S().cq { at the step, ct { what the player has done, ever }, jobs [{ id, type, k target, giver, end the last day, n the men it began with, need }], gone { offer: 1 } }
import { t } from '../textManager.js';
import { mix } from '../cityEvents/cityEventLaw.js';
import * as L from './townLaw.js';
import * as B from './townWorks.js';

export const JOBS_MOST = 3, JOB_DAYS = 20, OFFER_DAYS = 6, OFFERS = 2;
export const JOB_TYPES = Object.freeze(['clear', 'take', 'weaken', 'send']);
const KEY = /^-?\d+,-?\d+$/, COUNTS = Object.freeze(['land', 'take', 'held', 'city']);
const isObj = (/** @type {any} */ v) => !!v && typeof v === 'object' && !Array.isArray(v);
export const freshQuests = () => ({ at: 0, ct: /** @type {Record<string, number>} */ ({}), jobs: /** @type {any[]} */ ([]), gone: /** @type {Record<string, number>} */ ({}) });
export function cleanQuests(/** @type {any} */ v) {
  const q = freshQuests();
  if (!isObj(v)) return q;
  if (Number.isInteger(v.at)) q.at = L.clamp(v.at, 0, ROAD.length);
  for (const c of COUNTS) if (Number.isInteger(v.ct?.[c]) && v.ct[c] > 0) q.ct[c] = v.ct[c];
  if (Array.isArray(v.jobs)) q.jobs = v.jobs.filter((/** @type {any} */ j) => isObj(j) && typeof j.id === 'string' && JOB_TYPES.includes(j.type) && KEY.test(String(j.k)) && KEY.test(String(j.giver)) && Number.isInteger(j.end)).slice(0, JOBS_MOST).map((/** @type {any} */ j) => ({ ...j, n: Number(j.n) || 0, need: Number(j.need) || 0 }));
  for (const [k, d] of Object.entries(v.gone ?? {})) if (Number.isInteger(d)) q.gone[k] = Number(d);
  return q;
}
/** The road's steps: what is counted, how many, and the gold at its end. */
export const ROAD = Object.freeze([
  { id: 'men', need: 5, gold: 250 }, { id: 'land', need: 1, gold: 400 }, { id: 'works', need: 1, gold: 400 },
  { id: 'take', need: 1, gold: 800 }, { id: 'ally', need: 1, gold: 500 }, { id: 'three', need: 3, gold: 1000 }, { id: 'held', need: 1, gold: 1000 },
  { id: 'best', need: 5, gold: 1200 }, { id: 'city', need: 1, gold: 3000 }, { id: 'count', need: 3, gold: 3000 }, { id: 'crown', need: 5, gold: 10000 },
].map((x) => Object.freeze(x)));

/** @param {any} c what townPolitics.js lends */
export function createConquestQuests(c) {
  const { o, S, place, nameOf, today, men, mine, myTowns, rec, addRep, news, lord, lordName, isWild, inRegion, wildsIn, wildWord } = c;
  const Q = () => (S().cq ??= freshQuests());
  const ROAD_NAME = (/** @type {string} */ id) => /** @type {any} */ ({
    men: t('dff.town.cqMen', 'Swords for Hire'), land: t('dff.town.cqLand', 'Lawless Ground'), works: t('dff.town.cqWorks', 'Walls and Bunks'),
    take: t('dff.town.cqTake', 'First Conquest'), ally: t('dff.town.cqAlly', 'A Friend at the Border'), three: t('dff.town.cqThree', 'Three Banners'), held: t('dff.town.cqHeld', 'Hold the Line'),
    best: t('dff.town.cqBest', 'The Best of Them'), city: t('dff.town.cqCity', 'City Walls'), count: t('dff.town.cqCount', 'A Name Among Lords'), crown: t('dff.town.cqCrown', 'The Crown') })[id];
  const ROAD_IS = (/** @type {string} */ id) => /** @type {any} */ ({
    men: t('dff.town.crMen', 'Have 5 bandits in your pay. Hire them under Army and news.'),
    land: t('dff.town.crLand', 'Drive bandits or monsters out of a lawless place, and claim it.'), works: t('dff.town.crWorks', 'Build barracks or a training ground in one of your towns.'),
    take: t('dff.town.crTake', 'Take a settlement from another lord, by attack or by a march.'), ally: t('dff.town.crAlly', 'Make an alliance with another settlement.'),
    three: t('dff.town.crThree', 'Rule three settlements at once.'), held: t('dff.town.crHeld', 'Be there when soldiers attack a town, and hold it.'),
    best: t('dff.town.crBest', 'Have 5 horsemen or elite soldiers among your garrisons.'), city: t('dff.town.crCity', 'Become lord of a city.'),
    count: t('dff.town.crCount', 'Hold enough land to be called a Count.'), crown: t('dff.town.crCrown', 'Hold enough land to be called a King.') })[id];
  /** How far a step has come. */
  function count(/** @type {string} */ id) {
    const own = myTowns(), ct = Q().ct;
    if (id === 'three') return own.length;
    if (id === 'men') return S().band.n;
    if (id === 'works') return own.filter((/** @type {string} */ k) => B.levelOf(rec(k), 'barracks') || B.levelOf(rec(k), 'training')).length;
    if (id === 'ally') return Object.values(S().ties).filter((/** @type {any} */ x) => x.a).length;
    if (id === 'best') return own.reduce((/** @type {number} */ s, /** @type {string} */ k) => s + c.bestIn(k), 0);
    if (id === 'city') return own.filter((/** @type {string} */ k) => place(k)?.type === 0).length;
    if (id === 'count' || id === 'crown') return c.rank();
    return ct[id] ?? 0;
  }
  const who = (/** @type {string} */ k) => lordName(lord(k), place(k)?.region ?? 0);
  const JOB_NAME = (/** @type {any} */ j) => (j.type === 'clear' ? t('dff.town.jnClear', 'Clear {town}', { town: nameOf(j.k) }) : j.type === 'take' ? t('dff.town.jnTake', 'The Fall of {town}', { town: nameOf(j.k) }) : j.type === 'weaken' ? t('dff.town.jnWeaken', 'Weaken {town}', { town: nameOf(j.k) }) : t('dff.town.jnSend', 'Soldiers for {town}', { town: nameOf(j.k) }));
  function jobIs(/** @type {any} */ j) {
    const giver = nameOf(j.giver), lordly = who(j.giver), town = nameOf(j.k);
    if (j.type === 'clear') return t('dff.town.jiClear', '{lord} of {giver} wants the {foes} driven out of {town}.', { lord: lordly, giver, foes: wildWord(j.k), town });
    if (j.type === 'take') return t('dff.town.jiTake', '{lord} of {giver} wants {town} to have another lord. Take it for yourself, or help {giver} conquer it.', { lord: lordly, giver, town });
    if (j.type === 'weaken') return t('dff.town.jiWeaken', '{lord} of {giver} fears the soldiers of {town}. Leave it no more than {n}, by battle or by plots.', { lord: lordly, giver, town, n: j.need });
    return t('dff.town.jiSend', '{lord} of {giver} is short of soldiers. Send {n} under Diplomacy.', { lord: lordly, giver, n: j.need });
  }
  const gold = (/** @type {any} */ j) => Math.round(L.kindOf(place(j.giver)).fee * ({ clear: 0.35, take: 0.8, weaken: 0.45, send: 0.3 })[/** @type {'clear'} */ (j.type)] / 10) * 10;
  /** What the lord of a settlement asks for now: the same all through these days. */
  function offers(/** @type {string|null} */ k) {
    const p = k ? place(k) : null;
    if (!p || p.wild || !k || lord(k).me) return [];
    const term = Math.floor(today() / OFFER_DAYS), out = /** @type {any[]} */ ([]);
    for (let i = 0; i < 6 && out.length < OFFERS; i++) {
      const s = mix(mix(L.seedOf(p), term), 0xc90 + i), type = JOB_TYPES[(mix(L.seedOf(p), term) + i) % JOB_TYPES.length], id = `${k}:${term}:${type}`;
      if (Q().gone[id] || out.some((x) => x.type === type)) continue;
      const near = L.reachOf(p, type === 'clear' ? wildsIn(p.region) : inRegion(p.region)).map(L.keyOf).filter((/** @type {string} */ x) => (type === 'clear' ? isWild(x) : !lord(x).me && !c.ally(x) && men(x) > 3)).slice(0, 5);
      const to = type === 'send' ? k : near.length ? near[s % near.length] : null;
      if (!to || Q().jobs.some((x) => x.k === to && x.type === type)) continue;
      const n = men(to), short = type === 'send' ? c.room(to) : 0;
      if (type === 'send' && short < 3) continue;
      out.push({ id, type, k: to, giver: k, end: today() + JOB_DAYS, n, need: type === 'weaken' ? Math.max(1, Math.floor(n / 2)) : type === 'send' ? Math.min(short, 5) : 0 });
    }
    return out;
  }
  function accept(/** @type {any} */ j) {
    if (Q().jobs.length >= JOBS_MOST) { o.say(t('dff.town.jobFull', 'You have {n} jobs in hand already.', { n: JOBS_MOST })); return; }
    Q().jobs.push({ ...j, got: 0 }); Q().gone[j.id] = today();
    o.track?.(`TOWNQ:${j.id}`);
    o.say(t('dff.town.jobTaken', 'You take it on: {name}. It is in your journal.', { name: JOB_NAME(j) }));
  }
  function drop(/** @type {any} */ j) { Q().jobs = Q().jobs.filter((/** @type {any} */ x) => x.id !== j.id); addRep(j.giver, -3); o.say(t('dff.town.jobDropped', 'You send word to {town} that it will not be done.', { town: nameOf(j.giver) })); }
  function pay(/** @type {any} */ j) {
    const g = gold(j);
    Q().jobs = Q().jobs.filter((/** @type {any} */ x) => x.id !== j.id);
    o.give(g); addRep(j.giver, 10);
    news(t('dff.town.jobDone', 'Quest done: {name}. {who} of {town} sends {g} gold.', { name: JOB_NAME(j), who: who(j.giver), town: nameOf(j.giver), g }), true);
  }
  const met = (/** @type {any} */ j) => (j.type === 'clear' ? j.got > 0 || !isWild(j.k) : j.type === 'take' ? j.got > 0 || mine(j.k) : j.type === 'weaken' ? j.got > 0 || men(j.k) <= j.need : j.got >= j.need);
  return {
    /** Something the player has done: `land`, `take` a place gained; `won` a battle there; `held` a town defended; `sent` soldiers, `n` of them. */
    did(/** @type {string} */ what, /** @type {string} */ k, n = 1) {
      const q = Q();
      if (COUNTS.includes(what)) q.ct[what] = (q.ct[what] ?? 0) + 1;
      for (const j of q.jobs) if (j.k === k) {
        if (j.type === 'clear' && (what === 'land' || what === 'won')) j.got = 1;
        else if (j.type === 'take' && (what === 'take' || what === 'helped')) j.got = 1;
        else if (j.type === 'weaken' && (what === 'take' || what === 'won' || what === 'helped')) j.got = 1;
        else if (j.type === 'send' && what === 'sent') j.got = (j.got ?? 0) + n;
      }
    },
    /** Twice a second: what is done, and what came too late. */
    look() {
      const q = Q(), d = today(), step = ROAD[q.at];
      if (step && count(step.id) >= step.need) {
        q.at++;
        o.give(step.gold);
        const next = ROAD[q.at];
        news(t('dff.town.roadDone', 'Quest done: {name}. {g} gold.', { name: ROAD_NAME(step.id), g: step.gold }) + (next ? ` ${t('dff.town.roadNext', 'Next: {name}.', { name: ROAD_NAME(next.id) })}` : ` ${t('dff.town.roadEnd', 'The Conqueror\'s Road ends here, with a crown.')}`), true);
        return;
      }
      for (const j of [...q.jobs]) {
        if (met(j)) { pay(j); return; }
        if (d > j.end || !place(j.k) || lord(j.giver).me) { q.jobs = q.jobs.filter((/** @type {any} */ x) => x.id !== j.id); if (d > j.end) { addRep(j.giver, -3); news(t('dff.town.jobLate', 'Too late: {name}. {town} asks somebody else.', { name: JOB_NAME(j), town: nameOf(j.giver) }), true); } return; }
      }
      if (Object.keys(q.gone).length > 40) for (const [k, x] of Object.entries(q.gone)) if (d - x > OFFER_DAYS * 2) delete q.gone[k];
    },
    /** The journal's rows (the quest log's own shape), each with the place it points at. */
    entries() {
      const q = Q(), out = /** @type {any[]} */ ([]), line = (/** @type {string} */ text) => ({ formatting: 'text', text });
      const row = (/** @type {string} */ id, /** @type {string} */ name, /** @type {string[]} */ lines, /** @type {string|null} */ k, /** @type {number|null} */ days) => {
        const message = /** @type {any} */ (lines.map(line)), p = k ? place(k) : null;
        if (p) message.townPlace = { name: p.name, region: p.region, px: p.px, py: p.py };
        out.push({ id: `TOWNQ:${id}`, questId: `townq_${id}`, name, questName: id === 'road' ? 'TOWN_ROAD' : 'TOWN_CONQUEST', ...(days != null ? { clockSeconds: days * 86400 } : {}), messages: [message] });
      };
      const step = ROAD[q.at];
      if (step) row('road', t('dff.town.roadName', 'The Conqueror\'s Road: {name}', { name: ROAD_NAME(step.id) }), [ROAD_IS(step.id), t('dff.town.roadHow', 'Step {i} of {n}. Done: {a} of {b}.', { i: q.at + 1, n: ROAD.length, a: Math.min(step.need, count(step.id)), b: step.need }), t('dff.town.roadPay', 'Reward: {g} gold.', { g: step.gold })], null, null);
      for (const j of q.jobs) row(j.id, JOB_NAME(j), [jobIs(j), t('dff.town.jobPay', 'Reward: {g} gold, and a better name in {town}.', { g: gold(j), town: nameOf(j.giver) })], j.k, Math.max(0, j.end - today()));
      return out;
    },
    /** The town window's page. */
    view(/** @type {string|null} */ k) {
      const q = Q(), step = ROAD[q.at], blocks = /** @type {any[]} */ ([]), left = (/** @type {number} */ n) => t('dff.town.jobLeft', '{n} days left', { n: Math.max(0, n) });
      blocks.push({ type: 'stats', wide: true, h: t('dff.town.hRoad', 'The Conqueror\'s Road ({i} of {n})', { i: Math.min(q.at + 1, ROAD.length), n: ROAD.length }), items: [step ? { label: ROAD_NAME(step.id), value: Math.min(step.need, count(step.id)), max: step.need, ink: '#e0b03a' } : { label: t('dff.town.roadOver', 'Walked to its end'), value: 1, max: 1, text: '', ink: '#e0b03a' }] });
      if (step) blocks.push({ type: 'text', wide: true, lines: [`${ROAD_IS(step.id)} ${t('dff.town.roadPay', 'Reward: {g} gold.', { g: step.gold })}`] });
      const card = (/** @type {any} */ j, /** @type {any[]} */ acts, /** @type {string} */ foot) => ({ type: 'group', items: [{ type: 'text', h: JOB_NAME(j), lines: [jobIs(j), `${t('dff.town.jobPay', 'Reward: {g} gold, and a better name in {town}.', { g: gold(j), town: nameOf(j.giver) })} ${foot}`] }, { type: 'acts', items: acts }] });
      blocks.push({ type: 'text', wide: true, h: t('dff.town.hJobs', 'Your jobs ({n} of {m})', { n: q.jobs.length, m: JOBS_MOST }), lines: q.jobs.length ? [] : [t('dff.town.noJobs', 'None. Lords who need something done ask for it here, in their own towns.')] });
      for (const j of q.jobs) blocks.push(card(j, [{ label: t('dff.town.jobDrop', 'Give it up'), act: () => drop(j) }], left(j.end - today())));
      const asks = offers(k);
      if (k && !mine(k)) blocks.push({ type: 'text', wide: true, h: t('dff.town.hAsks', 'What {town} asks', { town: nameOf(k) }), lines: asks.length ? [] : [t('dff.town.noAsks', 'Nothing now. Ask again in a few days, or in another town.')] });
      for (const j of asks) blocks.push(card(j, [{ label: t('dff.town.jobTake', 'Take the job'), kind: 'main', act: () => accept(j) }], t('dff.town.jobDays', '{n} days to do it.', { n: JOB_DAYS })));
      return blocks;
    },
    offers, accept, count,
  };
}
