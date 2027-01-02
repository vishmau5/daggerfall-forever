// @ts-check
// THE STREET'S MIND (Daggerfall Ultimate): WHAT TOWNSPEOPLE DO ABOUT WHAT HAPPENS ROUND THEM. Their day is the living world's (dayPlan.js); this lays
// a will over it, for a moment, where something calls for one: rain sends those standing about to the nearest wall; the brave run to a fight in the
// street instead of from it; somebody shouts when a foe is behind the player; those near gather to thank whoever saved them, and round the fallen;
// a drawn blade is given room; and one who has cause brings the player something. livingTown.js asks (`o.mind`), walks them there, and
// gives each back to their day where they stand.
//
// All of it is this player's own street and moves no plan, so nobody else's town changes for it.
import { t } from '../textManager.js';
import { lwSeed, textSeed } from './seed.js';

export const MIND = Object.freeze({ tick: 0.5, eaves: 34, off: 0.75, brave: 3, rally: 24, most: 3, cheer: 16, crowd: 6, ring: 3.2, near: 26, mourn: 20, mourners: 4, wary: 5, warn: 15, warnRest: 25, gift: 2.3, reach: 45 });
const dist = (/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) => Math.hypot(ax - bx, az - bz);
const WET = /rain|storm|thunder/i;
/** One in so many of them runs to a fight. The road's armed always do, never a child or the old. */
export const isBrave = (/** @type {any} */ res) => !!res && !res.guard && !res.child && (res.cls != null || lwSeed(textSeed(String(res.id)), 0x62726176) % MIND.brave === 0);
/** Where one shelters: by a door, out of the way of it. */
export function eavesOf(/** @type {Iterable<any>} */ doors, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ seed) {
  let best = null, b = MIND.eaves;
  for (const d of doors) { if (!Number.isFinite(d?.x)) continue; const r = dist(d.x, d.z, x, z); if (r < b) { b = r; best = d; } }
  if (!best) return null;
  const yaw = best.yaw ?? 0, side = ((seed % 4) - 1.5) * 1.1 + ((seed >>> 3) % 2 ? 0.35 : -0.35), s = Math.sin(yaw), c = Math.cos(yaw);
  return { x: best.x + s * MIND.off + c * side, z: best.z + c * MIND.off - s * side, yaw };
}
/** Whether `foe` stands behind one at `at` looking along `yaw`. */
export const behind = (/** @type {number[]} */ at, /** @type {number} */ yaw, /** @type {number[]} */ foe) => (foe[0] - at[0]) * Math.sin(yaw) + (foe[1] - at[1]) * Math.cos(yaw) < 0;

/** What one says who was touched on a point (MERIDIAN TOUCH, combat/mysticArtsRig.js). */
export function touchWords(/** @type {string} */ kind) {
  if (kind === 'immobilize') return t('dff.mind.held', 'I... cannot... move!');
  return kind === 'calm-seal' ? t('dff.mind.laugh', 'Ha! Ha ha! Stop, stop, I cannot breathe!') : t('dff.mind.itch', 'Fleas? No, ants! They are all over me!');
}
const TOUCHED = Object.freeze({ immobilize: 7, 'calm-seal': 5, 'vital-break': 5 });

/**
 * `weather()`; `armed()` the player's blade is out; `yaw()` where they look; `title()` how the street calls them; `won()` how many foes have fallen by the player's hand;
 * `bodies(town)` the fallen of the town in its frame [[x, z, name]]; `rally(row, town)` stands one as a fighter, true if it may; `fighters()` how many of the street stand so;
 * `liked(town)` what the town thinks of the player (-100..100); `gift(res, town)` hands something over and says its name, or null; `on()`.
 * @param {any} d
 */
export function createStreetMind(d) {
  const rnd = d.rnd ?? Math.random, towns = /** @type {WeakMap<any, any>} */ (new WeakMap());
  const say = (/** @type {any} */ m, /** @type {any} */ row, /** @type {string} */ text, loud = false, s = 3.6) => { m.lines = m.lines.filter((/** @type {any} */ l) => l.person !== row.person); m.lines.push({ person: row.person, text, until: m.now + s, kind: loud ? 'shout' : 'talk' }); };
  const pick = (/** @type {string[]} */ l) => l[Math.floor(rnd() * l.length)];

  /** What stands before the street this moment, thought over twice a second. */
  function think(/** @type {any} */ town, /** @type {any} */ m) {
    const me = town._lastPlayer, dangers = (town.o.dangers?.() ?? []).filter((/** @type {any} */ x) => me && dist(x[0], x[1], me[0], me[2]) < MIND.reach), rows = town.pool.filter((/** @type {any} */ r) => r.active && r.visible && r.res);
    const near = (/** @type {any} */ r) => dist(r.person.pos[0], r.person.pos[2], me[0], me[2]);
    m.lines = m.lines.filter((/** @type {any} */ l) => l.until > m.now); m.want.clear();
    if (!me) return;
    const foe = dangers.reduce((/** @type {any} */ a, /** @type {any} */ x) => (!a || dist(x[0], x[1], me[0], me[2]) < dist(a[0], a[1], me[0], me[2]) ? x : a), null);
    if (foe) {
      m.fought = m.now; m.cheer = 0;
      if (m.now > m.warnAt && dist(foe[0], foe[1], me[0], me[2]) < MIND.warn && behind([me[0], me[2]], d.yaw(), foe)) {
        const r = rows.filter((/** @type {any} */ x) => near(x) < MIND.near).sort((/** @type {any} */ a, /** @type {any} */ b) => near(a) - near(b))[0];
        if (r) { m.warnAt = m.now + MIND.warnRest; say(m, r, pick([t('dff.mind.behind', 'Behind you!'), t('dff.mind.look', 'Look out! Behind you!'), t('dff.mind.turn', 'Turn round, quick!')]), true, 2.6); }
      }
      let room = MIND.most - d.fighters();
      for (const r of rows) {
        if (room <= 0) break;
        if (!isBrave(r.res) || m.rallied.has(r.res.id) || !dangers.some((/** @type {any} */ x) => dist(x[0], x[1], r.person.pos[0], r.person.pos[2]) < MIND.rally)) continue;
        m.rallied.add(r.res.id);
        if (d.rally(r, town)) { room--; }
      }
      return;
    }
    if (m.fought && m.now - m.fought > 1.5) { if (m.now - m.fought < 20 && d.won() > m.won && rows.some((/** @type {any} */ r) => near(r) < MIND.near)) { m.cheer = m.now + MIND.cheer; m.said = 0; m.crowd = null; } m.fought = 0; m.rallied.clear(); }
    if (!m.fought) m.won = d.won();
    const free = rows.filter((/** @type {any} */ r) => !r.flee && !r.res.guard && !town._inStir?.has(r.res.id));
    // thanks
    if (m.cheer > m.now) {
      m.crowd ??= rows.filter((/** @type {any} */ r) => !r.res.guard).filter((/** @type {any} */ r) => near(r) < MIND.near).sort((/** @type {any} */ a, /** @type {any} */ b) => near(a) - near(b)).slice(0, MIND.crowd).map((/** @type {any} */ r) => r.res.id);
      m.crowd.forEach((/** @type {string} */ id, /** @type {number} */ i) => {
        const r = rows.find((/** @type {any} */ x) => x.res.id === id); if (!r) return;
        const a = (i / m.crowd.length) * Math.PI * 2 + 0.6;
        m.want.set(id, { x: me[0] + Math.sin(a) * MIND.ring, z: me[2] + Math.cos(a) * MIND.ring, look: [me[0], me[2]], run: true });
        if (m.said <= i && near(r) < MIND.ring + 2 && m.now > (m.sayAt ?? 0)) { m.said = i + 1; m.sayAt = m.now + 2.2; say(m, r, pick([t('dff.mind.thanks', 'You saved us!'), t('dff.mind.thanks2', 'Bless you, {name}!', { name: d.title() }), t('dff.mind.thanks3', 'I thought we were dead.'), t('dff.mind.thanks4', 'Did you see that? One blow!'), t('dff.mind.thanks5', 'The drinks are on me tonight.')])); }
      });
      return;
    }
    // the fallen
    const down = (d.bodies(town) ?? []).find((/** @type {any} */ b) => !m.mourned.has(b[2]) && dist(b[0], b[1], me[0], me[2]) < 60);
    if (down) { m.mourned.add(down[2]); m.grave = { at: down, until: m.now + MIND.mourn, by: free.filter((/** @type {any} */ r) => dist(r.person.pos[0], r.person.pos[2], down[0], down[1]) < MIND.near).slice(0, MIND.mourners).map((/** @type {any} */ r) => r.res.id), said: 0 }; }
    if (m.grave?.until > m.now) m.grave.by.forEach((/** @type {string} */ id, /** @type {number} */ i) => {
      const [x, z] = m.grave.at, a = i * 1.7 + 0.4, r = rows.find((/** @type {any} */ y) => y.res.id === id); if (!r) return;
      m.want.set(id, { x: x + Math.sin(a) * 1.9, z: z + Math.cos(a) * 1.9, look: [x, z], run: true });
      if (m.grave.said <= i && dist(r.person.pos[0], r.person.pos[2], x, z) < 3 && m.now > (m.sayAt ?? 0)) { m.grave.said = i + 1; m.sayAt = m.now + 3; say(m, r, pick([t('dff.mind.mourn', 'No... not {name}.', { name: String(m.grave.at[2]).split(' ')[0] }), t('dff.mind.mourn2', 'Somebody fetch the watch!'), t('dff.mind.mourn3', 'Who would do this?'), t('dff.mind.mourn4', 'Cover the face. Give them that.')])); }
    });
    // THE TOWN'S COIN: one who goes hungry asks, now and then
    if (d.plea && m.now > (m.pleaAt ?? 0)) {
      const r = free.find((/** @type {any} */ x) => near(x) < 7 && d.plea(x.res, town)), said = r ? d.plea(r.res, town) : null;
      m.pleaAt = m.now + (said ? 45 : 4);
      if (said) say(m, r, said, false, 4);
    }
    // one with cause brings something, once a day
    const day = Math.floor((town._now ?? 0) / 1440);
    if (m.gift && !m.gift.done) {
      const r = rows.find((/** @type {any} */ x) => x.res.id === m.gift.id);
      if (!r || m.now > m.gift.until) m.gift = null;
      else if (near(r) < MIND.gift) { m.gift.done = true; const what = d.gift(r.res, town); if (what) say(m, r, t('dff.mind.gift', 'Here. {item}, for all you did for us.', { item: what }), false, 5); }
      else m.want.set(m.gift.id, { x: me[0], z: me[2], look: [me[0], me[2]], run: false, stop: 1.7 });
    } else if (m.giftDay !== day && !d.armed() && d.liked(town) >= 40) {
      const r = free.filter((/** @type {any} */ x) => near(x) < 18 && near(x) > 3).sort((/** @type {any} */ a, /** @type {any} */ b) => near(a) - near(b))[0];
      if (r) { m.giftDay = day; if (rnd() < 0.6) m.gift = { id: r.res.id, until: m.now + 25 }; }
    }
    // rain, and a blade in the hand
    const wet = WET.test(String(d.weather() ?? '')), armed = d.armed() && d.liked(town) < 40;
    for (const r of free) {
      if (m.want.has(r.res.id)) continue;
      const p = r.person;
      if (armed && near(r) < MIND.wary) {
        const a = Math.atan2(p.pos[0] - me[0], p.pos[2] - me[2]);
        m.want.set(r.res.id, { x: me[0] + Math.sin(a) * (MIND.wary + 1.5), z: me[2] + Math.cos(a) * (MIND.wary + 1.5), look: [me[0], me[2]], run: false });
        if (m.now > m.easyAt) { m.easyAt = m.now + 40; say(m, r, pick([t('dff.mind.easy', 'Easy, now. No need for that.'), t('dff.mind.easy2', 'I want no trouble.'), t('dff.mind.easy3', 'Put it away, friend.')])); }
        continue;
      }
      if (!wet || (p.moving && !m.dry.has(r.res.id))) { m.dry.delete(r.res.id); continue; }
      let at = m.dry.get(r.res.id);
      if (at === undefined) { at = town.entryOf?.(r.res, town._now)?.e?.kind === 'walk' ? null : eavesOf(town.places.doors.values(), p.pos[0], p.pos[2], lwSeed(textSeed(String(r.res.id)), 7)); m.dry.set(r.res.id, at); if (at && m.now > m.rainAt) { m.rainAt = m.now + 60; say(m, r, pick([t('dff.mind.rain', 'Under here, before we drown.'), t('dff.mind.rain2', 'Rain again. My knees knew it.'), t('dff.mind.rain3', 'Quick, under the eaves!')])); } }
      if (at && town.entryOf?.(r.res, town._now)?.e?.kind !== 'walk') m.want.set(r.res.id, { x: at.x, z: at.z, yaw: at.yaw, run: true }); else m.dry.set(r.res.id, null);
    }
    if (!wet && m.dry.size) m.dry.clear();
    d.radiant?.think(town, m, free, rows, (/** @type {any} */ r, /** @type {string} */ text, loud = false, secs = 3.6) => say(m, r, text, loud, secs));   // RADIANT MINDS (systems/radiant/radiantStreet.js)
    d.immersion?.think(town, m, free, rows, (/** @type {any} */ r, /** @type {string} */ text, loud = false, secs = 3.6) => say(m, r, text, loud, secs));   // LIVING TOWN IMMERSION
    if (d.atmosphere) {
      let nearGuards = 0;
      for (let i = 0; i < rows.length; i++) {
        if (rows[i].res?.guard && near(rows[i]) < 14) nearGuards++;
      }
      d.atmosphere.update({
        nowS: m.now,
        crowdCount: rows.length,
        nearGuards,
        inTavern: !!d.inTavern?.(),
        hour: (((town._now ?? 720) % 1440) / 60),
        storm: wet,
      });
    }
  }

  /** livingTown.js asks, each frame, of each one on the street: where they would rather be, or null. */
  function will(/** @type {any} */ row, /** @type {any} */ town, /** @type {number} */ dt) {
    if (!d.on()) return null;
    let m = towns.get(town);
    if (!m) towns.set(town, m = { now: 0, at: -1, think: 0, want: new Map(), lines: [], rallied: new Set(), mourned: new Set(), dry: new Map(), fought: 0, cheer: 0, won: d.won(), warnAt: 0, easyAt: 0, rainAt: 0, giftDay: -1 });
    if (town._realNow !== m.at) { m.at = town._realNow; m.now += dt; if (m.now >= m.think) { m.think = m.now + MIND.tick; think(town, m); } }
    const h = m.held?.get(row.res.id);   // MERIDIAN TOUCH: held where they stand, or beside themselves
    if (h) { if (m.now < h.until) return { x: h.x, z: h.z, yaw: h.kind === 'immobilize' ? h.yaw : h.yaw + Math.sin(m.now * 11) * 0.5, run: false }; m.held.delete(row.res.id); }
    return m.want.get(row.res.id) ?? null;
  }
  /** One of the street touched on a point: held a while, laughing or scratching. Their words are over their head, so the answer is empty; null for a body the living world does not walk. */
  function touched(/** @type {any} */ person, /** @type {string} */ kind) {
    const town = person?.living?.town, id = person?.living?.res?.id, m = town && towns.get(town), row = m && id != null ? town.pool.find((/** @type {any} */ r) => r.active && r.person === person) : null;
    if (!row || !d.on()) return null;
    (m.held ??= new Map()).set(id, { kind, x: person.pos[0], z: person.pos[2], yaw: person.facingYaw ?? person.yaw ?? 0, until: m.now + (/** @type {any} */ (TOUCHED)[kind] ?? 5) });
    say(m, row, touchWords(kind), true, 4.5);
    return '';
  }
  return { will, touched, lines: (/** @type {any} */ town) => (d.on() ? towns.get(town)?.lines ?? [] : []), of: (/** @type {any} */ town) => towns.get(town) ?? null };
}
