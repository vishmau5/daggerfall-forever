// @ts-check
// TOWN POLITICS, THE VILLAGERS THEMSELVES (Daggerfall Ultimate): a lord's page on each of the people of a town - who they are, what
// they are doing now and through the day, what they earn - and the work and the errands a lord gives them. workerLaw.js holds the
// rules; the people are the living town's own residents where it stands (world.js `residents`), else worked out of the town's number.
import { t } from '../textManager.js';
import { mix } from '../cityEvents/cityEventLaw.js';
import * as L from './townLaw.js';
import * as V from './villageLaw.js';
import * as B from './townWorks.js';
import * as W from './workerLaw.js';
import { isNpcAutonomyOn } from '../npcAutonomy/npcAutonomyConfig.js';
import { getResidentAutonomyPlan } from '../npcAutonomy/npcAutonomyStore.js';

const SHOWN = 60;
const PLANS = /** @type {Record<string, { job: string, as: string }>} */ (Object.fromEntries(W.WORKER_JOBS.map((as) => [as, Object.freeze({ job: /** @type {any} */ (W.WORK)[as].plan, as })])));
/** @param {any} c what townPolitics.js lends */
export function createWorkers(c) {
  const { o, place, today, mine, men, rec, open_, laws, addRep, tell, news, poor, stars, crowd, goodLevel } = c;
  const JOB = (/** @type {string} */ x) => /** @type {any} */ ({ farmer: t('dff.town.wjFarmer', 'Farmer'), woodcutter: t('dff.town.wjWood', 'Woodcutter'), miner: t('dff.town.wjMiner', 'Miner'), soldier: t('dff.town.wjSoldier', 'Soldier'), hunter: t('dff.town.wjHunter', 'Hunter'),
    smith: t('dff.town.wjSmith', 'Smith'), builder: t('dff.town.wjBuilder', 'Builder'), trader: t('dff.town.wjTrader', 'Trader'), healer: t('dff.town.wjHealer', 'Healer'), homemaker: t('dff.town.wjHome', 'Homemaker'), keeper: t('dff.town.wjKeeper', 'Shopkeeper'), helper: t('dff.town.wjHelper', 'Shop hand'), clerk: t('dff.town.wjClerk', 'Clerk'),
    scholar: t('dff.town.wjScholar', 'Scholar'), innkeeper: t('dff.town.wjInn', 'Innkeeper'), server: t('dff.town.wjServer', 'Server'), priest: t('dff.town.wjPriest', 'Priest'), guildsman: t('dff.town.wjGuild', 'Guild member'), courtier: t('dff.town.wjCourt', 'Courtier'), labourer: t('dff.town.wjLabour', 'Labourer'), fisher: t('dff.town.wjFisher', 'Fisher'),
    crafter: t('dff.town.wjCrafter', 'Crafter'), beggar: t('dff.town.wjBeggar', 'Beggar'), merchant: t('dff.town.wjMerchant', 'Merchant'), sailor: t('dff.town.wjSailor', 'Sailor'), noble: t('dff.town.wjNoble', 'Noble'), carter: t('dff.town.wjCarter', 'Carter') })[x] ?? t('dff.town.wjOther', 'Townsperson');
  const GIFT = (/** @type {string} */ x, weak = false) => /** @type {any} */ (weak ? { strong: t('dff.town.gwStrong', 'Frail'), nimble: t('dff.town.gwNimble', 'Clumsy'), clever: t('dff.town.gwClever', 'Slow to learn'), patient: t('dff.town.gwPatient', 'Hot-tempered'), brave: t('dff.town.gwBrave', 'Cowardly'), sharp: t('dff.town.gwSharp', 'Poor eyes'), hardy: t('dff.town.gwHardy', 'Sickly'), charming: t('dff.town.gwCharm', 'Shy') }
    : { strong: t('dff.town.gfStrong', 'Strong'), nimble: t('dff.town.gfNimble', 'Nimble'), clever: t('dff.town.gfClever', 'Clever'), patient: t('dff.town.gfPatient', 'Patient'), brave: t('dff.town.gfBrave', 'Brave'), sharp: t('dff.town.gfSharp', 'Sharp-eyed'), hardy: t('dff.town.gfHardy', 'Hardy'), charming: t('dff.town.gfCharm', 'Charming') })[x];
  const TRAIT = (/** @type {string} */ x) => /** @type {any} */ ({ early: t('dff.town.wtEarly', 'Early riser'), owl: t('dff.town.wtOwl', 'Night owl'), drinker: t('dff.town.wtDrinker', 'Drinker'), pious: t('dff.town.wtPious', 'Pious'), merry: t('dff.town.wtMerry', 'Merry'), loner: t('dff.town.wtLoner', 'Loner'),
    worker: t('dff.town.wtWorker', 'Hard worker'), lazy: t('dff.town.wtLazy', 'Lazy'), thrifty: t('dff.town.wtThrifty', 'Thrifty'), greedy: t('dff.town.wtGreedy', 'Greedy'), loyal: t('dff.town.wtLoyal', 'Loyal'), restless: t('dff.town.wtRestless', 'Restless') })[x];
  const ERRAND = (/** @type {string} */ x) => /** @type {any} */ ({ wood: t('dff.town.weWood', 'Fetch wood'), food: t('dff.town.weFood', 'Hunt for food'), ore: t('dff.town.weOre', 'Dig for ore'), build: t('dff.town.weBuild', 'Help the builders'), market: t('dff.town.weMarket', 'Sell at the market'), drill: t('dff.town.weDrill', 'Train the soldiers'),
    praise: t('dff.town.wePraise', 'Speak well of you'), heal: t('dff.town.weHeal', 'Bring settlers and heal the sick') })[x];
  const DOING = (/** @type {string} */ x) => /** @type {any} */ ({ home: t('dff.town.wdHome', 'at home'), sleep: t('dff.town.wdSleep', 'asleep'), patrol: t('dff.town.wdWatch', 'on patrol'), work: t('dff.town.wdWork', 'at work'), walk: t('dff.town.wdWalk', 'walking'), market: t('dff.town.wdMarket', 'at the market'), social: t('dff.town.wdSocial', 'talking in the street'), stall: t('dff.town.wdStall', 'at a stall'), tavern: t('dff.town.wdTavern', 'at the tavern'),
    temple: t('dff.town.wdTemple', 'at the temple'), fields: t('dff.town.wdFields', 'at work outside the town'), shop: t('dff.town.wdShop', 'in a shop'), visit: t('dff.town.wdVisit', 'visiting'), guild: t('dff.town.wdGuild', 'at the guild'), post: t('dff.town.wdPost', 'on guard'), watch: t('dff.town.wdWatch', 'on patrol'), beg: t('dff.town.wdBeg', 'begging'), dock: t('dff.town.wdDock', 'at the docks') })[x] ?? t('dff.town.wdAway', 'away');
  const now = () => o.minute();
  const at_ = (/** @type {any} */ e, idle = false, odd = false) => (odd && e === 'stall' ? DOING('work') : idle && ['work', 'stall', 'fields'].includes(e) ? t('dff.town.wdLook', 'looking for work') : DOING(e || 'home'));
  const clock = (/** @type {number} */ h) => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.round((h % 1) * 60) % 60).padStart(2, '0')}`;

  /** The living town's own people where the player stands in it: { list, now(id), day(id) }, else null. */
  const living = (/** @type {string} */ k) => (k === c.here() ? o.residents?.() ?? null : null);
  let kept = /** @type {any} */ (null);
  /** Everybody of a town who can be given work, as souls; those far away or grown out of the list are still known by what was written. */
  function soulsOf(/** @type {string} */ k) {
    const live = living(k), wk = rec(k)?.wk ?? {}, sig = `${k}|${live?.sig ?? ''}|${Object.keys(wk).join()}|${live ? '' : L.folkNow(place(k), rec(k))}`;
    if (kept?.sig === sig) return kept.all;
    const all = live ? live.list.map((/** @type {any} */ r) => W.soulOf(r, mix(r.town >>> 0, idSeed(r.id)))) : crowd(k, 'folk').all.slice(0, 200).map((/** @type {V.Person} */ q) => ({ id: `f${q.i}`, seed: q.seed, name: o.person(q.seed, place(k).region), job: OWN[q.art] ?? 'labourer' }));
    const have = new Set(all.map((/** @type {W.Soul} */ w) => w.id));
    for (const [id, x] of Object.entries(wk)) if (!have.has(id)) all.push(W.readSoul(id, x));
    kept = { sig, all };
    return all;
  }
  const OWN = /** @type {Record<string, string>} */ ({ grower: 'farmer', trader: 'merchant', healer: 'priest', smith: 'smith', builder: 'labourer', hunter: 'hunter', singer: 'crafter', groom: 'helper', woodsman: 'labourer', miner: 'labourer' });
  const known = (/** @type {string} */ k, /** @type {string} */ id) => soulsOf(k).find((/** @type {W.Soul} */ w) => w.id === id) ?? null;
  const of = (/** @type {string} */ k, /** @type {string} */ id) => rec(k)?.wk?.[id] ?? null;
  const working = (/** @type {string} */ k) => Object.entries(rec(k)?.wk ?? {}).map(([id, x]) => ({ w: W.readSoul(id, x), x }));
  const count = (/** @type {string} */ k, /** @type {string} */ job) => working(k).filter((y) => y.x.j === job).length;
  const able = (/** @type {any} */ y, /** @type {number} */ d) => W.ableAt(y.w, y.x.j, d - y.x.d);
  const sum = (/** @type {string} */ k, /** @type {string} */ job, d = today()) => working(k).filter((y) => y.x.j === job).reduce((n, y) => n + able(y, d), 0);

  /** What a work does for the town, as a line and a day's number. */
  function doesFor(/** @type {string} */ k, /** @type {W.Soul} */ w, /** @type {string} */ job, days = 0) {
    const a = W.ableAt(w, job, days), g = /** @type {any} */ (W.WORK)[job].good, n = g ? W.bringsOf(job, a, goodLevel(rec(k), g), L.seedOf(place(k))) : 0;
    return g === 'fruit' ? t('dff.town.woFood', '+{n} food a day', { n: n.toFixed(1) }) : g === 'wood' ? t('dff.town.woWood', '+{n} wood a day', { n: n.toFixed(1) }) : g === 'ore' ? t('dff.town.woOre', '+{n} ore a day', { n: n.toFixed(1) })
      : job === 'soldier' ? t('dff.town.woSoldier', '+1 soldier, +{n} in a fight', { n: (a * 0.4).toFixed(1) }) : job === 'smith' ? t('dff.town.woSmith', 'arms soldiers better, uses ore') : job === 'builder' ? t('dff.town.woBuilder', 'three of them build a day faster') : job === 'trader' ? t('dff.town.woTrader', '+{n} gold a day', { n: Math.round(a * 3) }) : t('dff.town.woHealer', 'more villagers settle here');
  }
  function write(/** @type {string} */ k, /** @type {W.Soul} */ w, /** @type {any} */ more) {
    const r = open_(k), was = r.wk?.[w.id], g = W.purseOf(w, was ?? null, today()), x = { ...W.written(w), j: was?.j ?? null, d: today(), g, ...(was?.t ? { t: was.t, td: was.td } : {}), ...more };
    if (!x.t) { delete x.t; delete x.td; }
    if (was?.j === x.j && was) { x.d = was.d; x.g = was.g; }   // the days at a work go on through an errand
    r.wk = { ...(r.wk ?? {}) };
    if (x.j || x.t) r.wk[w.id] = x; else delete r.wk[w.id];
    if (!Object.keys(r.wk).length) delete r.wk;
    kept = null; tell(k);
  }
  const room = (/** @type {string} */ k, /** @type {string} */ id) => { if (of(k, id) || working(k).length < W.WORKERS_MOST) return true; o.say(t('dff.town.wkMost', 'You have given work to {n} people here already. Let somebody go first.', { n: W.WORKERS_MOST })); return false; };
  /** Give somebody work, or (null) let them go back to their own. */
  function assign(/** @type {string} */ k, /** @type {W.Soul} */ w, /** @type {string|null} */ job) {
    const p = /** @type {L.Place} */ (place(k)), r = open_(k), was = of(k, w.id)?.j ?? null;
    if (was === job || !mine(k)) return;
    if (job && !room(k, w.id)) return;
    if (job === 'soldier') {
      if (c.spoiled(k)) { o.say(c.spoiledLine(k)); return; }
      if (!B.levelOf(r, 'barracks')) { o.say(t('dff.town.wkNoBarracks', 'Build barracks first. Soldiers need a roof and arms.')); return; }
      if (B.mayDraft(p, r, L.menMost(p, laws(k), r) - men(k)) < 1) { o.say(t('dff.town.wkNoRoom', 'There is no room in the barracks, or too few villagers are left.')); return; }
      if (!o.pay(B.DRAFT_GOLD)) { poor(); return; }
      const folk = L.folkNow(p, r), had = men(k);
      c.raw(k, 1); r.v = folk - 1; r.s = had + 1;
    } else if (was === 'soldier' && men(k) > 0) { const folk = L.folkNow(p, r); r.s = men(k) - 1; r.v = folk + 1; if (r.v >= L.folkOf(p)) delete r.v; }
    write(k, w, { j: job });
    o.replan?.();
    o.say(job ? t('dff.town.wkSet', '{name} is a {job} of {town} now.', { name: w.name, job: JOB(job).toLowerCase(), town: p.name }) : t('dff.town.wkFree', '{name} goes back to their own work.', { name: w.name }));
  }
  const out = (/** @type {string} */ k) => working(k).filter((y) => y.x.t).length;
  function send(/** @type {string} */ k, /** @type {W.Soul} */ w, /** @type {string} */ id) {
    const e = /** @type {any} */ (W.ERRANDS)[id], r = open_(k);
    if (!mine(k) || of(k, w.id)?.t || !room(k, w.id)) return;
    if (out(k) >= W.ERRANDS_MOST) { o.say(t('dff.town.weMost', '{n} people are on errands for you already.', { n: W.ERRANDS_MOST })); return; }
    if (id === 'build' && !r.bq) { o.say(t('dff.town.weNoBuild', 'Nothing is being built here now.')); return; }
    if (id === 'drill' && (!men(k) || !B.levelOf(r, 'training'))) { o.say(t('dff.town.weNoDrill', 'That needs soldiers, and a training ground.')); return; }
    if ((id === 'praise' || id === 'build') && working(k).some((y) => y.x.t === id)) { o.say(t('dff.town.weOne', 'Somebody does that already.')); return; }
    write(k, w, { t: id, td: today() + e.days });
    o.replan?.();
    o.say(e.days === 1 ? t('dff.town.weSent', '{name}: {what}. Back tomorrow.', { name: w.name, what: ERRAND(id).toLowerCase() }) : t('dff.town.weSentN', '{name}: {what}. Back in {d} days.', { name: w.name, what: ERRAND(id).toLowerCase(), d: e.days }));
  }
  const word = (/** @type {any} */ g) => [g.wood ? t('dff.town.erWood', '{n} wood', { n: g.wood }) : '', g.fruit ? t('dff.town.erFood', '{n} food', { n: g.fruit }) : '', g.ore ? t('dff.town.erOre', '{n} ore', { n: g.ore }) : '', g.gold ? t('dff.town.erGold', '{n} gold', { n: g.gold }) : '', g.days ? t('dff.town.erDays', 'a day saved on the building') : '',
    g.drill ? t('dff.town.erDrill', 'better soldiers') : '', g.rep ? t('dff.town.erRep', 'a better name for you') : '', g.folk ? t('dff.town.erFolk', '{n} new villagers', { n: g.folk }) : ''].filter(Boolean).join(', ');

  /** One day over a town's workers. `st` its store, `most(good)` what it holds. */
  function day(/** @type {string} */ k, /** @type {L.Place} */ p, /** @type {any} */ r, /** @type {any} */ st, /** @type {(g: string) => number} */ most, /** @type {number} */ d, more = 1) {
    if (!r.wk) return;
    const put = (/** @type {string} */ g, /** @type {number} */ n) => { if (st) st[g] = Math.min(Math.max(st[g], most(g)), st[g] + n); }, seed = L.seedOf(p), tellOf = (/** @type {string} */ text) => { if (mine(k)) news(text, false, d); };
    const wk = { ...r.wk }, settle = (/** @type {number} */ n) => { if (r.v != null) { r.v += n; if (r.v >= L.folkOf(p)) delete r.v; } };
    let soldiers = men(k);
    for (const [id, x] of Object.entries(wk)) {
      const w = W.readSoul(id, x), a = x.j ? W.ableAt(w, x.j, d - x.d) : 0;
      if (x.t && d >= x.td) {   // home from an errand
        const g = /** @type {any} */ (W.errandGives(x.t, W.ableAt(w, /** @type {any} */ (W.ERRANDS)[x.t].as)));
        for (const m of V.GOODS) if (g[m]) put(m, g[m]);
        if (g.gold) r.g = (r.g ?? 0) + g.gold;
        if (g.days && r.bq) r.bq = { ...r.bq, day: r.bq.day - 1 };
        if (g.drill) r.q = Math.max(B.skillOf(r), Math.min(B.skillMost(r), B.skillOf(r) + g.drill));
        if (g.rep && mine(k)) addRep(k, g.rep);
        if (g.folk) settle(g.folk);
        tellOf(t('dff.town.erDone', '{name} of {town} is back: {what}.', { name: x.n, town: p.name, what: word(g) }));
        const y = { ...x }; delete y.t; delete y.td;
        if (y.j) wk[id] = y; else { delete wk[id]; continue; }
      } else if (x.t) continue;   // away: their own work waits
      if (!x.j) { if (!x.t) delete wk[id]; continue; }
      if (x.j === 'soldier') { if (soldiers > 0) soldiers--; else { delete wk[id]; tellOf(t('dff.town.wkFell', '{name}, soldier of {town}, has not come back from the fighting.', { name: x.n, town: p.name })); } continue; }
      const good = /** @type {any} */ (W.WORK)[x.j].good;
      if (good) put(good, W.bringsOf(x.j, a, goodLevel(r, good), seed) * more);
      else if (x.j === 'trader') r.g = (r.g ?? 0) + Math.round(a * 3);
      else if (x.j === 'smith') { if (st && st.ore >= 0.2 && men(k) > 0 && B.skillOf(r) < B.skillMost(r)) { st.ore -= 0.2; r.q = Math.min(B.skillMost(r), B.skillOf(r) + 0.25 * a); } }
      else if (x.j === 'healer') { if (mix(mix(x.s, d), 0x5e) % 100 < a * 40) settle(1); }
      if (W.leaves(w, x, d)) { delete wk[id]; tellOf(t('dff.town.wkQuit', '{name} of {town} was unhappy as a {job} and has gone back to their own work.', { name: x.n, town: p.name, job: JOB(x.j).toLowerCase() })); }
    }
    if (Object.keys(wk).length) r.wk = wk; else delete r.wk;
    kept = null;
  }

  let show = 'all';
  const only = (/** @type {string} */ id) => { show = id; c.go('folk'); };   // the first of them is looked at
  const jobWord = (/** @type {W.Soul} */ w, /** @type {any} */ x) => (x?.j ? JOB(x.j) : W.workless(w, x) && w.job !== 'beggar' ? t('dff.town.wjNone', 'Out of work') : JOB(w.job ?? ''));
  /** The Villagers tab. @returns {{ picked: string|null, blocks: any[] }} */
  function view(/** @type {string} */ k, /** @type {string|null} */ picked) {
    const all = soulsOf(k), d = today(), wk = rec(k)?.wk ?? {}, live = living(k), blocks = /** @type {any[]} */ ([]);
    const none = all.filter((/** @type {W.Soul} */ w) => W.workless(w, wk[w.id])), yours = all.filter((/** @type {W.Soul} */ w) => wk[w.id]);
    const best_ = W.WORKER_JOBS.includes(show), best = (/** @type {string} */ job) => [...all].filter((w) => wk[w.id]?.j !== job).sort((a, b) => W.ableAt(b, job) - W.ableAt(a, job));
    const list = show === 'yours' ? yours : show === 'none' ? none : W.WORKER_JOBS.includes(show) ? [...all.filter((/** @type {W.Soul} */ w) => wk[w.id]?.j === show), ...best(show)] : [...yours, ...all.filter((/** @type {W.Soul} */ w) => !wk[w.id])];
    const sel = list.find((/** @type {W.Soul} */ w) => w.id === picked) ?? known(k, picked ?? '') ?? list[0] ?? null;
    blocks.push({ type: 'acts', wide: true, h: t('dff.town.wkCount', 'Working for you: {n}. Out of work: {m}.', { n: yours.length, m: none.length }), items: [['all', t('dff.town.wfAll', 'Everybody')], ['yours', t('dff.town.wfYours', 'Working for you')], ['none', t('dff.town.wfNone', 'Out of work')]]
      .map(([id, label]) => ({ label, kind: show === id ? 'main' : '', act: () => only(id) })).concat({ label: best_ ? t('dff.town.wfBest', 'Best {job}', { job: JOB(show).toLowerCase() }) : t('dff.town.wfFind', 'Find the best for a work'), kind: best_ ? 'main' : '',
        act: () => c.list([t('dff.town.wfWhich', 'The best for which work?')], W.WORKER_JOBS.map((j) => [JOB(j), () => only(j)])) }) });
    blocks.push({ type: 'rows', h: list.length > SHOWN ? t('dff.town.wkFirst', 'The first {n} of {m}', { n: SHOWN, m: list.length }) : t('dff.town.hVillagers', 'The people'), items: list.length ? list.slice(0, SHOWN).map((/** @type {W.Soul} */ w) => ({ key: w.id, on: w === sel, stance: wk[w.id] ? 'mine' : W.workless(w, wk[w.id]) ? 'hostile' : undefined, name: w.name,
      meta: W.WORKER_JOBS.includes(show) && wk[w.id]?.j !== show ? `${jobWord(w, wk[w.id])} ${stars(W.skillAt(w, show))}` : jobWord(w, wk[w.id]) })) : [{ name: t('dff.town.nobody', 'nobody') }] });
    if (sel) blocks.push({ type: 'stick', items: page(k, sel, live, d) });
    return { picked: sel?.id ?? null, blocks };
  }
  /** One of them. */
  function page(/** @type {string} */ k, /** @type {W.Soul} */ w, /** @type {any} */ live, /** @type {number} */ d) {
    const x = of(k, w.id), n = W.natureOf(w), money = W.payOf(w, x, d), mood = W.moodOf(w, x, d), odd = (x?.j ? x.j === 'builder' : ['labourer', 'courier'].includes(w.job ?? '')), hours = live?.day(w.id) ?? W.hoursOf(w, x), min = now();
    const at = live ? live.now(w.id) : [...hours].reverse().find((/** @type {any} */ [h]) => h * 60 <= min)?.[1], days = x?.j ? d - x.d : 0;
    const auto = isNpcAutonomyOn() ? getResidentAutonomyPlan(k, w, d, { workerRec: x, taxRate: V.taxRate(laws(k)) }) : null;
    const GOAL_WORD = (/** @type {string} */ g) => /** @type {any} */ ({
      work: t('dff.autonomy.gWork', 'Working their trade'),
      forage_food: t('dff.autonomy.gFood', 'Searching for food'),
      shop_upgrade: t('dff.autonomy.gShop', 'Upgrading personal gear'),
      seek_work: t('dff.autonomy.gSeek', 'Seeking employment'),
      shelter: t('dff.autonomy.gShelter', 'Sheltering from danger'),
      socialize: t('dff.autonomy.gSocial', 'Visiting neighbours'),
      migrate: t('dff.autonomy.gMigrate', 'Considering moving away'),
    })[g] ?? g;
    const familyLines = [];
    if (auto?.family) {
      const f = auto.family;
      familyLines.push(t('dff.autonomy.wpAge', 'Age: {age}.', { age: f.age }) + (f.houseName ? ` ${t('dff.autonomy.wpHouse', 'House {house}.', { house: f.houseName })}` : ''));
      if (f.spouseName) familyLines.push(t('dff.autonomy.wpSpouse', 'Spouse: {name}.', { name: f.spouseName }));
      if (f.children?.length) familyLines.push(t('dff.autonomy.wpKids', 'Children: {list}.', { list: f.children.map((/** @type {any} */ kid) => `${kid.name} (${kid.age})`).join(', ') }));
      if (f.inheritedFrom) familyLines.push(t('dff.autonomy.wpHeir', 'Inherited trade from {name}.', { name: f.inheritedFrom }));
    }
    if (auto) familyLines.push(t('dff.autonomy.wpGoal', 'Goal: {goal}.', { goal: GOAL_WORD(auto.goal) }));
    return [
      { type: 'text', h: w.name, lines: [x?.j ? `${JOB(x.j)} ${stars(W.skillAt(w, x.j, days))} (${doesFor(k, w, x.j, days)})` : (auto?.selfJob ? `${JOB(auto.selfJob)} (${t('dff.autonomy.selfTag', 'self-employed')})` : jobWord(w, x)), x?.t ? t('dff.town.wpErrand', 'On an errand: {what}, back {when}.', { what: ERRAND(x.t).toLowerCase(), when: c.days_(x.td - d) }) : t('dff.town.wpNow', 'Now: {what}.', { what: at_(at, W.workless(w, x), odd) }),
        t('dff.town.wpGift', 'Strength: {a}. Weakness: {b}.', { a: GIFT(n.strength), b: GIFT(n.weakness, true) }), t('dff.town.wpTraits', 'Traits: {x}.', { x: n.traits.map(TRAIT).join(', ') }), t('dff.town.wpBorn', 'Born for: {job}.', { job: JOB(n.gift).toLowerCase() }),
        t('dff.town.wpGold', 'Purse: {g} gold. Earns {a} a day and keeps {b}.', { g: W.purseOf(w, x, d), a: money.pay.toFixed(1), b: money.keeps.toFixed(1) }), ...familyLines] },
      { type: 'stats', items: [
        { label: t('dff.town.wpMood', 'Mood'), value: mood, max: 100, ink: mood < W.LEAVES_AT ? '#e24040' : '#46b85c' },
        ...(auto ? [
          { label: t('dff.autonomy.stFood', 'Sustenance'), value: auto.needs.sustenance, max: 100, ink: auto.needs.sustenance < 40 ? '#e24040' : '#c9a24a' },
          { label: t('dff.autonomy.stSafe', 'Safety'), value: auto.needs.safety, max: 100, ink: auto.needs.safety < 40 ? '#e24040' : '#5c86b0' },
        ] : []),
      ] },
      { type: 'acts', h: t('dff.town.wpWork', 'Give them work'), items: [...W.WORKER_JOBS.map((j) => ({ label: `${JOB(j)} ${stars(W.skillAt(w, j, x?.j === j ? days : 0))} ${doesFor(k, w, j)}${j === 'soldier' && x?.j !== 'soldier' ? ` (${B.DRAFT_GOLD} ${t('dff.town.goldWord', 'gold')})` : ''}`, kind: x?.j === j ? 'main' : '', act: () => assign(k, w, j) })),
        ...(x?.j ? [{ label: t('dff.town.wpFree', 'Back to their own work'), kind: 'danger', act: () => assign(k, w, null) }] : [])] },
      ...(x?.t ? [] : [{ type: 'acts', h: t('dff.town.wpSend', 'Send them on an errand'), items: W.ERRAND_IDS.map((id) => ({ label: `${ERRAND(id)} (${word(W.errandGives(id, W.ableAt(w, W.ERRANDS[id].as)))})`, act: () => send(k, w, id) })) }]),
      { type: 'rows', h: t('dff.town.wpDay', 'Their day'), items: hours.map((/** @type {any} */ [h, what]) => ({ name: at_(what, W.workless(w, x), odd), meta: clock(h) })) }];
  }
  /** The ledger's rows, its page without the giving, and the trades by number (townHall.js). */
  const rows = (/** @type {string} */ k, /** @type {W.Soul[]} */ all) => { const live = living(k); return all.map((w) => ({ key: w.id, name: w.name, stance: W.workless(w, of(k, w.id)) ? 'hostile' : undefined, meta: live ? `${jobWord(w, of(k, w.id))}, ${at_(live.now(w.id), W.workless(w, of(k, w.id)))}` : jobWord(w, of(k, w.id)) })); };
  const facts = (/** @type {string} */ k, /** @type {W.Soul} */ w) => page(k, w, living(k), today()).filter((x) => x.type !== 'acts');
  function trades(/** @type {string} */ k) {
    const n = /** @type {Map<string, number>} */ (new Map()), none = t('dff.town.wjNone', 'Out of work');
    for (const w of soulsOf(k)) { const x = of(k, w.id), name = W.workless(w, x) ? none : jobWord(w, x); n.set(name, (n.get(name) ?? 0) + 1); }
    return [...n].map(([name, m]) => ({ name, n: m, none: name === none })).sort((a, b) => b.n - a.n);
  }
  const brings = (/** @type {string} */ k, /** @type {string} */ g) => working(k).reduce((n, y) => n + (y.x.j && !y.x.t && /** @type {any} */ (W.WORK)[y.x.j].good === g ? W.bringsOf(y.x.j, able(y, today()), goodLevel(rec(k), g), L.seedOf(place(k))) : 0), 0);
  return { rows, facts, trades, brings, view, day, assign, send, soulsOf, known, sum, count, page,
    /** Look at somebody first when the page opens. */
    look() { show = 'all'; },
    /** How a resident's day is planned by the work given them, or null (livingTown.js `workOf`). */
    planOf(/** @type {string} */ k, /** @type {string} */ id) { const x = of(k, id); if (!x) return null; return PLANS[x.t ? /** @type {any} */ (W.ERRANDS)[x.t].as : x.j] ?? null; },
    /** Of 100, what the soldiers a lord chose add to a fight, by their own strength. */
    edge: (/** @type {string} */ k) => Math.min(8, sum(k, 'soldier') * 0.4),
    /** How the people without work weigh on a lord's name in a day; and the poor of a town nobody looks after. */
    grumble(/** @type {string} */ k) { if (!living(k)) return 0; const all = soulsOf(k), wk = rec(k)?.wk ?? {}, n = all.filter((/** @type {W.Soul} */ w) => W.workless(w, wk[w.id])).length; return all.length ? L.clamp((0.06 - n / all.length) * 3, -0.3, 0.15) : 0; } };
}
/** A resident's id as a number. */
const idSeed = (/** @type {string} */ id) => { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); return h >>> 0; };
