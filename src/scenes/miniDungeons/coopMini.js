// CO-OP: THE SMALL DUNGEONS, ONE FOR EVERYONE on a private server. Each player's game still finds them by its own dice;
// what one finds is told to the rest, so the same ruin stands in the same place for all. Its foes are run by one player
// at a time - whoever came first holds the claim, the others see and fight those same foes - and the claim passes on when
// they leave. The chests stay each player's own, as loot of a friend's game always was.
import { coopHas, coopId, coopOn, coopOnJoin, coopOnWord, coopPeers, coopSend, coopSendNow } from '../../systems/online/coopBus.js';
import { getMiniLocationBlueprint } from '../../systems/miniDungeons/miniDungeonCatalog.js';
import { getPref } from '../../systems/uiPrefs.js';

const LAPSE_MS = 12000;     // a claim not heard of is no claim
const AWAY_MS = 4000;       // a claim its own holder has not stood by lately yields to anyone's
const BEAT_MS = 3000;
const SETTLE_MS = 900;      // a claim waits this long for an older one to be heard
const FREED_MS = 1500;      // and a freed one for its foes to be handed on
const TELL_MS = 10000;
const HOLD_M = 220;
const SPAWN_M = 80;
const alive = (f) => !!f && !f.dead && (f.entity ? f.entity.health > 0 : true);
const hash = (s, h = 2166136261) => { for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/** The room a small dungeon's inside is on the relay: a building's, of a map and a key no town has. */
export const miniRoomOf = (id) => `interior:m${900000000 + (hash(id) % 90000000)}.${1 + (hash(id, 77773) % 9999999)}`;

/** The first throw at a pixel - whether anything stands there - is the same for every player on the same day. */
export function sharedFirstRoll(px, py, nowMinutes, rng = Math.random) {
  if (!coopOn()) return rng;
  let first = true;
  return () => {
    if (!first) return rng();
    first = false;
    return hash(`${px},${py},${Math.floor(nowMinutes / 1440)}`) / 4294967296;
  };
}

/** WHO RUNS THE FOES OF WHAT: the oldest claim stands, a tie the lower id's. */
export function createClaims({ me, peers, has, send, clock = () => performance.now() }) {
  const claims = new Map(), freed = new Map();
  const watch = { lost: () => {}, count: () => {} };
  const mineOf = (key) => { const c = claims.get(key); return c && c.by === me() ? c : null; };
  function beat(key, n, force = false) {
    const c = mineOf(key), now = clock();
    if (!c) return;
    if (!force && n === c.n && now - c.said < BEAT_MS) return;
    c.n = n; c.said = now;
    send({ k: key, n: n ?? null, a: Math.round(now - c.since) });
  }
  function lose(key, by) {
    claims.delete(key);
    if (by) claims.set(key, by);
    watch.lost(key);
  }
  return {
    watch,
    beat,
    /** 'mine' - run them; 'other' - someone does; 'wait' - not known yet. */
    want(key) {
      const now = clock(), c = claims.get(key), alone = !peers().length;
      if (c && c.by !== me()) {
        if (has(c.by) && now - c.at < LAPSE_MS) return 'other';
        claims.delete(key);
      } else if (c) {
        if (alone || now - c.at < LAPSE_MS - 3000) { c.at = now; return alone || now - c.since >= SETTLE_MS ? 'mine' : 'wait'; }
        lose(key, null);   // I was away too long to call it mine still
      }
      if (!alone && now - (freed.get(key) ?? -Infinity) < FREED_MS) return 'wait';
      claims.set(key, { by: me(), since: now, at: now, said: -Infinity, n: null });
      beat(key, null, true);
      return alone ? 'mine' : 'wait';
    },
    release(key, n) {
      if (!mineOf(key)) return;
      claims.delete(key);
      send({ k: key, n: n ?? null, r: 1 });
    },
    hear(from, w) {
      if (typeof w?.k !== 'string' || w.k.length > 90) return;
      const now = clock(), c = claims.get(w.k), n = Number.isSafeInteger(w.n) && w.n >= 0 ? w.n : null;
      if (w.r) {
        if (c?.by === from) claims.delete(w.k);
        freed.set(w.k, now);
        if (n != null) watch.count(w.k, n);
        return;
      }
      const theirs = { by: from, since: now - (Number(w.a) || 0), at: now, said: 0, n };
      if (c?.by === me()) {
        const older = c.since - theirs.since;   // how much older theirs is
        if (now - c.at > AWAY_MS || older > 1000 || (older > -1000 && from < me())) lose(w.k, theirs);
        else { beat(w.k, c.n, true); return; }
      } else claims.set(w.k, theirs);
      if (n != null) watch.count(w.k, n);
    },
  };
}

const claims = createClaims({ me: coopId, peers: coopPeers, has: coopHas, send: (w) => coopSendNow('mdc', w) });
/** @type {any} */ let host = null;
let here = null;            // the small dungeon I stand inside
let inside = null;          // its foes' minder
let toldAt = -Infinity, told = '';

const num = (v) => Number.isFinite(v);
const touched = (s) => (s.cleared || s.containers?.some((c) => c.opened) || s._coopFought ? 1 : 0);
function coreOf(s) {
  return {
    id: s.id, px: s.px, py: s.py, t: s.typeId, s: s.seed, x: s.lx, y: s.ly, z: s.lz, w: s.yaw, c: s.climateBase, h: s.hostile ? 1 : 0,
    g: s.encounterGroupId ?? null, l: s.hasLeader ? 1 : 0, ln: s.leaderName ?? null, f: s.foesAlive, u: touched(s),
    r: s.roster.map((r) => [r.mobileType, r.name ?? null, r.isLeader ? 1 : 0]),
  };
}
/** A friend's site as this game keeps one, or null where it is not one. */
export function siteFromCore(c) {
  if (!c || typeof c.id !== 'string' || !/^md_[\w-]{3,60}$/.test(c.id) || !getMiniLocationBlueprint(c.t)) return null;
  if (![c.px, c.py, c.s].every(Number.isSafeInteger) || ![c.x, c.y, c.z, c.w, c.c].every(num) || !Array.isArray(c.r) || c.r.length > 40) return null;
  const roster = c.r.filter((r) => Array.isArray(r) && Number.isSafeInteger(r[0]) && r[0] >= 0 && r[0] < 100000)
    .map((r) => ({ mobileType: r[0], name: typeof r[1] === 'string' ? r[1].slice(0, 60) : undefined, ...(r[2] ? { isLeader: true } : {}) }));
  return {
    id: c.id, px: c.px, py: c.py, typeId: c.t, seed: c.s >>> 0, lx: c.x, ly: c.y, lz: c.z, yaw: c.w, climateBase: c.c, hostile: !!c.h,
    encounterGroupId: typeof c.g === 'string' ? c.g : null, hasLeader: !!c.l, leaderName: typeof c.ln === 'string' ? c.ln.slice(0, 60) : null,
    roster, foesAlive: Math.max(0, Math.min(roster.length, Math.trunc(Number(c.f)) || 0)),
  };
}
function hearSites(_from, list) {
  if (!host || !Array.isArray(list) || getPref('miniDungeonsEnabled') === false) return;
  const d = host.director;
  for (const c of list.slice(0, 60)) {
    const s = siteFromCore(c);
    if (!s || !host.built(s.px, s.py)) continue;
    const mine = d.getSiteByPixel(s.px, s.py);
    if (mine?.id === s.id) continue;
    if (mine) {
      if (mine.id === here) continue;
      const a = touched(mine), b = c.u ? 1 : 0;
      if (a > b || (a === b && mine.id < s.id)) continue;   // mine stands: they take it when they hear of it
      host.dropFoes(mine);
      host.takeDown(mine.id);
    }
    d.adoptSite(s, host.player());
  }
}
const onCount = (key, n) => {
  const site = host?.director.getSite(key.slice(2));
  if (site && n < site.foesAlive) host.setAlive(site, n);
};
claims.watch.count = onCount;
claims.watch.lost = (key) => {
  if (key.startsWith('i:')) { inside?.lost(key); return; }
  const site = host?.director.getSite(key.slice(2));
  if (site) host.dropFoes(site);
};

/** The scene's host bound (scenes/miniDungeons/miniDungeonHost.js). */
export function bindCoopMini(h) {
  host = h;
  coopOnWord('md', hearSites);
  coopOnWord('mdc', (from, w) => claims.hear(from, w));
  coopOnJoin(() => { toldAt = -Infinity; told = ''; });
}
/** Each frame out of doors: what I know of, told. */
export function coopMiniFrame(now = performance.now()) {
  if (!coopOn() || !host || !coopPeers().length) return;
  const list = [...host.director.active.values()].filter((s) => num(s.lx) && num(s.ly) && num(s.lz));
  const ids = list.map((s) => s.id).join();
  if (now - toldAt < TELL_MS && ids === told) return;
  if (now - toldAt < 600) return;
  toldAt = now; told = ids;
  if (list.length) coopSend('md', list.map(coreOf));
}
/** Whether I run the foes that stand at a site's outside. */
export function coopRunsSite(site, dist) {
  if (!coopOn()) return true;
  const key = `e:${site.id}`;
  if (!site.hostile || site.foesAlive <= 0) { claims.release(key, site.foesAlive); return true; }
  if (dist > (site._coopHeld ? HOLD_M : SPAWN_M)) {
    if (site._coopHeld) { claims.release(key, site.foesAlive); if (coopPeers().length) host.dropFoes(site); site._coopHeld = false; }
    return !coopPeers().length;
  }
  const mine = claims.want(key) === 'mine';
  if (mine && !site._coopHeld) { site._coopFought = true; host.adoptFoes(site); }
  site._coopHeld = mine;
  if (mine) claims.beat(key, site.foesAlive);
  return mine;
}

const helper = (f) => f.companion != null || f.livingRole === 'undead_minion' || f.entity?.team === 'PlayerAlly' || !!f.entity?.summoned;
/** The foes inside: stood by one player, watched by all. Answers what spawnMiniDungeonInteriorFoes does, or null offline.
 *  `back` - a save loaded in here: the foes it brought are let go where a friend runs the place already. */
export function coopInside(site, pool, onFoesUpdated, spawn, { back = false } = {}) {
  if (!coopOn() || !site || !pool) return null;
  here = site.id;
  const key = `i:${site.id}`;
  let mine = [], held = false, settleAt = 0, timer = null, over = false, saidOver = false, stopSpawn = null;
  const roster = new Set(site.roster.map((r) => r.mobileType));
  const ours = () => (pool.foes ?? []).filter((f) => !f.puppet && alive(f) && !helper(f) && (f._miniDungeonId === site.id || roster.has(f.mobileType)));
  const tick = () => {
    timer = null;
    if (over) return;
    if (site.foesAlive > 0) {
      const who = claims.want(key), mineNow = who === 'mine';
      if (back && who !== 'wait') {
        if (who === 'other') for (const f of ours()) pool.removeFoe?.(f);
        back = false;
      }
      if (mineNow && !held) {
        held = true;
        mine = ours();   // handed to me, or come back from a save
        const need = site.foesAlive - mine.length;
        settleAt = performance.now() + 4000;
        if (need > 0) {
          const stood = spawn({ ...site, foesAlive: need });
          stopSpawn = stood.stop;
          mine = Object.assign(mine, { more: stood.foes, need: site.foesAlive });
        }
      }
      if (mineNow && held) {
        const all = [...mine, ...(mine.more ?? [])];
        const n = performance.now() < settleAt && all.length < (mine.need ?? 0) ? site.foesAlive : all.filter(alive).length;
        if (n !== site.foesAlive) onFoesUpdated?.(n);
        claims.beat(key, site.foesAlive);
      }
    } else {
      if (!saidOver) { saidOver = true; onFoesUpdated?.(0); }
      claims.release(key, 0);
    }
    timer = setTimeout(tick, 500);
  };
  const minder = {
    lost(k) {
      if (k !== key || !held) return;
      held = false;
      stopSpawn?.(); stopSpawn = null;
      for (const f of [...mine, ...(mine.more ?? [])]) if (!f.puppet && alive(f)) { try { pool.removeFoe?.(f); } catch { /* gone already */ } }
      mine = [];
    },
  };
  inside = minder;
  tick();
  return {
    foes: [],
    stop: () => {
      if (over) return;
      over = true;
      if (timer !== null) clearTimeout(timer);
      stopSpawn?.();
      claims.release(key, site.foesAlive);
      if (inside === minder) { inside = null; here = null; }
    },
  };
}
