// @ts-check
// THE CREATION KIT, IN THE WORLD (Daggerfall Ultimate): what the mods that are on put into the running game - their people and builds in
// the street, their dungeons behind their own doors, their creatures shaped as they stand - and the doors their quests, talk and events
// act through (systems/kit/kitRun.js says what happens; this only does it). The world host makes one and ticks it.
import { createKitRun, emptyState, readState } from '../systems/kit/kitRun.js';
import { find } from '../systems/kit/kitLaw.js';
import { activeMods, testing, setTest } from '../systems/kit/kitStore.js';
import { makeItem, makeSpell, shapeFoe, kitKey } from '../systems/kit/kitMake.js';
import { blockOf, blocksWith, locationOf, KIT_POSITION } from '../systems/kit/kitDungeon.js';
import { creatorWorld } from './creatorHost.js';
import { packageNow, runs, draws, aimOf, CROOKED } from '../systems/radiant/radiantLaw.js';
import { ENEMY_BASICS } from '../characters/enemy/enemyBasics.js';
import { BUILDING_TYPES as B } from '../world/buildingNames.js';
import { setKitSpells } from '../systems/kit/kitMake.js';
import { shelf, loadMod, saveMod } from '../systems/kit/kitStore.js';
import { newThing, MOST } from '../systems/kit/kitLaw.js';
import { t } from '../systems/textManager.js';
import { createKitDebugBar } from '../ui/kit/kitDebugBar.js';

const SPOT_KEY = 'kitwho:', REACH_M = 9, BODY_M = 70, BODIES_MAX = 8;
/** The picture of a person: the flat they were given, or their class's own. */
export const faceOf = (/** @type {any} */ p) => { if (p.look === 'walker') return [p.wa, 0]; if (p.look !== 'class') return p.f; const b = /** @type {any} */ (ENEMY_BASICS)[p.c]; return [p.g ? b?.femaleTexture ?? b?.maleTexture ?? 475 : b?.maleTexture ?? 475, 0]; };

/** Everything the world lends it is in `o`; scenes/world.js says what each door is. @param {any} o */
export function createKitHost(o) {
  const only = testing();
  let mods = /** @type {any[]} */ ([]), fed = '', feedAt = 0, slow = 0, bag = new Map(), moved = true, stoodTown = '', entering = false, testDone = !only;
  const bodies = new Map(), spots = new Map(), shaped = new WeakSet();
  let inside = /** @type {any} */ (null);   // { mod, dg, ctx, off: [], zones, people }
  const near = (/** @type {number[]} */ a, /** @type {number[]} */ b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  const baseOf = (/** @type {any} */ mod, /** @type {any} */ foe) => (foe.c ? find(mod, 'creatures', foe.c)?.b ?? 0 : foe.b);

  const run = createKitRun({
    say: (/** @type {string} */ s) => o.say(s), box: (/** @type {string} */ s) => o.box(s), choose: o.choose, later: (/** @type {() => void} */ fn) => setTimeout(fn, 0),
    level: o.level, gold: o.gold, addGold: o.addGold, rep: o.rep, addRep: o.addRep, night: o.night, hour: o.hour, minutes: o.minutes, female: o.female, heal: o.heal, hurt: o.hurt, pass: o.pass, sound: o.sound,
    count: (/** @type {string} */ k) => bag.get(k) ?? 0,
    give: (/** @type {any} */ mod, /** @type {any} */ it, /** @type {number} */ n) => { let got = 0; for (let i = 0; i < n; i++) { const x = makeItem(mod, it); if (x) { o.addItem(x); got++; } } if (got) { count(); o.say(t('dff.kit.given', 'You receive {item}.', { item: got > 1 ? `${it.name} x${got}` : it.name })); } },
    take: (/** @type {string} */ k, /** @type {number} */ n) => { o.takeItems((/** @type {any} */ x) => x?.kit === k, n); count(); },
    learn: (/** @type {any} */ mod, /** @type {any} */ s) => { const sp = makeSpell(mod, s); if (sp && o.learn(sp)) o.say(t('dff.kit.learned', 'You learn {spell}.', { spell: s.name })); },
    spawn: (/** @type {any} */ mod, /** @type {any} */ foe, /** @type {number} */ n) => { for (let i = 0; i < n; i++) stand(mod, foe, null, 7 + i * 1.5, i); },
    peopleChanged: () => { moved = true; for (const [k, b] of bodies) if (!wanted(k)) { b.take?.(); bodies.delete(k); } },
    fight: (/** @type {any} */ mod, /** @type {any} */ p) => { const at = placeOf(mod, p), b = bodies.get(kitKey(mod, p.id)); const feet = b?.rec?.ai?.feet ?? at; b?.take?.(); bodies.delete(kitKey(mod, p.id)); const mobile = p.look === 'class' ? p.c : 144; Promise.resolve(o.spawn(mobile, feet ? [...feet] : ahead(3), { gender: p.g ? 'female' : 'male' })).then((rec) => { if (rec?.entity) rec.entity.name = p.name; }).catch(quiet); },
    enter: (/** @type {any} */ mod, /** @type {any} */ dg) => enter(mod, dg), out: () => o.leaveDungeon(),
    trades: (/** @type {any} */ _mod, /** @type {any} */ p) => { const n = p?.fence && (p.ai?.mo ?? 100) < CROOKED ? o.stolen?.() ?? 0 : 0; return n ? [{ label: t('dff.ai.fence', 'I have goods to sell. Ask nothing. ({n} items)', { n }), onPick: () => { const g = o.sellStolen(); o.say(t('dff.ai.fenced', 'The goods are gone, and you have {g} gold.', { g })); } }] : []; },
    at: (/** @type {any} */ mod, /** @type {any} */ p) => here(mod, p), near: (/** @type {any} */ mod, /** @type {string} */ who) => { const b = bodies.get(kitKey(mod, who)), f = o.feet(); return !!b?.rec?.ai?.feet && !!f && near(b.rec.ai.feet, f) < 20; },
    changed: () => { o.changed?.(); },
  });
  const quiet = (/** @type {any} */ e) => console.warn('[kit]', e?.message ?? e);
  const count = () => { bag = new Map(); for (const x of o.items() ?? []) if (x?.kit) bag.set(x.kit, (bag.get(x.kit) ?? 0) + (x.stackCount ?? 1)); };
  function reload() { mods = o.on() ? activeMods(only?.id ?? null) : []; run.setMods(mods); moved = true; }

  // ---- places
  /** Does the player stand at a place now? */
  function here(/** @type {any} */ mod, /** @type {any} */ p) {
    if (p.k === 'dun') return inside?.mod === mod && inside.dg.id === p.d;
    if (o.mode() === 'dungeon') return false;
    if (p.k === 'any') return !!o.town();
    const px = o.pixel();
    if (!px || px.x !== p.p[0] || px.y !== p.p[1]) return false;
    if (!p.n) return !!o.town() || !o.townAt(px);
    const at = creatorWorld()?.scene(p.n), f = o.feet();
    return !!at && !!f && near(at, f) < REACH_M;
  }
  function ahead(/** @type {number} */ d, turn = 0) { const f = o.feet(); if (!f) return [0, 0, 0]; const yaw = o.yaw() + turn; return [f[0] + Math.sin(yaw) * d, f[1], f[2] + Math.cos(yaw) * d]; }
  /** A free spot of the town for its `n`th made thing: open ground near where the player first came in, toward its middle - kept in the save, so it is
   *  the same one each time. */
  function townSpot(/** @type {any} */ town, /** @type {number} */ n, room = 1.2) {
    const k = `${town.key}:${n}:${room}`, had = spots.get(k), W = creatorWorld();
    if (had) return W?.scene(had) ?? null;
    const col = o.collider(), f = o.feet(), far = Math.hypot(town.c[0] - f[0], town.c[1] - f[2]) || 1, go = Math.min(far, 22), into = (/** @type {number} */ v, /** @type {number} */ m, /** @type {number} */ h) => Math.max(m - Math.max(0, h - 10), Math.min(m + Math.max(0, h - 10), v)),
      c = [into(f[0] + ((town.c[0] - f[0]) / far) * go, town.c[0], town.hx), into(f[2] + ((town.c[1] - f[2]) / far) * go, town.c[1], town.hz)];
    for (let i = 0, got = -1; i < 900; i++) {
      const a = i * 2.39996, r = 3 + Math.sqrt(i) * 2.3;
      const x = c[0] + Math.cos(a) * r, z = c[1] + Math.sin(a) * r;
      if (Math.abs(x - town.c[0]) > town.hx || Math.abs(z - town.c[1]) > town.hz) continue;
      const y = col?.heightAt?.(x, z);
      if (!Number.isFinite(y) || !open(col, x, y, z, room)) continue;
      got++;
      if (got < n * 3) continue;
      const own = W?.own([x, y, z]);
      if (own) spots.set(k, own);
      return [x, y, z];
    }
    return null;
  }
  /** Nothing built over or beside a spot. */
  function open(/** @type {any} */ col, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ room) {
    try {
      for (const [dx, dz] of [[0, 0], [room, 0], [-room, 0], [0, room], [0, -room]]) { const h = col?.raycastHit?.([x + dx, y + 30, z + dz], [0, -1, 0], 31); if (Number.isFinite(h?.dist) && 30 - h.dist > 0.6) return false; }
      for (let a = 0; a < 6; a++) { const h = col?.raycastHit?.([x, y + 1, z], [Math.sin(a), 0, Math.cos(a)], room + 0.6); if (Number.isFinite(h?.dist)) return false; }
      return true;
    } catch { return true; }
  }
  /** Where a person or a door stands now, as a scene point, or null while it is not near. */
  function spotOf(/** @type {any} */ p, /** @type {number} */ n, room = 1.2) {
    if (o.mode() !== 'exterior') return null;
    if (p.k === 'map' && p.n) { const px = o.pixel(); return px && Math.abs(px.x - p.p[0]) <= 1 && Math.abs(px.y - p.p[1]) <= 1 ? creatorWorld()?.scene(p.n) ?? null : null; }
    const town = o.town();
    if (town && (p.k === 'any' || (town.px === p.p[0] && town.py === p.p[1]))) return townSpot(town, n, room);
    if (p.k !== 'map' || town) return null;
    const px = o.pixel();   // a place with no town on it: its middle
    if (!px || px.x !== p.p[0] || px.y !== p.p[1]) return null;
    const c = o.middle(), y = o.collider()?.heightAt?.(c[0] + n * 3, c[1]);
    return Number.isFinite(y) ? [c[0] + n * 3, y, c[1]] : null;
  }
  const order = (/** @type {any} */ mod, /** @type {any} */ x) => { let n = 0; for (const m of mods) { for (const p of m.people) { if (p === x) return n; n++; } for (const d of m.dungeons) { if (d === x) return n; n++; } } return n; };
  const placeOf = (/** @type {any} */ mod, /** @type {any} */ p) => (p.at.k === 'dun' ? null : spotOf(p.at, order(mod, p)));
  const shown = (/** @type {any} */ mod, /** @type {any} */ p) => !run.isGone(mod, p) && !(p.hide && !run.follows(mod, p));
  const wanted = (/** @type {string} */ k) => { for (const m of mods) for (const p of m.people) if (kitKey(m, p.id) === k) return shown(m, p); return false; };
  const bodily = (/** @type {any} */ mod, /** @type {any} */ p) => p.look !== 'folk' || run.follows(mod, p);
  // ---- RADIANT MINDS: a person's own day (systems/radiant/radiantLaw.js)
  const packOf = (/** @type {any} */ mod, /** @type {any} */ p) => (run.follows(mod, p) ? null : packageNow(p.packs, o.hourNow(), (l) => run.all(mod, l)));
  /** Where a package is done now, or null while there is nowhere: `away` indoors, out of sight. */
  function aimFor(/** @type {any} */ mod, /** @type {any} */ p, /** @type {any} */ k, /** @type {number[]|null} */ home) {
    const spot = k.at && !(k.at.k === 'any') ? spotOf(k.at, order(mod, p)) ?? null : home;
    if (k.k === 'sleep' || k.k === 'eat' || k.k === 'work') { const base = spot ?? home, door = base && o.doorNear?.(base, k.k, k.at?.k === 'map' && !!k.at?.n); return door ? { to: door, away: true } : base ? { to: base, away: false } : null; }
    if (k.k === 'find') { const q = find(mod, 'people', k.who), b = q && bodies.get(kitKey(mod, q.id)), to = b?.rec?.ai?.feet ?? (q && shown(mod, q) ? placeOf(mod, q) : null); return to ? { to, by: q } : home ? { to: home } : null; }
    return spot ? { to: spot } : null;
  }

  // ---- the street: people, doors and builds, through the Creator's own world
  function feed() {
    const W = creatorWorld();
    if (!W || o.mode() !== 'exterior') { fed = ''; return; }
    const pieces = [], folk = [];
    let i = 1;
    for (const mod of mods) {
      for (const p of mod.people) { i++; if (p.at.k === 'dun' || !shown(mod, p) || bodily(mod, p)) continue; const at = placeOf(mod, p), n = at && W.own(at); if (n) folk.push({ i, name: p.name, f: faceOf(p), n, y: 0, s: 1, say: [], kit: [mod.id, p.id] }); }
      for (const d of mod.dungeons) { i++; const at = spotOf(d.door, order(mod, d), 5), n = at && W.own(at); if (n) pieces.push({ i, name: d.name, m: d.dm, n, y: 0, s: 1, say: [], kitDoor: [mod.id, d.id] }); }
      for (const b of mod.builds) for (const p of b.pieces) { i++; pieces.push({ i: i + 10000, ...p }); }
    }
    const word = JSON.stringify([pieces, folk]);
    if (word === fed && W.friendIds().includes('kit')) return;
    fed = word;
    W.friend('kit', { pieces: pieces.filter((x) => x.name == null), folk: [...folk, ...pieces.filter((x) => x.name != null)] });
  }
  /** One of its people or doors was spoken to, in the street. */
  function pressed(/** @type {any} */ p) {
    const [mid, id] = p.kit ?? p.kitDoor ?? [], mod = mods.find((m) => m.id === mid);
    if (!mod) return false;
    if (p.kitDoor) { const dg = find(mod, 'dungeons', id); if (dg) o.choose([dg.name, t('dff.kit.doorAsk', 'A way down lies open here.')], [{ label: t('dff.kit.goIn', 'Go in'), onPick: () => enter(mod, dg) }, { label: t('dff.kit.stay', 'Stay outside'), onPick: () => {} }]); return !!dg; }
    const who = find(mod, 'people', id);
    if (who) { count(); run.talkTo(mod, who); }
    return !!who;
  }

  // ---- bodies: fighters at their post, and whoever follows
  function tendBodies() {
    const place = o.bodies(), f = o.feet();
    for (const [k, b] of bodies) if (b.rec && (!place || b.key !== place.key || !place.has(b.rec) || b.rec.dead)) {
      if (b.rec.dead) { const [mid, id] = k.split(':'), mod = mods.find((m) => m.id === mid); if (mod) run.act(mod, [{ k: 'gone', who: id }]); }
      bodies.delete(k);
    }
    if (!place || !f) return;
    for (const mod of mods) for (const p of mod.people) {
      const k = kitKey(mod, p.id), led = run.follows(mod, p), b = bodies.get(k);
      if (!shown(mod, p) || !bodily(mod, p)) { if (b?.rec) { place.remove(b.rec); bodies.delete(k); } continue; }
      const at = led ? (b ? null : ahead(-2)) : placeOf(mod, p), pack = packOf(mod, p), job = pack && aimFor(mod, p, pack, at);
      if (job?.away && !b) continue;   // indoors till their hours are out
      if (b) { if (b.rec?.entity) lead(mod, p, b, at); continue; }
      if (!at || near(at, f) > BODY_M || bodies.size >= BODIES_MAX) continue;
      const made = /** @type {any} */ ({ key: place.key, rec: null, home: at, turnAt: 0, spot: [0, 0] });
      made.take = () => { if (made.rec) place.remove(made.rec); else made.off = true; };
      bodies.set(k, made);
      if (pack && !job) { bodies.delete(k); continue; }
      const from = job && !job.by ? job.to : at;
      Promise.resolve(place.spawn(p.look === 'class' ? p.c : 144, from, { yaw: 0, gender: p.g ? 'female' : 'male', kitSeed: p.p })).then((rec) => {
        if (!rec) { bodies.delete(k); return; }
        if (made.off) { place.remove(rec); return; }
        if (p.look !== 'class') o.dress?.(rec, p.look === 'walker' ? p.wa : null);
        made.rec = rec; rec.shipmate = true; rec.person = p.p; rec.companion = `madekit:${k}`; if (rec.entity) rec.entity.name = p.name;
      }).catch((e) => { bodies.delete(k); quiet(e); });
    }
  }
  function lead(/** @type {any} */ mod, /** @type {any} */ p, /** @type {any} */ b, /** @type {number[]|null} */ at) {
    const rec = b.rec;
    rec.entity.name = p.name; rec.entity.team = 'PlayerAlly'; rec.entity.mobileTeam = 'PlayerAlly';
    if (!rec.ai) return;
    if (at) b.home = at;
    if (p.act === 'walk' && slow > b.turnAt) { const a = Math.random() * 6.28, r = Math.random() * 6; b.spot = [Math.cos(a) * r, Math.sin(a) * r]; b.turnAt = slow + 8 + Math.random() * 10; }
    b.lead ??= { feet: () => (run.follows(mod, p) ? o.feet() : b.home ? [b.home[0] + b.spot[0], rec.ai.feet[1], b.home[2] + b.spot[1]] : null), get stop() { return run.follows(mod, p) ? 1.8 : 0.9; }, trail: () => [] };
    rec.ai.follow = b.lead;
    if (live(mod, p, b)) return;
    if (p.act !== 'guard') { rec.ai.target = null; rec.ai.secondaryTarget = null; }
  }

  /** One of them about their day: led to where it is done, and doing it there. True where nothing more is to be told them. */
  function live(/** @type {any} */ mod, /** @type {any} */ p, /** @type {any} */ b) {
    const rec = b.rec, f = o.feet(), feet = rec.ai.feet, me = f ? near(f, feet) : 99, led = run.follows(mod, p);
    // courage, and what they think of the player
    const share = rec.entity.maxHealth > 0 ? rec.entity.health / rec.entity.maxHealth : 1, hurt = share < (b.share ?? 1) - 0.01; b.share = share;
    if (hurt) { b.scared = runs(p.ai, share) ? slow + 9 : 0; b.fight = b.scared ? 0 : slow + 14; }
    if (!led && f && me < 9 && !b.drawn && draws(p.ai, run.likes(mod, p.id))) { b.drawn = true; o.say(t('dff.ai.draws', '{name} draws on you!', { name: p.name })); run.act(mod, [{ k: 'fight', who: p.id }]); return true; }
    if (b.scared > slow) { const foe = rec.ai.target?.ai?.feet ?? f; if (foe) { const a = Math.atan2(feet[0] - foe[0], feet[2] - foe[2]); b.go = [feet[0] + Math.sin(a) * 12, feet[1], feet[2] + Math.cos(a) * 12]; } rec.ai.target = null; b.lead.feet = () => b.go; return true; }
    if (b.fight > slow) return true;
    const pack = packOf(mod, p), job = pack && aimFor(mod, p, pack, b.home);
    if (!pack) { b.at = null; b.lead.feet = b.plain ??= () => (run.follows(mod, p) ? o.feet() : b.home ? [b.home[0] + b.spot[0], rec.ai.feet[1], b.home[2] + b.spot[1]] : null); return false; }
    if (pack.k === 'guard') { b.home = job?.to ?? b.home; b.go = b.home; b.lead.feet = () => b.go; return true; }
    rec.ai.target = null; rec.ai.secondaryTarget = null;
    if (pack.k === 'follow') { b.lead.feet = () => o.feet(); return true; }
    if (pack.k === 'flee') { if (f && me < 14) { const a = Math.atan2(feet[0] - f[0], feet[2] - f[2]); b.go = [feet[0] + Math.sin(a) * 10, feet[1], feet[2] + Math.cos(a) * 10]; } else b.go = [...feet]; b.lead.feet = () => b.go; return true; }
    if (!job) return false;
    const there = near(feet, job.to);
    b.go = job.to; b.lead.feet = () => b.go;
    if (job.away) { if (there < 2.2) { b.take(); bodies.delete(kitKey(mod, p.id)); } return true; }   // in by the door
    if (pack.k === 'sandbox') { if (slow > (b.turnAt ?? 0)) { const a = Math.random() * 6.28, r = Math.max(Math.min(2.4, pack.n), Math.sqrt(Math.random()) * pack.n); b.spot = [Math.cos(a) * r, Math.sin(a) * r]; b.turnAt = slow + 6 + (100 - (p.ai?.en ?? 50)) / 6 + Math.random() * 8; } b.go = [job.to[0] + b.spot[0], feet[1], job.to[2] + b.spot[1]]; chatNear(mod, p, b, me); }
    else if (pack.k === 'find' && job.by) { if (there < 3) { b.go = [...feet]; talkPair(mod, p, job.by, b, me); } }
    else if (pack.k === 'use' && there < 2.2) useIt(pack.use, p, b, feet, me);
    return true;
  }
  /** What two of them say to each other, out of the mod's own street talk. */
  function talkPair(/** @type {any} */ mod, /** @type {any} */ a, /** @type {any} */ q, /** @type {any} */ b, /** @type {number} */ me) {
    if (slow < (b.sayAt ?? 0)) return;
    if (!b.talk?.length) { const l = mod.chatter.filter((/** @type {any} */ c) => c.lines.some(Boolean) && run.all(mod, c.if)); if (!l.length) { b.sayAt = slow + 20; return; } b.talk = l[Math.floor(Math.random() * l.length)].lines.filter(Boolean).map((/** @type {string} */ s, /** @type {number} */ i) => [i % 2 ? q.name : a.name, s]); }
    const [who, line] = b.talk.shift();
    if (me < 14) o.say(`${who}: ${line}`);
    b.sayAt = slow + (b.talk.length ? 4 : 30);
  }
  function chatNear(/** @type {any} */ mod, /** @type {any} */ p, /** @type {any} */ b, /** @type {number} */ me) { if (b.talk?.length) { const q = b.withWho; if (q) talkPair(mod, p, q, b, me); return; } if (slow < (b.sayAt ?? 0)) return; for (const q of mod.people) { const x = q !== p ? bodies.get(kitKey(mod, q.id)) : null; if (x?.rec?.ai && near(x.rec.ai.feet, b.rec.ai.feet) < 5) { b.withWho = q; talkPair(mod, p, q, b, me); return; } } b.sayAt = slow + 6; }
  /** Something used where they stand: a bow loosed at a mark as well as they can, a blade swung, a prayer, a book. */
  function useIt(/** @type {string} */ use, /** @type {any} */ p, /** @type {any} */ b, /** @type {number[]} */ feet, /** @type {number} */ me) {
    if (slow < (b.useAt ?? 0)) return;
    b.useAt = slow + (use === 'bow' ? 3.4 : use === 'blade' ? 2.6 : 16);
    if (use === 'bow') { const a = b.rec.ai.yaw ?? 0, d = 9, hit = Math.random() * 100 < aimOf({ id: p.id, level: b.rec.entity?.level ?? 3, cls: p.look === 'class' ? p.c : null }), off = hit ? 0.1 : 0.9, to = [feet[0] + Math.sin(a) * d + (Math.random() - 0.5) * off, feet[1] + 1.1 + (Math.random() - 0.5) * off, feet[2] + Math.cos(a) * d + (Math.random() - 0.5) * off]; b.mark = [feet[0] + Math.sin(a) * d, feet[2] + Math.cos(a) * d]; o.shoot?.([feet[0], feet[1] + 1.45, feet[2]], to); }
    else if (use === 'blade') o.swing?.(b.rec);
    else if (me < 9) o.say(`${p.name}: ${use === 'pray' ? t('dff.ai.prayer', 'Watch over us, and over those on the road.') : t('dff.ai.reading', '"...and so the tower fell." Hm. That is not how I heard it.')}`);
  }

  // ---- creatures
  function stand(/** @type {any} */ mod, /** @type {any} */ foe, /** @type {number[]|null} */ at, d = 8, i = 0) {
    const c = foe.c ? find(mod, 'creatures', foe.c) : null;
    return Promise.resolve(o.spawn(baseOf(mod, foe), at ?? ahead(d, (i % 2 ? 1 : -1) * i * 0.35), { ...(c?.lvl ? { level: c.lvl } : {}), ...(c ? { gender: c.g ? 'female' : 'male' } : {}) })).then((rec) => { if (rec && c) dress(mod, c, rec); return rec; }).catch(quiet);
  }
  const dressed = new Map();   // rec -> { c, mod }
  function dress(/** @type {any} */ mod, /** @type {any} */ c, /** @type {any} */ rec) {
    if (shaped.has(rec)) return;
    shaped.add(rec); shapeFoe(mod, c, rec); dressed.set(rec, c);
    if (c.act === 'calm' && rec.ai) { rec.ai.isHostile = false; rec.ai.hostile = false; }
  }
  /** A creature met where the mod lets it roam: one of the game's own of its kind becomes it, by its chance. */
  function roam() {
    const activeFoes = o.foes() ?? [];
    const activeSet = new Set(activeFoes);
    for (const f of activeFoes) {
      if (!f?.entity || f.dead || shaped.has(f) || f.companion || f.questBehaviour || f.entity.kitFoe) continue;
      for (const mod of mods) { const c = mod.creatures.find((/** @type {any} */ x) => x.wild > 0 && x.b === f.entity.mobileType); if (!c) continue; if (Math.random() * 100 < c.wild) dress(mod, c, f); break; }
      shaped.add(f);
    }
    for (const [rec, c] of dressed) { if (rec.dead || !activeSet.has(rec)) { if (rec.dead && c.gold > 0 && !rec.kitPaid) { rec.kitPaid = true; } dressed.delete(rec); } else if (c.tint && rec.batch) rec.batch.tint = c.tint;
      if (!rec.dead && activeSet.has(rec) && c.co < 4 && rec.ai && rec.entity?.maxHealth > 0 && runs({ co: c.co }, rec.entity.health / rec.entity.maxHealth)) { const f = o.feet(); if (f) { rec.ai.fleeFrom = [...f]; if (!(rec.ai.fleeLeft > 1)) rec.ai.fleeLeft = 4; } } }
  }

  // ---- dungeons
  function enter(/** @type {any} */ mod, /** @type {any} */ dg) {
    if (entering) return false;
    const go = () => {
      const block = blockOf(withPeople(mod, dg), (f) => baseOf(mod, f));
      entering = true;
      return Promise.resolve(o.enterDungeon({ dfLocation: locationOf(mod, dg, o.where()), blocksFile: blocksWith(o.blocks(), block) })).then((ok) => { if (!ok) o.say(t('dff.kit.noWay', 'The way into {name} is shut. Check it in the Creation Kit.', { name: dg.name })); }).catch((e) => { quiet(e); o.say(t('dff.kit.noWay', 'The way into {name} is shut. Check it in the Creation Kit.', { name: dg.name })); }).finally(() => { entering = false; });
    };
    if (o.mode() === 'dungeon') { o.say(t('dff.kit.leaveFirst', 'Leave this place first.')); return false; }
    go();
    return true;
  }
  /** The people who stand in a dungeon are its own flats. */
  const withPeople = (/** @type {any} */ mod, /** @type {any} */ dg) => ({ ...dg, objs: dg.objs.flatMap((/** @type {any} */ x) => { if (x.k !== 'p') return [x]; const p = find(mod, 'people', x.who); return p && !run.isGone(mod, p) ? [{ i: x.i, k: 'f', at: [x.at[0], x.at[1] + 0.95, x.at[2]], f: faceOf(p) }] : []; }) });
  function watchDungeon() {
    const d = o.dungeon(), k = d?.loc?.kit ?? null;
    if (inside && (!k || inside.ctx !== d.ctx)) { for (const fn of inside.off) { try { fn(); } catch { /* it went with its dungeon */ } } inside = null; }
    if (!k || inside) return;
    const mod = mods.find((m) => m.id === k.mod), dg = find(mod, 'dungeons', k.dungeon);
    if (!mod || !dg) return;
    const people = dg.objs.filter((/** @type {any} */ x) => x.k === 'p').map((/** @type {any} */ x) => ({ x, p: find(mod, 'people', x.who) })).filter((/** @type {any} */ y) => y.p);
    const targets = () => people.filter((/** @type {any} */ y) => !run.isGone(mod, y.p)).map(({ x, p }) => ({ key: `${SPOT_KEY}${p.id}`, aabb: { min: [x.at[0] - 0.45, x.at[1], x.at[2] - 0.45], max: [x.at[0] + 0.45, x.at[1] + 1.9, x.at[2] + 0.45] }, distance: 6, reach: 3.5 }));
    inside = { mod, dg, ctx: d.ctx, zones: dg.objs.filter((/** @type {any} */ x) => x.k === 'z'), on: new Set(), off: [] };
    if (d.ctx.addActivationTargets) inside.off.push(d.ctx.addActivationTargets(targets));
    if (d.ctx.addActivationNamer) inside.off.push(d.ctx.addActivationNamer((/** @type {string} */ key) => { const p = String(key).startsWith(SPOT_KEY) ? find(mod, 'people', String(key).slice(SPOT_KEY.length)) : null; return p ? { title: p.name } : null; }));
    const foes = new Map(dg.objs.filter((/** @type {any} */ x) => x.k === 'e' && x.foe.c).map((/** @type {any} */ x) => [KIT_POSITION + x.i, x.foe.c]));
    inside.foes = foes;
    fillChests(mod, dg, d.ctx);
    run.entered(mod, dg.id);
  }
  /** A made treasure pile holds what its maker put in it, over what the game rolled. */
  function fillChests(/** @type {any} */ mod, /** @type {any} */ dg, /** @type {any} */ ctx) {
    for (const x of dg.objs) if (x.k === 't' && x.g?.length) { const pile = o.pileNear(ctx, x.at); if (!pile) continue; for (const id of x.g) { const it = find(mod, 'items', id), made = it && makeItem(mod, it); if (made) (pile.items ??= []).push(made); } }
  }
  function tendDungeon() {
    if (!inside) return;
    const { mod, zones, on, foes, ctx } = inside, f = o.feet();
    for (const r of ctx.foes ?? []) { const id = foes.get(r.src?.loadID); if (id && !shaped.has(r)) { const c = find(mod, 'creatures', id); if (c) dress(mod, c, r); } }
    if (f) for (const z of zones) { const d = Math.hypot(f[0] - z.at[0], f[1] - z.at[1], f[2] - z.at[2]) <= z.rad; if (d && !on.has(z.i)) { on.add(z.i); run.touched(mod, z.v); } else if (!d) on.delete(z.i); }
  }

  const SELLS = /** @type {Record<string, number[]>} */ ({ weapon: [B.WeaponSmith, B.PawnShop], armor: [B.Armorer, B.PawnShop], thing: [B.GeneralStore, B.PawnShop, B.Alchemist, B.GemStore] });
  setKitSpells(() => mods.flatMap((m) => m.spells.filter((/** @type {any} */ s) => s.sold).map((/** @type {any} */ s) => makeSpell(m, s)).filter(Boolean)));

  // ---- what the Creator keeps for a mod, out in the world
  const noteMod = () => (only ? shelf().find((m) => m.id === only.id) : shelf().find((m) => m.on)) ?? null;
  /** The Creator window's own part: keep what stands here in the mod, and set where its people and doors stand. `near(r)` the pieces within r metres. */
  function toolBlocks(/** @type {any} */ c) {
    const row = o.on() && mods.length ? noteMod() : null;
    if (!row) return [];
    const edit = (/** @type {(m: any) => string|null} */ fn) => { const m = loadMod(row.id), word = m && fn(m); if (!m || !word) return; if (saveMod(m)) { reload(); c.say(word); } else c.say(t('dff.kit.noRoom', 'There is no room left on this device for the mod.')); };
    const all = c.near(60), stand = (/** @type {any[]} */ l, /** @type {string} */ key) => l.map((x) => c.act(x.name, () => { const spot = world.spotHere(); if (spot) edit((m) => { const y = find(m, key === 'at' ? 'people' : 'dungeons', x.id); if (!y) return null; y[key] = spot; spots.clear(); return t('dff.kit.standsHere', '{name} stands here now.', { name: x.name }); }); }));
    const mod = mods.find((m) => m.id === row.id);
    return [{ type: 'acts', wide: true, h: t('dff.kit.forMod', 'For your mod: {name}', { name: row.name }), items: all.length ? [c.act(t('dff.kit.keepBuild', 'Keep in my mod ({n} pieces)', { n: all.length }), () => edit((m) => { if (m.builds.length >= MOST.builds) return t('dff.kit.full', 'This mod holds as many as it can: {n}.', { n: MOST.builds }); m.builds.push(newThing('builds', t('dff.kit.buildN', 'Build {n}', { n: m.builds.length + 1 }), world.gather(all))); c.drop(all); return t('dff.kit.keptBuild', 'Kept. It stands here whenever this mod is on.'); }), 'main')] : [c.act(t('dff.kit.noBuild', 'Build something first to keep it in the mod'), () => {})] },
      ...(mod?.people.length ? [{ type: 'acts', wide: true, h: t('dff.kit.standHere', 'Set where I stand as the place of'), items: stand(mod.people.filter((/** @type {any} */ p) => p.at.k !== 'dun'), 'at') }] : []), ...(mod?.dungeons.length ? [{ type: 'acts', wide: true, h: t('dff.kit.doorHere', 'Set where I stand as the door of'), items: stand(mod.dungeons, 'door') }] : [])];
  }

  let dbgBar = /** @type {any} */ (null);
  reload();
  if (only && mods[0] && typeof document !== 'undefined') {
    const m0 = mods[0];
    dbgBar = createKitDebugBar({
      modName: m0.name,
      vars: () => (m0.vars ?? []).map((/** @type {any} */ v) => ({ id: v.id, name: v.name || v.id, value: run.state.v?.[`${m0.id}:${v.id}`] ?? v.n ?? 0 })),
      setVar: (id, val) => { (run.state.v ??= {})[`${m0.id}:${id}`] = val; dbgBar?.trace(`var ${id} = ${val}`); },
      quests: () => (m0.quests ?? []).map((/** @type {any} */ q) => ({ id: q.id, name: q.name || q.id, state: run.state.q?.[`${m0.id}:${q.id}`]?.x ?? 'fresh' })),
      onReturn: () => { try { globalThis.location.reload(); } catch { /* headless */ } },
    });
  }
  const world = {
    toolBlocks,
    /** The mods' street talk, for the townspeople's own mouths (systems/radiant/radiantTopics.js). */
    chatter: () => mods.flatMap((m) => m.chatter.filter((/** @type {any} */ c) => c.lines.filter(Boolean).length > 1 && run.all(m, c.if)).map((/** @type {any} */ c) => c.lines.filter(Boolean))),
    /** A shop's fresh shelf, with the mods' own goods among it. */
    shelve(/** @type {any[]} */ items, /** @type {number} */ type) { for (const m of mods) for (const it of m.items) if (it.sold && SELLS[it.sort]?.includes(type) && Math.random() < 0.6) { const x = makeItem(m, it); if (x) items.push(x); } },
    run, reload, pressed,
    /** A body of its own, pressed: `madekit:<mod>:<person>`. */
    pressBody(/** @type {string} */ key) { const [, mid, id] = String(key).split(':'), mod = mods.find((m) => m.id === mid), p = find(mod, 'people', id); if (p) { count(); run.talkTo(mod, p); } return !!p; },
    /** A person standing in a dungeon, pressed. */
    pressSpot(/** @type {string} */ key) { if (!inside || !String(key).startsWith(SPOT_KEY)) return false; const p = find(inside.mod, 'people', String(key).slice(SPOT_KEY.length)); if (p) { count(); run.talkTo(inside.mod, p); } return !!p; },
    killed(/** @type {any} */ e) { if (!mods.length || !e) return; if (e.kitGold > 0) { o.addGold(e.kitGold); e.kitGold = 0; } run.killed({ kit: e.kitFoe ?? null, b: e.mobileType }); },
    save: () => ({ ...run.state, spots: Object.fromEntries([...spots].slice(-400)) }), load: (/** @type {any} */ d) => { for (const b of bodies.values()) b.take?.(); bodies.clear(); dressed.clear(); if (inside?.on) inside.on.clear?.(); fed = ''; run.load(d); spots.clear(); for (const [k, n] of Object.entries(d?.spots ?? {})) if (Array.isArray(n) && n.length === 3 && n.every(Number.isFinite)) spots.set(k, /** @type {any} */ (n)); moved = true; }, fresh: emptyState, read: readState,
    /** Each frame the world runs, `dt` nought while it is paused. */
    frame(/** @type {number} */ dt) {
      if (!testDone && only?.creator && o.ready()) { testDone = true; o.openCreator?.(); }
      if (!mods.length || !o.feet()) return;
      watchDungeon();
      if (!(dt > 0)) return;
      slow += dt; feedAt -= dt;
      const town = o.mode() === 'exterior' ? o.town()?.key ?? '' : '';
      if (town !== stoodTown) { stoodTown = town; moved = true; }
      if (inside) tendDungeon();
      if (feedAt > 0 && !moved) return;
      feedAt = 1; moved = false;
      count(); feed(); tendBodies(); roam();
      if (!testDone && o.ready()) { testDone = true; const dg = only?.dungeon ? find(mods[0], 'dungeons', only.dungeon) : null; dbgBar?.trace(`Started test: ${mods[0].name}`); o.say(t('dff.kit.testing', 'Testing {name}. Quit to the main menu to go back to the Creation Kit.', { name: mods[0].name })); if (dg) enter(mods[0], dg); }
      if (o.ready()) run.tick();
    },
    testing: () => !!only, stopTest: () => setTest(null),
    inside: () => (inside ? { mod: inside.mod.id, dungeon: inside.dg.id } : null),
    /** What the player built with the Creator round them, as a build of a mod's. */
    gather(/** @type {any[]} */ pieces) { const px = o.pixel(); return { at: { k: 'map', p: [px.x, px.y], name: o.town()?.name ?? '' }, pieces: pieces.map((p) => ({ ...(p.f ? { f: p.f } : { m: p.m }), n: p.n, y: p.y, s: p.s, ...(p.k === 0 ? { k: 0 } : {}) })) }; },
    spotHere() { const W = creatorWorld(), px = o.pixel(), n = W?.own(ahead(2)); return n && px ? { k: 'map', p: [px.x, px.y], name: o.town()?.name ?? '', n } : null; },
  };
  return world;
}
