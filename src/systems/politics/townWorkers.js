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
import * as P from './patrolLaw.js';
import { shownItemName } from '../item/itemInfo.js';
import { isNpcAutonomyOn } from '../npcAutonomy/npcAutonomyConfig.js';
import { taxOn } from '../npcAutonomy/npcPurse.js';
import { getPurse, saidJob, getResidentAutonomyPlan } from '../npcAutonomy/npcAutonomyStore.js';
import { buildNpcInspectSheet } from '../livingWorld/dfNpcMind.js';

const SHOWN = 60;
const PLANS = /** @type {Record<string, { job: string, as: string }>} */ (Object.fromEntries(W.WORKER_JOBS.map((as) => [as, Object.freeze({ job: /** @type {any} */ (W.WORK)[as].plan, as })])));
/** @param {any} c what townPolitics.js lends */
export function createWorkers(c) {
  const { o, place, today, mine, men, rec, open_, laws, addRep, tell, news, poor, stars, crowd, goodLevel } = c;
  const JOB = (/** @type {string} */ x) => /** @type {any} */ ({ farmer: t('dff.town.wjFarmer', 'Farmer'), woodcutter: t('dff.town.wjWood', 'Woodcutter'), miner: t('dff.town.wjMiner', 'Miner'), soldier: t('dff.town.wjSoldier', 'Soldier'), hunter: t('dff.town.wjHunter', 'Hunter'),
    guard: t('dff.town.wjGuard', 'Town guard'), messenger: t('dff.town.wjMessenger', 'Messenger'), courier: t('dff.town.wjMessenger', 'Messenger'), ringer: t('dff.town.wjRinger', 'Bell ringer'), trainer: t('dff.town.wjTrainer', 'Horse trainer'), thief: t('dff.town.wjThief', 'Thief'),
    smith: t('dff.town.wjSmith', 'Smith'), builder: t('dff.town.wjBuilder', 'Builder'), trader: t('dff.town.wjTrader', 'Trader'), healer: t('dff.town.wjHealer', 'Healer'), homemaker: t('dff.town.wjHome', 'Homemaker'), keeper: t('dff.town.wjKeeper', 'Shopkeeper'), helper: t('dff.town.wjHelper', 'Shop hand'), clerk: t('dff.town.wjClerk', 'Clerk'),
    scholar: t('dff.town.wjScholar', 'Scholar'), innkeeper: t('dff.town.wjInn', 'Innkeeper'), server: t('dff.town.wjServer', 'Server'), priest: t('dff.town.wjPriest', 'Priest'), guildsman: t('dff.town.wjGuild', 'Guild member'), courtier: t('dff.town.wjCourt', 'Courtier'), labourer: t('dff.town.wjLabour', 'Labourer'), fisher: t('dff.town.wjFisher', 'Fisherman'),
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

  /** NPC OVERHAUL: the works of the town's coin, by what they do. */
  const NEW_WORK = (/** @type {string} */ job, /** @type {number} */ a) => (job === 'guard' ? t('dff.town.woGuard', 'patrols, and catches {n} more of every 100 thieves', { n: Math.round(a * 9) }) : job === 'messenger' ? t('dff.town.woMessenger', '+{n} to your name a day', { n: (a * 0.15).toFixed(2) })
    : job === 'ringer' ? t('dff.town.woRinger', 'warns of raids half an hour early, +{n} in defence', { n: Math.round(ringEdge(a)) }) : job === 'trainer' ? t('dff.town.woTrainer', '+{n} horsemen of every 100 soldiers a day, cheaper horses', { n: (a * 1.2).toFixed(1) }) : job === 'thief' ? t('dff.town.woThief', '+{n} gold a night from other towns, if not caught', { n: Math.round(a * 4) }) : null);
  const ringEdge = (/** @type {number} */ a) => Math.min(6, 3 + a);
  /** One with the coin they truly have (npcAutonomy/npcPurse.js), where the town's is kept. */
  const coined = (/** @type {string} */ k, /** @type {W.Soul} */ w) => { const own = getPurse(k, w.id); return own ? { ...w, coin: own.coin } : w; };
  /** The work as people know it: the lord's, or the town's own. */
  const recOf = (/** @type {string} */ k, /** @type {W.Soul} */ w) => { const x = of(k, w.id); if (x?.j || !isNpcAutonomyOn()) return x; const j = saidJob(k, w, x); return j ? { j, d: today() - 10, g: 15, own: true } : x; };

  /** What a work does for the town, as a line and a day's number. */
  function doesFor(/** @type {string} */ k, /** @type {W.Soul} */ w, /** @type {string} */ job, days = 0) {
    const a = W.ableAt(w, job, days), g = /** @type {any} */ (W.WORK)[job].good, n = g ? W.bringsOf(job, a, goodLevel(rec(k), g), L.seedOf(place(k))) : 0;
    return g === 'fruit' ? t('dff.town.woFood', '+{n} food a day', { n: n.toFixed(1) }) : g === 'wood' ? t('dff.town.woWood', '+{n} wood a day', { n: n.toFixed(1) }) : g === 'ore' ? t('dff.town.woOre', '+{n} ore a day', { n: n.toFixed(1) })
      : job === 'soldier' ? t('dff.town.woSoldier', '+1 soldier, +{n} in a fight', { n: (a * 0.4).toFixed(1) }) : job === 'smith' ? t('dff.town.woSmith', 'arms soldiers better, uses ore') : job === 'builder' ? t('dff.town.woBuilder', 'three of them build a day faster') : job === 'trader' ? t('dff.town.woTrader', '+{n} gold a day', { n: Math.round(a * 3) }) : NEW_WORK(job, a) ?? t('dff.town.woHealer', 'more villagers settle here');
  }
  function write(/** @type {string} */ k, /** @type {W.Soul} */ w, /** @type {any} */ more) {
    const r = open_(k);
    const was = r.wk?.[w.id];
    const g = W.purseOf(w, was ?? null, today());
    const x = {
      ...W.written(w),
      j: was?.j ?? null,
      d: today(),
      g,
      ...(was?.t ? { t: was.t, td: was.td } : {}),
      ...(was?.p ? { p: was.p } : {}),
      ...(was?.lv ? { lv: was.lv } : {}),
      ...(was?.xp ? { xp: was.xp } : {}),
      ...(was?.kl ? { kl: was.kl } : {}),
      ...(was?.ms ? { ms: was.ms } : {}),
      ...(was?.rk ? { rk: was.rk } : {}),
      ...(was?.eq ? { eq: was.eq } : {}),
      ...more,
    };
    if (!x.t) {
      delete x.t;
      delete x.td;
    }
    if (x.j !== 'soldier') {
      delete x.p;
      delete x.lv;
      delete x.xp;
      delete x.kl;
      delete x.ms;
      delete x.rk;
      delete x.eq;
    } else if (!x.p || x.p === 'all') {
      delete x.p;
    }
    if (was?.j === x.j && was) {
      x.d = was.d;
      x.g = was.g;
    }   // the days at a work go on through an errand
    r.wk = { ...(r.wk ?? {}) };
    if (x.j || x.t) r.wk[w.id] = x;
    else delete r.wk[w.id];
    if (!Object.keys(r.wk).length) delete r.wk;
    kept = null;
    tell(k);
  }
  const RANK_NAME = (/** @type {string} */ id) => /** @type {any} */ ({
    recruit: t('dff.town.ptRkRecruit', 'Recruit'),
    footman: t('dff.town.ptRkFootman', 'Footman'),
    corporal: t('dff.town.ptRkCorporal', 'Corporal'),
    sergeant: t('dff.town.ptRkSergeant', 'Sergeant'),
    lieutenant: t('dff.town.ptRkLieutenant', 'Lieutenant'),
    general: t('dff.town.ptRkGeneral', 'General'),
  })[id] ?? t('dff.town.ptRkRecruit', 'Recruit');
  const gearLabel = (/** @type {any} */ item) => {
    if (!item) return '?';
    const base = shownItemName(item) || String(item.shortName || item.name || '?');
    return P.isUniqueGear(item) ? `\u2605 ${base}` : base;
  };
  const rankOf = (/** @type {string} */ k, /** @type {string} */ id) => {
    const r = rec(k);
    const x = r?.wk?.[id];
    const hit = P.squadOfSoldier(r?.sq, id);
    return P.soldierRankOf(x, !!hit?.isGeneral);
  };
  /** Safely return every player-gifted weapon/shield/armour piece from a soldier back into player inventory. */
  function returnGear(/** @type {any} */ x) {
    const items = P.allSoldierGearItems(x?.eq);
    if (!items.length) return 0;
    let moved = 0;
    for (const it of items) {
      const clean = P.cloneGearItem(it);
      if (clean && o.gear?.give) {
        o.gear.give(clean);
        moved += 1;
      }
    }
    if (x) delete x.eq;
    return moved;
  }
  /** Rescue gifted gear from every soldier in a town record (e.g. when a town falls). */
  function rescueTownGear(/** @type {string} */ k) {
    const r = rec(k);
    if (!r?.wk) return 0;
    let moved = 0;
    for (const x of Object.values(r.wk)) {
      if (x?.eq) moved += returnGear(x);
    }
    if (moved > 0) o.say(t('dff.town.ptGearBack', '{n} pieces of gifted soldier gear were returned to your pack.', { n: moved }));
    return moved;
  }
  /** Field-promote an enlisted town soldier by one rank in the hierarchy (up to Lieutenant). */
  function promoteSoldier(/** @type {string} */ k, /** @type {string} */ soldierId) {
    const r = rec(k);
    const x = r?.wk?.[soldierId];
    if (!mine(k) || x?.j !== 'soldier') return false;
    const hit = P.squadOfSoldier(r.sq, soldierId);
    if (hit?.isGeneral) {
      o.say(t('dff.town.ptRkTop', '{name} already holds the highest rank.', { name: x.n }));
      return false;
    }
    const cur = P.soldierRankOf(x, false);
    if (cur.tier >= P.MAX_ENLISTED_TIER) {
      o.say(t('dff.town.ptRkTop', '{name} already holds the highest rank.', { name: x.n }));
      return false;
    }
    const nextRank = P.SOLDIER_RANKS[cur.tier + 1];
    const cost = P.soldierLevelOf(x) >= nextRank.minLevel ? 0 : nextRank.promoteGold;
    if (cost > 0 && !o.pay(cost)) {
      poor();
      return false;
    }
    x.rk = nextRank.tier;
    tell(k);
    o.replan?.();
    o.say(t('dff.town.ptPromoted', '{name} is promoted to {rank}.', { name: x.n, rank: RANK_NAME(nextRank.id) }));
    return true;
  }
  /** Grant EXP to one town soldier (from enemy kills or mission completion), triggering level-ups and automatic rank promotion. */
  function awardXp(/** @type {string} */ k, /** @type {string} */ soldierId, /** @type {number} */ amount, { kills = 0, missions = 0, silent = false } = {}) {
    const r = rec(k);
    const x = r?.wk?.[soldierId];
    if (!r || x?.j !== 'soldier') return null;
    const hit = P.squadOfSoldier(r.sq, soldierId);
    const res = P.grantSoldierXp(x, amount, { kills, missions, isGeneral: !!hit?.isGeneral });
    if (res.leveledUp || res.promoted) {
      o.replan?.();
      if (!silent && mine(k)) {
        const rankWord = RANK_NAME(P.soldierRankOf(x, !!hit?.isGeneral).id);
        news(
          res.promoted
            ? t('dff.town.ptRankUp', '{name} of {town} reached level {lv} and was promoted to {rank}!', { name: x.n, town: place(k)?.name ?? '?', lv: res.newLevel, rank: rankWord })
            : t('dff.town.ptLevelUp', '{name} of {town} reached level {lv} ({rank}).', { name: x.n, town: place(k)?.name ?? '?', lv: res.newLevel, rank: rankWord }),
          false,
          today(),
        );
      }
    }
    tell(k);
    return res;
  }
  /** Record enemy kills for a soldier (and assist XP for their squad's General). */
  function recordKill(/** @type {string} */ k, /** @type {string} */ soldierId, count = 1) {
    const n = Math.max(1, Math.floor(Number(count) || 1));
    const res = awardXp(k, soldierId, P.XP_ENEMY_KILL * n, { kills: n });
    if (!res) return null;
    const r = rec(k);
    const hit = P.squadOfSoldier(r?.sq, soldierId);
    if (hit && !hit.isGeneral && hit.squad.gen !== soldierId) {
      awardXp(k, hit.squad.gen, P.XP_SQUAD_KILL_ASSIST * n, { silent: false });
    }
    return res;
  }
  /** Record mission completion EXP for specific soldiers or every soldier of a town. */
  function recordMission(/** @type {string} */ k, /** @type {string[] | null} */ soldierIds = null, xpEach = P.XP_MISSION_BATTLE) {
    const r = rec(k);
    if (!r?.wk) return 0;
    const ids = soldierIds ?? Object.entries(r.wk).filter(([, x]) => x?.j === 'soldier').map(([id]) => id);
    let countAwarded = 0;
    for (const id of ids) {
      if (awardXp(k, id, xpEach, { missions: 1 })) countAwarded += 1;
    }
    return countAwarded;
  }
  /** Equip a weapon, shield, or armour piece from the player's inventory onto a town soldier (swapping any old piece back to the player). */
  function giveGear(/** @type {string} */ k, /** @type {string} */ soldierId, /** @type {any} */ itemUid) {
    const r = rec(k);
    const x = r?.wk?.[soldierId];
    if (!mine(k) || x?.j !== 'soldier') return false;
    if (!o.gear?.list || !o.gear?.take || !o.gear?.give) {
      o.say(t('dff.town.ptNoPack', 'Your pack is not available here.'));
      return false;
    }
    const listItems = o.gear.list();
    const found = listItems.find((/** @type {any} */ it) => it && (it.uid === itemUid || it === itemUid));
    if (!found) return false;
    const kind = P.isSoldierWeapon(found) ? 'w' : P.isSoldierShield(found) ? 's' : P.isSoldierArmor(found) ? 'a' : null;
    if (!kind) {
      o.say(t('dff.town.ptBadGear', 'Only weapons, shields and armour can be given to soldiers.'));
      return false;
    }
    const taken = o.gear.take(found.uid ?? found);
    if (!taken) return false;
    const clean = P.cloneGearItem(taken);
    if (!clean) {
      o.gear.give(taken);
      return false;
    }
    x.eq = { ...(x.eq ?? {}) };
    if (kind === 'w') {
      if (x.eq.w) o.gear.give(P.cloneGearItem(x.eq.w));
      x.eq.w = clean;
    } else if (kind === 's') {
      if (x.eq.s) o.gear.give(P.cloneGearItem(x.eq.s));
      x.eq.s = clean;
    } else {
      const armor = Array.isArray(x.eq.a) ? [...x.eq.a] : [];
      const sameIdx = armor.findIndex((p) => Number(p?.templateIndex) === Number(clean.templateIndex));
      if (sameIdx >= 0) {
        const prev = armor.splice(sameIdx, 1)[0];
        if (prev) o.gear.give(P.cloneGearItem(prev));
      }
      armor.push(clean);
      x.eq.a = armor;
    }
    tell(k);
    o.say(t('dff.town.ptGearGiven', 'Gave {item} to {name}.', { item: gearLabel(clean), name: x.n }));
    return true;
  }
  /** Take back a specific gear slot (`'w' | 's' | 'a'`) or all gear (`'all'`) from a soldier into the player's inventory. */
  function takeGear(/** @type {string} */ k, /** @type {string} */ soldierId, /** @type {'w'|'s'|'a'|'all'} */ slotKind = 'all', armorIndex = 0) {
    const r = rec(k);
    const x = r?.wk?.[soldierId];
    if (!mine(k) || x?.j !== 'soldier' || !x.eq || !o.gear?.give) return false;
    if (slotKind === 'all') {
      const n = returnGear(x);
      if (n <= 0) return false;
      tell(k);
      o.say(t('dff.town.ptGearTakenAll', 'Took back {n} pieces of gear from {name}.', { n, name: x.n }));
      return true;
    }
    let removed = null;
    if (slotKind === 'w' && x.eq.w) {
      removed = x.eq.w;
      delete x.eq.w;
    } else if (slotKind === 's' && x.eq.s) {
      removed = x.eq.s;
      delete x.eq.s;
    } else if (slotKind === 'a' && Array.isArray(x.eq.a) && x.eq.a[armorIndex]) {
      removed = x.eq.a.splice(armorIndex, 1)[0];
      if (!x.eq.a.length) delete x.eq.a;
    }
    if (!removed) return false;
    if (!x.eq.w && !x.eq.s && !x.eq.a?.length) delete x.eq;
    o.gear.give(P.cloneGearItem(removed));
    tell(k);
    o.say(t('dff.town.ptGearTaken', 'Took back {item} from {name}.', { item: gearLabel(removed), name: x.n }));
    return true;
  }
  /** Open a picker of eligible weapons, shields, or armour from the player's inventory (unique/magic first). */
  function pickGearFor(/** @type {string} */ k, /** @type {string} */ soldierId, /** @type {'w'|'s'|'a'} */ kind) {
    const x = of(k, soldierId);
    if (!x || !o.gear?.list) return;
    const pred = kind === 'w' ? P.isSoldierWeapon : kind === 's' ? P.isSoldierShield : P.isSoldierArmor;
    const items = o.gear.list().filter(pred).sort((a, b) => Number(P.isUniqueGear(b)) - Number(P.isUniqueGear(a)) || (Number(b.value) || 0) - (Number(a.value) || 0));
    if (!items.length) {
      o.say(kind === 'w' ? t('dff.town.ptNoWeap', 'You have no spare weapons in your pack.')
        : kind === 's' ? t('dff.town.ptNoShield', 'You have no spare shields in your pack.')
        : t('dff.town.ptNoArmor', 'You have no spare armour in your pack.'));
      return;
    }
    const prompt = kind === 'w' ? t('dff.town.ptPickWeap', 'Give which weapon to {name}?', { name: x.n })
      : kind === 's' ? t('dff.town.ptPickShield', 'Give which shield to {name}?', { name: x.n })
      : t('dff.town.ptPickArmor', 'Give which armour piece to {name}?', { name: x.n });
    c.list([prompt], items.slice(0, 12).map((/** @type {any} */ it) => [gearLabel(it), () => giveGear(k, soldierId, it.uid ?? it)]));
  }
  const PLACE_NAME = (/** @type {string} */ k, /** @type {string} */ placeId) => {
    const pid = P.postIdOf(placeId);
    if (pid != null) {
      const post = (rec(k)?.pp ?? []).find((/** @type {P.PatrolPost} */ x) => x.i === pid);
      return post?.name || t('dff.town.ptPostN', 'Patrol post #{n}', { n: pid });
    }
    return /** @type {any} */ ({
      all: t('dff.town.ptAll', 'Whole town'),
      gates: t('dff.town.ptGates', 'Town gates'),
      square: t('dff.town.ptSquare', 'Town square'),
      market: t('dff.town.ptMarket', 'Market & shops'),
      taverns: t('dff.town.ptTaverns', 'Taverns & temples'),
      streets: t('dff.town.ptStreets', 'Streets & corners'),
      docks: t('dff.town.ptDocks', 'Harbour & docks'),
    })[placeId] ?? t('dff.town.ptAll', 'Whole town');
  };
  const allPatrolPlaces = (/** @type {string} */ k) => [...P.PATROL_PLACES, ...(rec(k)?.pp ?? []).map((/** @type {P.PatrolPost} */ x) => `post:${x.i}`)];
  const soldiersOf = (/** @type {string} */ k) => working(k).filter((y) => y.x.j === 'soldier');
  const soldierName = (/** @type {string} */ k, /** @type {string} */ id) => of(k, id)?.n ?? known(k, id)?.name ?? '?';
  const squadsOf = (/** @type {string} */ k) => /** @type {P.SoldierSquad[]} */ (rec(k)?.sq ?? []);
  const postsOf = (/** @type {string} */ k) => /** @type {P.PatrolPost[]} */ (rec(k)?.pp ?? []);

  /** Place a custom patrol post where the player stands in the town (or at explicit `{ x, z }`). */
  function placePost(/** @type {string} */ k, /** @type {{ x: number, z: number, name?: string } | null} */ atPos = null) {
    const p = place(k);
    if (!p || !mine(k)) return null;
    const r = open_(k), have = postsOf(k);
    if (have.length >= P.PATROL_POSTS_MOST) { o.say(t('dff.town.ptPostFull', '{town} already has {n} patrol posts. Remove one first.', { town: p.name, n: P.PATROL_POSTS_MOST })); return null; }
    if (!atPos && (!o.outdoors() || c.here() !== k)) { o.say(t('dff.town.ptStandIn', 'Stand in the streets of {town} to mark a patrol post.', { town: p.name })); return null; }
    const loc = atPos ?? o.patrolHere?.() ?? null;
    if (!loc || !Number.isFinite(loc.x) || !Number.isFinite(loc.z)) { o.say(t('dff.town.ptNoStreet', 'Step onto a clear street inside {town} to mark a patrol post.', { town: p.name })); return null; }
    const nextId = 1 + Math.max(0, ...have.map((x) => x.i));
    const post = { i: nextId, x: Math.round(loc.x * 100) / 100, z: Math.round(loc.z * 100) / 100, ...(loc.name ? { name: String(loc.name).trim().slice(0, 32) } : {}) };
    r.pp = [...have, post];
    tell(k); o.replan?.();
    o.say(t('dff.town.ptPostSet', '{what} placed in {town}. Assign a soldier or squad to patrol it.', { what: PLACE_NAME(k, `post:${nextId}`), town: p.name }));
    return post;
  }
  /** Remove a custom patrol post; any soldier or squad assigned to it returns to patrolling the whole town. */
  function removePost(/** @type {string} */ k, /** @type {number} */ postId) {
    const r = rec(k);
    if (!r || !mine(k) || !Array.isArray(r.pp)) return false;
    const before = r.pp.length, key = `post:${postId}`;
    r.pp = r.pp.filter((/** @type {P.PatrolPost} */ x) => x.i !== postId);
    if (r.pp.length === before) return false;
    if (!r.pp.length) delete r.pp;
    if (Array.isArray(r.sq)) r.sq = r.sq.map((/** @type {P.SoldierSquad} */ s) => (s.place === key ? { ...s, place: 'all' } : s));
    if (r.wk) for (const x of Object.values(r.wk)) if (x.p === key) delete x.p;
    tell(k); o.replan?.();
    o.say(t('dff.town.ptPostDel', 'Patrol post #{n} removed.', { n: postId }));
    return true;
  }
  /** Set a patrol place for an individual soldier (or their squad if they are a General). */
  function setSoldierPatrol(/** @type {string} */ k, /** @type {string} */ soldierId, /** @type {string} */ placeId) {
    const r = rec(k), x = r?.wk?.[soldierId];
    if (!mine(k) || x?.j !== 'soldier') return false;
    const hit = P.squadOfSoldier(r.sq, soldierId);
    if (hit) {
      if (hit.isGeneral) return setSquadPatrol(k, hit.squad.id, placeId);
      o.say(t('dff.town.ptFollowsGen', '{name} follows General {gen}\'s patrol route.', { name: x.n, gen: soldierName(k, hit.squad.gen) }));
      return false;
    }
    const norm = P.normalizePatrolPlace(placeId, r.pp ?? null);
    if (norm === 'all') delete x.p; else x.p = norm;
    tell(k); o.replan?.();
    o.say(t('dff.town.ptSolSet', '{name} now patrols: {place}.', { name: x.n, place: PLACE_NAME(k, norm) }));
    return true;
  }
  /** Appoint a town soldier as a General leading their own squad (max SQUAD_MAX = 10 assigned soldiers). */
  function appointGeneral(/** @type {string} */ k, /** @type {string} */ soldierId, /** @type {string} */ placeId = '') {
    const p = place(k), r = open_(k), x = r.wk?.[soldierId];
    if (!p || !mine(k) || x?.j !== 'soldier') return null;
    const existing = P.squadOfSoldier(r.sq, soldierId);
    if (existing?.isGeneral) return existing.squad;
    const have = squadsOf(k);
    if (have.length >= P.SQUADS_MOST) { o.say(t('dff.town.ptGenFull', '{town} already has {n} generals. Relieve one first.', { town: p.name, n: P.SQUADS_MOST })); return null; }
    const nextSq = have.map((s) => (s.m.includes(soldierId) ? { ...s, m: s.m.filter((m) => m !== soldierId) } : s));
    const norm = P.normalizePatrolPlace(placeId || x.p || 'all', r.pp ?? null);
    delete x.p;
    const id = 1 + Math.max(0, ...nextSq.map((s) => s.id));
    const sq = { id, gen: soldierId, m: /** @type {string[]} */ ([]), place: norm };
    r.sq = [...nextSq, sq];
    tell(k); o.replan?.();
    o.say(t('dff.town.ptGenNew', '{name} is now a general of {town} (squad 0/{max}).', { name: x.n, town: p.name, max: P.SQUAD_MAX }));
    return sq;
  }
  /** Relieve a General and stand down their squad (all soldiers remain in the town garrison). */
  function relieveGeneral(/** @type {string} */ k, /** @type {number} */ squadId) {
    const r = rec(k);
    if (!r || !mine(k) || !Array.isArray(r.sq)) return false;
    const sq = r.sq.find((/** @type {P.SoldierSquad} */ s) => s.id === squadId);
    if (!sq) return false;
    const name = soldierName(k, sq.gen);
    r.sq = r.sq.filter((/** @type {P.SoldierSquad} */ s) => s.id !== squadId);
    if (!r.sq.length) delete r.sq;
    tell(k); o.replan?.();
    o.say(t('dff.town.ptGenOff', '{name} is relieved as general. Their squad stands down.', { name }));
    return true;
  }
  /** Assign a town soldier to a General's squad (strict max of 10 soldiers per squad). */
  function assignToSquad(/** @type {string} */ k, /** @type {number} */ squadId, /** @type {string} */ soldierId) {
    const r = rec(k), x = r?.wk?.[soldierId];
    if (!r || !mine(k) || x?.j !== 'soldier' || !Array.isArray(r.sq)) return false;
    const sq = r.sq.find((/** @type {P.SoldierSquad} */ s) => s.id === squadId);
    if (!sq) return false;
    const hit = P.squadOfSoldier(r.sq, soldierId);
    if (hit?.isGeneral) { o.say(t('dff.town.ptIsGen', '{name} is already a general and cannot join another squad.', { name: x.n })); return false; }
    if (hit?.squad.id === squadId) return true;
    if (sq.m.length >= P.SQUAD_MAX) { o.say(t('dff.town.ptSqFull', 'General {name}\'s squad is full ({max}/{max} soldiers).', { name: soldierName(k, sq.gen), max: P.SQUAD_MAX })); return false; }
    r.sq = r.sq.map((/** @type {P.SoldierSquad} */ s) => {
      if (s.id === squadId) return { ...s, m: [...s.m, soldierId] };
      return s.m.includes(soldierId) ? { ...s, m: s.m.filter((m) => m !== soldierId) } : s;
    });
    delete x.p;
    tell(k); o.replan?.();
    const after = r.sq.find((/** @type {P.SoldierSquad} */ s) => s.id === squadId);
    o.say(t('dff.town.ptSqAdd', '{soldier} joins General {gen}\'s squad ({n}/{max}).', { soldier: x.n, gen: soldierName(k, sq.gen), n: after?.m.length ?? 0, max: P.SQUAD_MAX }));
    return true;
  }
  /** Remove a soldier from a General's squad. */
  function removeFromSquad(/** @type {string} */ k, /** @type {number} */ squadId, /** @type {string} */ soldierId) {
    const r = rec(k);
    if (!r || !mine(k) || !Array.isArray(r.sq)) return false;
    const sq = r.sq.find((/** @type {P.SoldierSquad} */ s) => s.id === squadId);
    if (!sq || !sq.m.includes(soldierId)) return false;
    r.sq = r.sq.map((/** @type {P.SoldierSquad} */ s) => (s.id === squadId ? { ...s, m: s.m.filter((m) => m !== soldierId) } : s));
    tell(k); o.replan?.();
    o.say(t('dff.town.ptSqRem', '{soldier} leaves General {gen}\'s squad.', { soldier: soldierName(k, soldierId), gen: soldierName(k, sq.gen) }));
    return true;
  }
  /** Set where a General and their entire squad patrol. */
  function setSquadPatrol(/** @type {string} */ k, /** @type {number} */ squadId, /** @type {string} */ placeId) {
    const r = rec(k);
    if (!r || !mine(k) || !Array.isArray(r.sq)) return false;
    const sq = r.sq.find((/** @type {P.SoldierSquad} */ s) => s.id === squadId);
    if (!sq) return false;
    const norm = P.normalizePatrolPlace(placeId, r.pp ?? null);
    r.sq = r.sq.map((/** @type {P.SoldierSquad} */ s) => (s.id === squadId ? { ...s, place: norm } : s));
    tell(k); o.replan?.();
    o.say(t('dff.town.ptSqPlace', 'General {gen}\'s squad now patrols: {place}.', { gen: soldierName(k, sq.gen), place: PLACE_NAME(k, norm) }));
    return true;
  }
  const pickPatrolPlace = (/** @type {string} */ k, /** @type {string} */ title, /** @type {(placeId: string) => void} */ onPick) => {
    c.list([title], allPatrolPlaces(k).map((pl) => [PLACE_NAME(k, pl), () => onPick(pl)]));
  };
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
    } else if (was === 'soldier' && men(k) > 0) {
      const folk = L.folkNow(p, r);
      r.s = men(k) - 1;
      r.v = folk + 1;
      if (r.v >= L.folkOf(p)) delete r.v;
    }
    if (was === 'soldier' && job !== 'soldier' && r.wk?.[w.id]?.eq) {
      const back = returnGear(r.wk[w.id]);
      if (back > 0) o.say(t('dff.town.ptGearBack', '{n} pieces of gifted soldier gear were returned to your pack.', { n: back }));
    }
    write(k, w, { j: job });
    if (was === 'soldier' && job !== 'soldier') P.reconcileSquads(r, { promote: false });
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
      const w = coined(k, W.readSoul(id, x)), a = x.j ? W.ableAt(w, x.j, d - x.d) : 0;
      if (x.t && d >= x.td) {   // home from an errand
        const g = /** @type {any} */ (W.errandGives(x.t, W.ableAt(w, /** @type {any} */ (W.ERRANDS)[x.t].as)));
        for (const m of V.GOODS) if (g[m]) put(m, g[m]);
        if (g.gold) r.g = (r.g ?? 0) + g.gold;
        if (g.days && r.bq) r.bq = { ...r.bq, day: r.bq.day - 1 };
        if (g.drill) r.q = Math.max(B.skillOf(r), Math.min(B.skillMost(r), B.skillOf(r) + g.drill));
        if (g.rep && mine(k)) addRep(k, g.rep);
        if (g.folk) settle(g.folk);
        tellOf(t('dff.town.erDone', '{name} of {town} is back: {what}.', { name: x.n, town: p.name, what: word(g) }));
        const y = { ...x };
        delete y.t;
        delete y.td;
        if (y.j === 'soldier') {
          const hit = P.squadOfSoldier(r.sq, id);
          const xpRes = P.grantSoldierXp(y, P.XP_MISSION_ERRAND, { missions: 1, isGeneral: !!hit?.isGeneral });
          if (xpRes.promoted) tellOf(t('dff.town.ptRankUp', '{name} of {town} reached level {lv} and was promoted to {rank}!', { name: y.n, town: p.name, lv: xpRes.newLevel, rank: RANK_NAME(P.soldierRankOf(y, !!hit?.isGeneral).id) }));
          else if (xpRes.leveledUp) tellOf(t('dff.town.ptLevelUp', '{name} of {town} reached level {lv} ({rank}).', { name: y.n, town: p.name, lv: xpRes.newLevel, rank: RANK_NAME(P.soldierRankOf(y, !!hit?.isGeneral).id) }));
        }
        if (y.j) wk[id] = y;
        else { delete wk[id]; continue; }
      } else if (x.t) continue;   // away: their own work waits
      if (!x.j) { if (!x.t) delete wk[id]; continue; }
      if (x.j === 'soldier') {
        if (soldiers > 0) {
          soldiers--;
          const hit = P.squadOfSoldier(r.sq, id);
          if (hit || x.p) {
            P.grantSoldierXp(wk[id], P.XP_DAILY_PATROL, { isGeneral: !!hit?.isGeneral });
          }
        } else {
          returnGear(wk[id]);
          delete wk[id];
          tellOf(t('dff.town.wkFell', '{name}, soldier of {town}, has not come back from the fighting.', { name: x.n, town: p.name }));
        }
        continue;
      }
      const good = /** @type {any} */ (W.WORK)[x.j].good;
      if (good) put(good, W.bringsOf(x.j, a, goodLevel(r, good), seed) * more);
      else if (x.j === 'trader') r.g = (r.g ?? 0) + Math.round(a * 3);
      else if (x.j === 'smith') { if (st && st.ore >= 0.2 && men(k) > 0 && B.skillOf(r) < B.skillMost(r)) { st.ore -= 0.2; r.q = Math.min(B.skillMost(r), B.skillOf(r) + 0.25 * a); } }
      else if (x.j === 'healer') { if (mix(mix(x.s, d), 0x5e) % 100 < a * 40) settle(1); }
      if (x.j === 'messenger' && mine(k)) addRep(k, a * 0.15);
      else if (x.j === 'trainer') { const most = Math.max(0.1, V.horseMost(B.levelOf(r, 'stable'))), hr = Number(r.hr) || 0; if (men(k) > 0 && hr < most && (!st || st.fruit >= 0.5)) { if (st) st.fruit -= 0.5; r.hr = Math.min(most, Math.round((hr + a * 0.012) * 1000) / 1000); } }
      else if (x.j === 'thief') { if (mix(mix(x.s, d), 0x7f) % 100 < 8) { r.g = Math.max(0, (r.g ?? 0) - 15); if (mine(k)) addRep(k, -1); tellOf(t('dff.town.wkThiefCaught', '{name}, your thief of {town}, was caught in another town. 15 gold bought them back, and people talk.', { name: x.n, town: p.name })); } else r.g = (r.g ?? 0) + Math.round(a * 4); }
      if (W.leaves(w, x, d)) { delete wk[id]; tellOf(t('dff.town.wkQuit', '{name} of {town} was unhappy as a {job} and has gone back to their own work.', { name: x.n, town: p.name, job: JOB(x.j).toLowerCase() })); }
    }
    if (Object.keys(wk).length) r.wk = wk; else delete r.wk;
    const recRes = P.reconcileSquads(r, {
      promote: true,
      pickNext: (members) => [...members].sort((a, b) => {
        const wa = r.wk?.[a], wb = r.wk?.[b];
        return (wb ? W.ableAt(W.readSoul(b, wb), 'soldier', d - wb.d) : 0) - (wa ? W.ableAt(W.readSoul(a, wa), 'soldier', d - wa.d) : 0);
      })[0] ?? null,
    });
    for (const pr of recRes.promoted) tellOf(t('dff.town.ptGenProm', '{name} takes command of the squad in {town}.', { name: r.wk?.[pr.newGen]?.n ?? '?', town: p.name }));
    kept = null;
  }

  let show = 'all';
  const only = (/** @type {string} */ id) => { show = id; c.go('folk'); };   // the first of them is looked at
  const jobWord = (/** @type {W.Soul} */ w, /** @type {any} */ was, /** @type {string} */ k = c.here() ?? '', x = was?.j ? was : recOf(k, w)) => (x?.j ? JOB(x.j) : W.workless(w, x) && w.job !== 'beggar' ? t('dff.town.wjNone', 'Out of work') : JOB(w.job ?? ''));
  /** The Villagers tab. @returns {{ picked: string|null, blocks: any[] }} */
  function view(/** @type {string} */ k, /** @type {string|null} */ picked) {
    const all = soulsOf(k), d = today(), wk = rec(k)?.wk ?? {}, live = living(k), blocks = /** @type {any[]} */ ([]);
    const none = all.filter((/** @type {W.Soul} */ w) => W.workless(w, recOf(k, w))), yours = all.filter((/** @type {W.Soul} */ w) => wk[w.id]);
    const best_ = W.WORKER_JOBS.includes(show), best = (/** @type {string} */ job) => [...all].filter((w) => wk[w.id]?.j !== job).sort((a, b) => W.ableAt(b, job) - W.ableAt(a, job));
    const list = show === 'yours' ? yours : show === 'none' ? none : W.WORKER_JOBS.includes(show) ? [...all.filter((/** @type {W.Soul} */ w) => wk[w.id]?.j === show), ...best(show)] : [...yours, ...all.filter((/** @type {W.Soul} */ w) => !wk[w.id])];
    const sel = list.find((/** @type {W.Soul} */ w) => w.id === picked) ?? known(k, picked ?? '') ?? list[0] ?? null;
    blocks.push({ type: 'acts', wide: true, h: t('dff.town.wkCount', 'Working for you: {n}. Out of work: {m}.', { n: yours.length, m: none.length }), items: [['all', t('dff.town.wfAll', 'Everybody')], ['yours', t('dff.town.wfYours', 'Working for you')], ['none', t('dff.town.wfNone', 'Out of work')]]
      .map(([id, label]) => ({ label, kind: show === id ? 'main' : '', act: () => only(id) })).concat({ label: best_ ? t('dff.town.wfBest', 'Best {job}', { job: JOB(show).toLowerCase() }) : t('dff.town.wfFind', 'Find the best for a work'), kind: best_ ? 'main' : '',
        act: () => c.list([t('dff.town.wfWhich', 'The best for which work?')], W.WORKER_JOBS.map((j) => [JOB(j), () => only(j)])) }) });
    blocks.push({ type: 'rows', h: list.length > SHOWN ? t('dff.town.wkFirst', 'The first {n} of {m}', { n: SHOWN, m: list.length }) : t('dff.town.hVillagers', 'The people'), items: list.length ? list.slice(0, SHOWN).map((/** @type {W.Soul} */ w) => ({ key: w.id, on: w === sel, stance: wk[w.id] ? 'mine' : W.workless(w, recOf(k, w)) ? 'hostile' : undefined, name: w.name,
      meta: W.WORKER_JOBS.includes(show) && wk[w.id]?.j !== show ? `${jobWord(w, wk[w.id], k)} ${stars(W.skillAt(w, show))}` : jobWord(w, wk[w.id], k) })) : [{ name: t('dff.town.nobody', 'nobody') }] });
    if (sel) blocks.push({ type: 'stick', items: page(k, sel, live, d) });
    return { picked: sel?.id ?? null, blocks };
  }
  /** One of them. */
  function page(/** @type {string} */ k, /** @type {W.Soul} */ who, /** @type {any} */ live, /** @type {number} */ d) {
    const w = coined(k, who), own = getPurse(k, w.id), known_ = recOf(k, w);
    const x = of(k, w.id), n = W.natureOf(w), money = W.payOf(w, known_, d), mood = W.moodOf(w, known_, d), odd = (x?.j ? x.j === 'builder' : ['labourer', 'courier'].includes(w.job ?? '')), hours = live?.day(w.id) ?? W.hoursOf(w, x), min = now();
    const at = live ? live.now(w.id) : [...hours].reverse().find((/** @type {any} */ [h]) => h * 60 <= min)?.[1], days = x?.j ? d - x.d : 0;
    const auto = isNpcAutonomyOn() ? getResidentAutonomyPlan(k, w, d, { workerRec: x, taxRate: V.taxRate(laws(k)) }) : null;
    const GOAL_WORD = (/** @type {string} */ g) => /** @type {any} */ ({
      work: t('dff.autonomy.gWork', 'Working their trade'),
      forage_food: t('dff.autonomy.gFood', 'Searching for food'),
      jailed: t('dff.autonomy.gJailed', 'Waiting to be let out'),
      shop_upgrade: t('dff.autonomy.gShop', 'Upgrading personal gear'),
      seek_work: t('dff.autonomy.gSeek', 'Seeking employment'),
      shelter: t('dff.autonomy.gShelter', 'Sheltering from danger'),
      socialize: t('dff.autonomy.gSocial', 'Visiting neighbours'),
      migrate: t('dff.autonomy.gMigrate', 'Considering moving away'),
      drink: t('dff.autonomy.gDrink', 'Drinking to ease stress'),
      pray: t('dff.autonomy.gPray', 'Praying for solace'),
      quarrel: t('dff.autonomy.gQuarrel', 'Picking a quarrel in the square'),
      crime: t('dff.autonomy.gCrime', 'Prowling for easy coin'),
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
    const mindSheet = buildNpcInspectSheet(w, { day: d, goal: auto?.goal });
    if (mindSheet?.whyActing) familyLines.push(mindSheet.whyActing);
    if (mindSheet?.memories?.length) familyLines.push(`Memory: ${mindSheet.memories[0].label}.`);
    if (mindSheet?.relations?.length) familyLines.push(`Ties: ${mindSheet.relations.slice(0, 2).map((r) => `${r.otherName} (${r.kind})`).join(', ')}.`);
    const CROP_WORD = (/** @type {string} */ cp) => /** @type {any} */ ({
      cabbage: t('dff.farm.cCabbage', 'Cabbage'),
      carrots: t('dff.farm.cCarrots', 'Carrots'),
      potatoes: t('dff.farm.cPotatoes', 'Potatoes'),
      corn: t('dff.farm.cCorn', 'Corn'),
    })[cp] ?? cp;
    const FARM_STAGE_WORD = (/** @type {string} */ st) => /** @type {any} */ ({
      buy_seed: t('dff.farm.stBuySeed', 'Buying seeds at market'),
      collect_water: t('dff.farm.stWater', 'Collecting water'),
      plant: t('dff.farm.stPlant', 'Planting seeds in the fields'),
      water_crop: t('dff.farm.stGrow', 'Watering & tending crops'),
      harvest: t('dff.farm.stHarvest', 'Harvesting ripe crops'),
      sell_crop: t('dff.farm.stSell', 'Selling crops at market'),
    })[st] ?? st;
    if (auto?.farm) {
      const fm = auto.farm;
      familyLines.push(t('dff.farm.wpStage', 'Farming ({crop}): {stage}.', { crop: CROP_WORD(fm.crop), stage: FARM_STAGE_WORD(fm.stage) }));
      familyLines.push(t('dff.farm.wpStock', 'Seeds: {sd} · Water: {wt} · Plots: {pl} · Sold: {so} ({g}g).', { sd: fm.seeds, wt: fm.water, pl: fm.planted, so: fm.soldTotal, g: fm.earnedGold }));
    }
    const solHit = x?.j === 'soldier' ? P.squadOfSoldier(rec(k)?.sq, w.id) : null;
    const solPatrol = x?.j === 'soldier' ? PLACE_NAME(k, P.soldierPatrolPlace(rec(k), w.id)) : '';
    const solRank = x?.j === 'soldier' ? P.soldierRankOf(x, !!solHit?.isGeneral) : null;
    const solLv = x?.j === 'soldier' ? P.soldierLevelOf(x) : 1;
    const solXp = x?.j === 'soldier' ? P.soldierXpOf(x) : 0;
    const solNeed = x?.j === 'soldier' ? P.xpForNextLevel(solLv) : 0;
    const solGear = x?.j === 'soldier' ? P.allSoldierGearItems(x.eq) : [];
    const solLines = x?.j === 'soldier' && solRank ? [
      solHit?.isGeneral
        ? t('dff.town.ptRankLvGen', 'Rank: {rank} · Lv. {lv} (squad {n}/{max}).', { rank: RANK_NAME(solRank.id), lv: solLv, n: solHit.squad.m.length, max: P.SQUAD_MAX })
        : solHit
          ? t('dff.town.ptRankLvMem', 'Rank: {rank} · Lv. {lv} · under General {gen} ({n}/{max}).', { rank: RANK_NAME(solRank.id), lv: solLv, gen: soldierName(k, solHit.squad.gen), n: solHit.squad.m.length, max: P.SQUAD_MAX })
          : t('dff.town.ptRankLvFree', 'Rank: {rank} · Lv. {lv} · unassigned.', { rank: RANK_NAME(solRank.id), lv: solLv }),
      t('dff.town.ptRecord', 'Record: {k} kills · {m} missions.', { k: x.kl ?? 0, m: x.ms ?? 0 }),
      t('dff.town.ptPatrolAt', 'Patrol place: {place}.', { place: solPatrol }),
      t('dff.town.ptGearList', 'Equipped gear: {list}.', { list: solGear.length ? solGear.map(gearLabel).join(', ') : t('dff.town.noneWord', 'None') }),
    ] : [];
    const solActs = x?.j === 'soldier' && mine(k) && solRank ? (() => {
      const items = /** @type {any[]} */ ([]);
      if (solHit?.isGeneral) {
        items.push({ label: t('dff.town.ptSetPlace', 'Set patrol place ({place})', { place: solPatrol }), kind: 'main', act: () => pickPatrolPlace(k, t('dff.town.ptPickSq', 'Where should General {gen}\'s squad patrol?', { gen: w.name }), (pl) => setSquadPatrol(k, solHit.squad.id, pl)) });
        items.push({ label: t('dff.town.ptRelieve', 'Relieve as general'), kind: 'danger', act: () => relieveGeneral(k, solHit.squad.id) });
      } else if (solHit) {
        items.push({ label: t('dff.town.ptLeaveSq', 'Remove from General {gen}\'s squad', { gen: soldierName(k, solHit.squad.gen) }), act: () => removeFromSquad(k, solHit.squad.id, w.id) });
        items.push({ label: t('dff.town.ptMakeGen', 'Appoint as general'), act: () => appointGeneral(k, w.id) });
      } else {
        items.push({ label: t('dff.town.ptSetPlace', 'Set patrol place ({place})', { place: solPatrol }), act: () => pickPatrolPlace(k, t('dff.town.ptPickSol', 'Where should {name} patrol?', { name: w.name }), (pl) => setSoldierPatrol(k, w.id, pl)) });
        items.push({ label: t('dff.town.ptMakeGen', 'Appoint as general'), kind: 'main', act: () => appointGeneral(k, w.id) });
        const openSq = squadsOf(k).filter((s) => s.m.length < P.SQUAD_MAX);
        if (openSq.length) items.push({ label: t('dff.town.ptJoinSq', 'Assign to a general\'s squad'), act: () => c.list([t('dff.town.ptPickGen', 'Assign {name} to which general\'s squad?', { name: w.name })], openSq.map((s) => [`${soldierName(k, s.gen)} (${s.m.length}/${P.SQUAD_MAX}) — ${PLACE_NAME(k, s.place)}`, () => assignToSquad(k, s.id, w.id)])) });
      }
      if (!solHit?.isGeneral && solRank.tier < P.MAX_ENLISTED_TIER) {
        const nextRk = P.SOLDIER_RANKS[solRank.tier + 1];
        const fee = solLv >= nextRk.minLevel ? 0 : nextRk.promoteGold;
        items.push({ label: fee > 0 ? t('dff.town.ptPromoteFee', 'Promote to {rank} ({g} gold)', { rank: RANK_NAME(nextRk.id), g: fee }) : t('dff.town.ptPromoteFree', 'Promote to {rank}', { rank: RANK_NAME(nextRk.id) }), act: () => promoteSoldier(k, w.id) });
      }
      const gearBtns = /** @type {any[]} */ ([
        { label: t('dff.town.ptGiveWeap', 'Give weapon'), act: () => pickGearFor(k, w.id, 'w') },
        { label: t('dff.town.ptGiveShield', 'Give shield'), act: () => pickGearFor(k, w.id, 's') },
        { label: t('dff.town.ptGiveArmor', 'Give armour'), act: () => pickGearFor(k, w.id, 'a') },
        ...(solGear.length ? [{ label: t('dff.town.ptTakeGear', 'Take back all gear ({n})', { n: solGear.length }), kind: 'danger', act: () => takeGear(k, w.id, 'all') }] : []),
      ]);
      return [
        { type: 'acts', h: t('dff.town.ptHeading', 'Patrol & command'), items },
        ...(o.gear ? [{ type: 'acts', h: t('dff.town.ptGearHead', 'Weapon & armour'), items: gearBtns }] : []),
      ];
    })() : [];
    return [
      { type: 'text', h: w.name, lines: [x?.j ? `${JOB(x.j)} ${stars(W.skillAt(w, x.j, days))} (${doesFor(k, w, x.j, days)})` : (auto?.said ? `${JOB(auto.said)} (${t('dff.autonomy.selfTag', 'self-employed')})` : jobWord(w, x, k)), x?.t ? t('dff.town.wpErrand', 'On an errand: {what}, back {when}.', { what: ERRAND(x.t).toLowerCase(), when: c.days_(x.td - d) }) : t('dff.town.wpNow', 'Now: {what}.', { what: at_(at, W.workless(w, x), odd) }),
        ...solLines,
        t('dff.town.wpGift', 'Strength: {a}. Weakness: {b}.', { a: GIFT(n.strength), b: GIFT(n.weakness, true) }), t('dff.town.wpTraits', 'Traits: {x}.', { x: n.traits.map(TRAIT).join(', ') }), t('dff.town.wpBorn', 'Born for: {job}.', { job: JOB(n.gift).toLowerCase() }),
        t('dff.town.wpGold', 'Purse: {g} gold. Earns {a} a day and keeps {b}.', { g: W.purseOf(w, known_, d), a: money.pay.toFixed(1), b: (money.keeps - (own ? taxOn(money.pay, V.taxRate(laws(k)), !!x?.j) : 0)).toFixed(1) }),
        ...(own ? [t('dff.coin.wpTax', 'Pays {n} gold tax a day.', { n: taxOn(money.pay, V.taxRate(laws(k)), !!x?.j).toFixed(1) }), own.hunger > 0 ? t('dff.coin.wpHungry', 'Days gone hungry: {n}.', { n: own.hunger }) : t('dff.coin.wpLarder', 'Meals at home: {n}.', { n: Math.floor(own.food) }),
          ...(auto?.goal === 'jailed' ? [t('dff.coin.wpJail', 'Locked up by the watch for stealing.')] : auto?.thief ? [t('dff.coin.wpThief', 'Caught stealing before.')] : [])] : []), ...familyLines] },
      { type: 'stats', items: [
        { label: t('dff.town.wpMood', 'Mood'), value: mood, max: 100, ink: mood < W.LEAVES_AT ? '#e24040' : '#46b85c' },
        ...(x?.j === 'soldier' ? [{
          label: t('dff.town.ptXpLabel', 'Level {lv} EXP', { lv: solLv }),
          value: solNeed > 0 ? solXp : 1,
          max: solNeed > 0 ? solNeed : 1,
          text: solNeed > 0 ? `${solXp} / ${solNeed}` : t('dff.town.ptLvMax', 'MAX'),
          ink: '#e0b03a',
        }] : []),
        ...(auto?.farm && auto.farm.planted > 0 ? [{
          label: t('dff.farm.stCropProg', 'Crop growth ({crop})', { crop: CROP_WORD(auto.farm.crop) }),
          value: Math.round(auto.farm.progress * 10),
          max: Math.max(1, auto.farm.daysNeeded * 10),
          text: `${auto.farm.progress.toFixed(1)} / ${auto.farm.daysNeeded}d`,
          ink: '#46b85c',
        }] : []),
        ...(auto ? [
          { label: t('dff.autonomy.stFood', 'Sustenance'), value: auto.needs.sustenance, max: 100, ink: auto.needs.sustenance < 40 ? '#e24040' : '#c9a24a' },
          { label: t('dff.autonomy.stSafe', 'Safety'), value: auto.needs.safety, max: 100, ink: auto.needs.safety < 40 ? '#e24040' : '#5c86b0' },
        ] : []),
      ] },
      ...solActs,
      { type: 'acts', h: t('dff.town.wpWork', 'Give them work'), items: [...W.WORKER_JOBS.map((j) => ({ label: `${JOB(j)} ${stars(W.skillAt(w, j, x?.j === j ? days : 0))} ${doesFor(k, w, j)}${j === 'soldier' && x?.j !== 'soldier' ? ` (${B.DRAFT_GOLD} ${t('dff.town.goldWord', 'gold')})` : ''}`, kind: x?.j === j ? 'main' : '', act: () => assign(k, w, j) })),
        ...(x?.j ? [{ label: t('dff.town.wpFree', 'Back to their own work'), kind: 'danger', act: () => assign(k, w, null) }] : [])] },
      ...(x?.t ? [] : [{ type: 'acts', h: t('dff.town.wpSend', 'Send them on an errand'), items: W.ERRAND_IDS.map((id) => ({ label: `${ERRAND(id)} (${word(W.errandGives(id, W.ableAt(w, W.ERRANDS[id].as)))})`, act: () => send(k, w, id) })) }]),
      { type: 'rows', h: t('dff.town.wpDay', 'Their day'), items: hours.map((/** @type {any} */ [h, what]) => ({ name: at_(what, W.workless(w, x), odd), meta: clock(h) })) }];
  }
  /** The ledger's rows, its page without the giving, and the trades by number (townHall.js). */
  const rows = (/** @type {string} */ k, /** @type {W.Soul[]} */ all) => { const live = living(k); return all.map((w) => ({ key: w.id, name: w.name, stance: W.workless(w, recOf(k, w)) ? 'hostile' : undefined, meta: live ? `${jobWord(w, of(k, w.id), k)}, ${at_(live.now(w.id), W.workless(w, recOf(k, w)))}` : jobWord(w, of(k, w.id), k) })); };
  const facts = (/** @type {string} */ k, /** @type {W.Soul} */ w) => page(k, w, living(k), today()).filter((x) => x.type !== 'acts');
  function trades(/** @type {string} */ k) {
    const n = /** @type {Map<string, number>} */ (new Map()), none = t('dff.town.wjNone', 'Out of work');
    for (const w of soulsOf(k)) { const x = recOf(k, w), name = W.workless(w, x) ? none : jobWord(w, x, k); n.set(name, (n.get(name) ?? 0) + 1); }
    return [...n].map(([name, m]) => ({ name, n: m, none: name === none })).sort((a, b) => b.n - a.n);
  }
  const brings = (/** @type {string} */ k, /** @type {string} */ g) => working(k).reduce((n, y) => n + (y.x.j && !y.x.t && /** @type {any} */ (W.WORK)[y.x.j].good === g ? W.bringsOf(y.x.j, able(y, today()), goodLevel(rec(k), g), L.seedOf(place(k))) : 0), 0);
  /** The Patrols & Squads tab: patrol places/posts, Generals with squads (max 10 each), and unassigned soldiers. */
  function patrolView(/** @type {string} */ k, /** @type {string|null} */ picked) {
    const own = mine(k), d = today(), soldiers = soldiersOf(k), squads = squadsOf(k), posts = postsOf(k);
    const inAnySquad = new Set(squads.flatMap((s) => [s.gen, ...s.m]));
    const free = soldiers.filter((y) => !inAnySquad.has(y.w.id));
    const genCandidates = soldiers.filter((y) => !squads.some((s) => s.gen === y.w.id));
    const selKey = picked && (squads.some((s) => `sq:${s.id}` === picked) || free.some((y) => `sol:${y.w.id}` === picked)) ? picked
      : squads[0] ? `sq:${squads[0].id}` : free[0] ? `sol:${free[0].w.id}` : null;
    const blocks = /** @type {any[]} */ ([]);
    const rankCounts = P.SOLDIER_RANKS.map((rk) => ({
      rk,
      n: soldiers.filter((y) => rankOf(k, y.w.id).id === rk.id).length,
    })).filter((x) => x.n > 0);
    blocks.push({
      type: 'text', wide: true, h: t('dff.town.ptTitle', 'Soldier patrols & squads'),
      lines: [
        t('dff.town.ptSummary', 'Assigned soldiers: {s}. Generals: {g} of {gm}. Custom patrol posts: {p} of {pm}.', { s: soldiers.length, g: squads.length, gm: P.SQUADS_MOST, p: posts.length, pm: P.PATROL_POSTS_MOST }),
        ...(rankCounts.length ? [t('dff.town.ptHierarchyLine', 'Hierarchy: {list}.', { list: rankCounts.map((x) => `${RANK_NAME(x.rk.id)} ${x.n}`).join(' · ') })] : []),
        t('dff.town.ptExplain', 'Appoint a general from your soldiers to command a squad of up to {max} soldiers and march a shared patrol route.', { max: P.SQUAD_MAX }),
      ],
    });
    if (own) {
      const topActs = /** @type {any[]} */ ([
        { label: t('dff.town.ptPlacePost', 'Place patrol post here'), kind: 'main', act: () => placePost(k) },
      ]);
      if (genCandidates.length && squads.length < P.SQUADS_MOST) {
        topActs.push({
          label: t('dff.town.ptAppoint', 'Appoint a general'),
          kind: 'main',
          act: () => c.list(
            [t('dff.town.ptChooseGen', 'Choose a soldier to appoint as general (commands up to {max} soldiers):', { max: P.SQUAD_MAX })],
            [...genCandidates].sort((a, b) => able(b, d) - able(a, d)).slice(0, 12).map((y) => [
              `${y.w.name} ${stars(W.skillAt(y.w, 'soldier', d - y.x.d))}`,
              () => appointGeneral(k, y.w.id),
            ]),
          ),
        });
      }
      blocks.push({ type: 'acts', wide: true, items: topActs });
    }
    const leftItems = /** @type {any[]} */ ([]);
    leftItems.push({
      type: 'rows',
      h: t('dff.town.ptGenerals', 'Generals & squads'),
      items: squads.length ? squads.map((s) => {
        const gx = of(k, s.gen);
        const glv = P.soldierLevelOf(gx);
        const hasGear = P.allSoldierGearItems(gx?.eq).length > 0;
        return {
          key: `sq:${s.id}`,
          on: selKey === `sq:${s.id}`,
          stance: 'mine',
          name: `${t('dff.town.ptGenRow', 'Gen. {name}', { name: soldierName(k, s.gen) })} (Lv.${glv})${hasGear ? ' \u2694' : ''}`,
          meta: `${s.m.length}/${P.SQUAD_MAX} · ${PLACE_NAME(k, s.place)}`,
        };
      }) : [{ name: t('dff.town.ptNoGen', 'No generals appointed yet.') }],
    });
    leftItems.push({
      type: 'rows',
      h: t('dff.town.ptUnassigned', 'Unassigned soldiers ({n})', { n: free.length }),
      items: free.length ? free.map((y) => {
        const rk = rankOf(k, y.w.id);
        const lv = P.soldierLevelOf(y.x);
        const hasGear = P.allSoldierGearItems(y.x.eq).length > 0;
        return {
          key: `sol:${y.w.id}`,
          on: selKey === `sol:${y.w.id}`,
          stance: 'ally',
          name: `${y.w.name}${hasGear ? ' \u2694' : ''}`,
          meta: `${RANK_NAME(rk.id)} Lv.${lv} · ${PLACE_NAME(k, P.soldierPatrolPlace(rec(k), y.w.id))}`,
        };
      }) : [{ name: soldiers.length ? t('dff.town.ptAllInSq', 'Every soldier is in a squad.') : t('dff.town.ptNoSoldiers', 'Assign villagers as soldiers in the Villagers tab first.') }],
    });
    if (posts.length) {
      leftItems.push({
        type: 'rows',
        h: t('dff.town.ptPosts', 'Custom patrol posts'),
        items: posts.map((pt) => ({
          name: PLACE_NAME(k, `post:${pt.i}`),
          meta: own ? t('dff.town.ptRemove', 'Remove') : `${Math.round(pt.x)}, ${Math.round(pt.z)}`,
          ...(own ? { act: () => removePost(k, pt.i) } : {}),
        })),
      });
    }
    blocks.push({ type: 'group', items: leftItems });

    if (selKey?.startsWith('sq:')) {
      const sqId = Number(selKey.slice(3)), sq = squads.find((s) => s.id === sqId);
      if (sq) {
        const genRec = of(k, sq.gen);
        const genSoul = genRec ? W.readSoul(sq.gen, genRec) : null;
        const genSkill = genSoul && genRec ? W.skillAt(genSoul, 'soldier', d - genRec.d) : 1;
        const genLv = P.soldierLevelOf(genRec);
        const genXp = P.soldierXpOf(genRec);
        const genNeed = P.xpForNextLevel(genLv);
        const genGear = P.allSoldierGearItems(genRec?.eq);
        const assignable = soldiers.filter((y) => !inAnySquad.has(y.w.id));
        const sqItems = /** @type {any[]} */ ([
          {
            type: 'text',
            h: t('dff.town.ptSqCard', 'General {name}', { name: soldierName(k, sq.gen) }),
            lines: [
              `${t('dff.town.ptGenSkill', 'Leadership: {stars}', { stars: stars(genSkill) })} · Lv. ${genLv}`,
              t('dff.town.ptRecord', 'Record: {k} kills · {m} missions.', { k: genRec?.kl ?? 0, m: genRec?.ms ?? 0 }),
              t('dff.town.ptPatrolAt', 'Patrol place: {place}.', { place: PLACE_NAME(k, sq.place) }),
              t('dff.town.ptSqCount', 'Squad strength: {n} of {max} soldiers.', { n: sq.m.length, max: P.SQUAD_MAX }),
              t('dff.town.ptGearList', 'Equipped gear: {list}.', { list: genGear.length ? genGear.map(gearLabel).join(', ') : t('dff.town.noneWord', 'None') }),
            ],
          },
          { type: 'stats', items: [
            { label: t('dff.town.ptSquadWord', 'Squad'), value: sq.m.length, max: P.SQUAD_MAX, ink: '#5c86b0' },
            { label: t('dff.town.ptXpLabel', 'Level {lv} EXP', { lv: genLv }), value: genNeed > 0 ? genXp : 1, max: genNeed > 0 ? genNeed : 1, text: genNeed > 0 ? `${genXp} / ${genNeed}` : t('dff.town.ptLvMax', 'MAX'), ink: '#e0b03a' },
          ] },
        ]);
        if (own) {
          const sqActs = /** @type {any[]} */ ([
            { label: t('dff.town.ptSetPlace', 'Set patrol place ({place})', { place: PLACE_NAME(k, sq.place) }), kind: 'main', act: () => pickPatrolPlace(k, t('dff.town.ptPickSq', 'Where should General {gen}\'s squad patrol?', { gen: soldierName(k, sq.gen) }), (pl) => setSquadPatrol(k, sq.id, pl)) },
          ]);
          if (sq.m.length < P.SQUAD_MAX && assignable.length) {
            sqActs.push({
              label: t('dff.town.ptAddSol', 'Assign soldier ({n}/{max})', { n: sq.m.length, max: P.SQUAD_MAX }),
              kind: 'main',
              act: () => c.list(
                [t('dff.town.ptPickSolForSq', 'Add a soldier to General {gen}\'s squad ({n}/{max}):', { gen: soldierName(k, sq.gen), n: sq.m.length, max: P.SQUAD_MAX })],
                [...assignable].sort((a, b) => able(b, d) - able(a, d)).slice(0, 12).map((y) => [
                  `${y.w.name} (${RANK_NAME(rankOf(k, y.w.id).id)} Lv.${P.soldierLevelOf(y.x)})`,
                  () => assignToSquad(k, sq.id, y.w.id),
                ]),
              ),
            });
          }
          if (o.gear) {
            sqActs.push({ label: t('dff.town.ptGiveWeap', 'Give weapon'), act: () => pickGearFor(k, sq.gen, 'w') });
            sqActs.push({ label: t('dff.town.ptGiveArmor', 'Give armour'), act: () => pickGearFor(k, sq.gen, 'a') });
            if (genGear.length) sqActs.push({ label: t('dff.town.ptTakeGear', 'Take back all gear ({n})', { n: genGear.length }), act: () => takeGear(k, sq.gen, 'all') });
          }
          sqActs.push({ label: t('dff.town.ptRelieve', 'Relieve as general'), kind: 'danger', act: () => relieveGeneral(k, sq.id) });
          sqItems.push({ type: 'acts', items: sqActs });
        }
        sqItems.push({
          type: 'rows',
          h: t('dff.town.ptMembers', 'Squad soldiers ({n}/{max})', { n: sq.m.length, max: P.SQUAD_MAX }),
          items: sq.m.length ? sq.m.map((mid) => {
            const mx = of(k, mid);
            const mrk = RANK_NAME(rankOf(k, mid).id);
            const mlv = P.soldierLevelOf(mx);
            const mGear = P.allSoldierGearItems(mx?.eq).length > 0 ? ' \u2694' : '';
            return {
              name: `${soldierName(k, mid)}${mGear}`,
              meta: own ? `${mrk} Lv.${mlv} · ${t('dff.town.ptRemove', 'Remove')}` : `${mrk} Lv.${mlv}`,
              ...(own ? { act: () => removeFromSquad(k, sq.id, mid) } : {}),
            };
          }) : [{ name: t('dff.town.ptSqEmpty', 'No soldiers assigned to this squad yet.') }],
        });
        blocks.push({ type: 'stick', items: sqItems });
      }
    } else if (selKey?.startsWith('sol:')) {
      const sid = selKey.slice(4), sx = of(k, sid), sw = sx ? W.readSoul(sid, sx) : null;
      if (sw && sx) {
        const pl = PLACE_NAME(k, P.soldierPatrolPlace(rec(k), sid));
        const rk = rankOf(k, sid);
        const lv = P.soldierLevelOf(sx);
        const xp = P.soldierXpOf(sx);
        const need = P.xpForNextLevel(lv);
        const gearList = P.allSoldierGearItems(sx.eq);
        const openSq = squads.filter((s) => s.m.length < P.SQUAD_MAX);
        const solItems = /** @type {any[]} */ ([
          {
            type: 'text',
            h: sw.name,
            lines: [
              `${RANK_NAME(rk.id)} · Lv. ${lv} · ${stars(W.skillAt(sw, 'soldier', d - sx.d))}`,
              t('dff.town.ptRecord', 'Record: {k} kills · {m} missions.', { k: sx.kl ?? 0, m: sx.ms ?? 0 }),
              t('dff.town.ptRoleFree', 'Squad: unassigned.'),
              t('dff.town.ptPatrolAt', 'Patrol place: {place}.', { place: pl }),
              t('dff.town.ptGearList', 'Equipped gear: {list}.', { list: gearList.length ? gearList.map(gearLabel).join(', ') : t('dff.town.noneWord', 'None') }),
            ],
          },
          { type: 'stats', items: [{ label: t('dff.town.ptXpLabel', 'Level {lv} EXP', { lv }), value: need > 0 ? xp : 1, max: need > 0 ? need : 1, text: need > 0 ? `${xp} / ${need}` : t('dff.town.ptLvMax', 'MAX'), ink: '#e0b03a' }] },
        ]);
        if (own) {
          const sActs = /** @type {any[]} */ ([
            { label: t('dff.town.ptSetPlace', 'Set patrol place ({place})', { place: pl }), kind: 'main', act: () => pickPatrolPlace(k, t('dff.town.ptPickSol', 'Where should {name} patrol?', { name: sw.name }), (nextPl) => setSoldierPatrol(k, sid, nextPl)) },
          ]);
          if (squads.length < P.SQUADS_MOST) sActs.push({ label: t('dff.town.ptMakeGen', 'Appoint as general'), act: () => appointGeneral(k, sid) });
          if (openSq.length) sActs.push({ label: t('dff.town.ptJoinSq', 'Assign to a general\'s squad'), act: () => c.list([t('dff.town.ptPickGen', 'Assign {name} to which general\'s squad?', { name: sw.name })], openSq.map((s) => [`${soldierName(k, s.gen)} (${s.m.length}/${P.SQUAD_MAX}) — ${PLACE_NAME(k, s.place)}`, () => assignToSquad(k, s.id, sid)])) });
          if (rk.tier < P.MAX_ENLISTED_TIER) {
            const nextRk = P.SOLDIER_RANKS[rk.tier + 1];
            const fee = lv >= nextRk.minLevel ? 0 : nextRk.promoteGold;
            sActs.push({ label: fee > 0 ? t('dff.town.ptPromoteFee', 'Promote to {rank} ({g} gold)', { rank: RANK_NAME(nextRk.id), g: fee }) : t('dff.town.ptPromoteFree', 'Promote to {rank}', { rank: RANK_NAME(nextRk.id) }), act: () => promoteSoldier(k, sid) });
          }
          if (o.gear) {
            sActs.push({ label: t('dff.town.ptGiveWeap', 'Give weapon'), act: () => pickGearFor(k, sid, 'w') });
            sActs.push({ label: t('dff.town.ptGiveShield', 'Give shield'), act: () => pickGearFor(k, sid, 's') });
            sActs.push({ label: t('dff.town.ptGiveArmor', 'Give armour'), act: () => pickGearFor(k, sid, 'a') });
            if (gearList.length) sActs.push({ label: t('dff.town.ptTakeGear', 'Take back all gear ({n})', { n: gearList.length }), kind: 'danger', act: () => takeGear(k, sid, 'all') });
          }
          solItems.push({ type: 'acts', items: sActs });
        }
        blocks.push({ type: 'stick', items: solItems });
      }
    }
    return { picked: selKey, blocks };
  }

  /** Full ranked town soldier roster sorted by Hierarchy Tier, Level, and Gear (for battle `muster()`). */
  function roster(/** @type {string} */ k) {
    const r = rec(k);
    const d = today();
    if (!r?.wk) return [];
    const out = [];
    for (const [id, x] of Object.entries(r.wk)) {
      if (x?.j !== 'soldier') continue;
      const w = W.readSoul(id, x);
      const hit = P.squadOfSoldier(r.sq, id);
      const rk = P.soldierRankOf(x, !!hit?.isGeneral);
      out.push({
        k,
        id,
        seed: x.s,
        name: x.n,
        skill: W.skillAt(w, 'soldier', d - x.d),
        level: P.soldierLevelOf(x),
        rank: rk,
        general: !!hit?.isGeneral,
        squadId: hit?.squad.id ?? null,
        squadSize: hit?.isGeneral ? hit.squad.m.length : 0,
        eq: x.eq ?? null,
        kills: x.kl ?? 0,
        missions: x.ms ?? 0,
      });
    }
    return out.sort((a, b) => b.rank.tier - a.rank.tier || b.level - a.level || P.allSoldierGearItems(b.eq).length - P.allSoldierGearItems(a.eq).length || b.skill - a.skill);
  }
  /** Named Generals of a town (for backward compatibility & inspection). */
  const generals = (/** @type {string} */ k) => roster(k).filter((x) => x.general);
  const planCache = /** @type {Map<string, { sig: string, plan: any }>} */ (new Map());
  return { rows, facts, trades, brings, view, patrolView, day, assign, send, soulsOf, known, sum, count, page,
    placePost, removePost, setSoldierPatrol, appointGeneral, relieveGeneral, assignToSquad, removeFromSquad, setSquadPatrol,
    promoteSoldier, awardXp, recordKill, recordMission, giveGear, takeGear, rescueTownGear,
    squadsOf, postsOf, soldiersOf, generals, roster, rankOf, rankName: RANK_NAME, placeName: PLACE_NAME,
    /** Look at somebody first when the page opens. */
    look() { show = 'all'; },
    /** How a resident's day is planned by the work given them, or null (livingTown.js `workOf`). */
    planOf(/** @type {string} */ k, /** @type {string} */ id) {
      const r = rec(k);
      const x = r?.wk?.[id] ?? null;
      if (!x) return null;
      const as = x.t ? /** @type {any} */ (W.ERRANDS)[x.t].as : x.j;
      if (as !== 'soldier') return PLANS[as] ?? null;
      const patrol = P.soldierPatrolPlace(r, id);
      const hit = P.squadOfSoldier(r?.sq, id);
      const post = P.findPatrolPost(r, patrol);
      const rk = P.soldierRankOf(x, !!hit?.isGeneral);
      const sig = `${k}|${patrol}|${hit?.squad.id ?? 0}|${hit?.isGeneral ? 1 : 0}|${rk.tier}|${post ? `${post.i}:${post.x},${post.z}` : ''}`;
      const prev = planCache.get(id);
      if (prev?.sig === sig) return prev.plan;
      const plan = Object.freeze({
        job: 'town-soldier',
        as: 'soldier',
        patrol,
        squadId: hit?.squad.id ?? null,
        isGeneral: !!hit?.isGeneral,
        rankTier: rk.tier,
        post: post ? Object.freeze({ i: post.i, x: post.x, z: post.z }) : null,
      });
      if (planCache.size > 512) planCache.clear();
      planCache.set(id, { sig, plan });
      return plan;
    },
    /** Of 100, what the soldiers, Officers, Generals and gifted gear add to a fight. */
    edge: (/** @type {string} */ k) => Math.min(16, sum(k, 'soldier') * 0.4 + P.squadBattleEdge(rec(k), (id) => { const x = of(k, id); return x ? W.ableAt(W.readSoul(id, x), 'soldier', today() - x.d) : 1; })),
    /** How the people without work weigh on a lord's name in a day; and the poor of a town nobody looks after. */
    ringer: (/** @type {string} */ k) => count(k, 'ringer') > 0 || soulsOf(k).some((/** @type {W.Soul} */ w) => recOf(k, w)?.j === 'ringer'),
    /** NPC OVERHAUL: what the bell and the horse trainer are worth in a fight, of 100; and how much of a horse's price the trainers save. */
    helps: (/** @type {string} */ k, /** @type {boolean} */ attacking, /** @type {number} */ ride) => (!attacking && count(k, 'ringer') ? ringEdge(sum(k, 'ringer')) : 0) + Math.min(8, sum(k, 'trainer') * 4) * ride * 2,
    horseSaves: (/** @type {string} */ k) => Math.min(0.3, sum(k, 'trainer') * 0.1),
    grumble(/** @type {string} */ k) { if (!living(k)) return 0; const all = soulsOf(k), wk = rec(k)?.wk ?? {}, n = all.filter((/** @type {W.Soul} */ w) => W.workless(w, wk[w.id])).length; return all.length ? L.clamp((0.06 - n / all.length) * 3, -0.3, 0.15) : 0; } };
}
/** A resident's id as a number. */
const idSeed = (/** @type {string} */ id) => { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); return h >>> 0; };
