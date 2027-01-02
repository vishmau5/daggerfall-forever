// @ts-check
// RADIANT MINDS, IN THE STREET (Daggerfall Ultimate): packages laid over a townsperson's day (livingWorld/streetMind.js leads them, this says
// where). One with time and a bow finds a place to shoot, sets up a mark and looses arrows at it as well as they truly can; one who is
// hungry, penniless and crooked takes bread, and is shouted after if an honest neighbour sees; one who saw a crime runs to the watch, or
// looks away; two who stand near each other fall to talking of what is going on; and one who cannot abide the player says so, or draws.
// Only this player's own street: it moves no plan and tells nobody.
import { traitsOf, steals, reports, draws, aimOf } from './radiantLaw.js';
import { lwSeed, textSeed } from '../livingWorld/seed.js';
import { isBrave } from '../livingWorld/streetMind.js';
import { t } from '../textManager.js';

export const RADIANT = Object.freeze({ marks: 2, lane: [8, 13], shots: 9, every: 3.2, rest: 70, chatRest: 26, chatNear: 4.5, seen: 11, loaf: 1.8, sour: 45, witness: 30, look: 55 });
const dist = (/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) => Math.hypot(ax - bx, az - bz);

/**
 * `hour()`; `dark()`; `lane(town, a, b)` nothing stands between two points of the town's frame; `shoot(town, from, to)` an arrow drawn flying; `marks(town, list)` the marks standing now [[x, z, yaw]];
 * `purse(res, town)` { coin, food, hunger } or null; `fed(res, town)` they ate; `food(town)` the doors where bread is sold; `liking(res, town)` -100..100; `provoke(row, town)` they draw on the player;
 * `crimes()` how many crimes of the player's were seen; `topics(town)` [[line, answer, answer...]]; `known(res, town)` a proven thief; `on()`.
 * @param {any} d
 */
export function createRadiantStreet(d) {
  const rnd = d.rnd ?? Math.random, towns = /** @type {WeakMap<any, any>} */ (new WeakMap()), minds = /** @type {Map<string, any>} */ (new Map());
  const pick = (/** @type {any[]} */ l) => l[Math.floor(rnd() * l.length) % l.length];
  const mindOf = (/** @type {any} */ res, /** @type {any} */ town) => { const k = String(res.id); let ai = minds.get(k); if (!ai) { if (minds.size > 900) minds.clear(); minds.set(k, ai = traitsOf(res, { brave: isBrave(res), thief: !!d.known?.(res, town) })); } return ai; };

  /** Half a second of the street's thought. `m` the street mind's own (its `want` is where each is led), `free` who has nothing more pressing. */
  function think(/** @type {any} */ town, /** @type {any} */ m, /** @type {any[]} */ free, /** @type {any[]} */ rows, /** @type {(row: any, text: string, loud?: boolean, s?: number) => void} */ say) {
    if (!d.on()) { if (towns.get(town)?.marks.length) { towns.get(town).marks = []; d.marks(town, []); } return; }
    let s = towns.get(town);
    if (!s) towns.set(town, s = { marks: [], nextMark: m.now + 6, thief: null, nextThief: m.now + 40, tell: null, crimes: d.crimes?.() ?? 0, chat: null, nextChat: m.now + 9, sour: new Set(), drawn: new Set(), last: -1 });
    const me = town._lastPlayer, day = Math.floor((town._now ?? 0) / 1440), at = (/** @type {any} */ r) => [r.person.pos[0], r.person.pos[2]], find = (/** @type {string} */ id) => rows.find((/** @type {any} */ r) => r.res.id === id);
    if (!me) return;
    const near = (/** @type {any} */ r) => dist(...at(r), me[0], me[2]), lead = (/** @type {any} */ r, /** @type {any} */ w) => m.want.set(r.res.id, w), busy = (/** @type {any} */ r) => m.want.has(r.res.id);
    const calm = free.filter((/** @type {any} */ r) => !busy(r));

    // ---- a crime was seen: the honest run for the watch, the crooked have seen nothing
    const crimes = d.crimes?.() ?? 0;
    if (crimes > s.crimes) {
      const saw = calm.filter((/** @type {any} */ r) => near(r) < RADIANT.witness && !r.res.child).sort((/** @type {any} */ a, /** @type {any} */ b) => near(a) - near(b)), honest = saw.find((/** @type {any} */ r) => reports(mindOf(r.res, town))), other = saw.find((/** @type {any} */ r) => !reports(mindOf(r.res, town)));
      if (honest) { s.tell = { id: honest.res.id, until: m.now + 22 }; say(honest, pick([t('dff.ai.tell1', 'I saw that! Guards!'), t('dff.ai.tell2', 'Murder! Somebody fetch the watch!'), t('dff.ai.tell3', 'You there! I know your face!')]), true); }
      if (other) say(other, pick([t('dff.ai.blind1', 'I saw nothing. Nothing at all.'), t('dff.ai.blind2', 'None of my business.')]));
    }
    s.crimes = crimes;
    if (s.tell) {
      const r = find(s.tell.id), g = r && rows.filter((/** @type {any} */ x) => x.res.guard).sort((/** @type {any} */ a, /** @type {any} */ b) => dist(...at(a), ...at(r)) - dist(...at(b), ...at(r)))[0];
      if (!r || m.now > s.tell.until) { if (r) r.person.witnessing = false; s.tell = null; }
      else if (g && dist(...at(g), ...at(r)) < 2.4) { r.person.witnessing = false; say(r, t('dff.ai.told', 'That way! It was them, I swear it.'), true); s.tell = null; d.witnessReported?.(r, town); }
      else { r.person.witnessing = true; const [x, z] = at(r), a = Math.atan2(x - me[0], z - me[2]); lead(r, g ? { x: at(g)[0], z: at(g)[1], look: at(g), run: true, stop: 1.8 } : { x: x + Math.sin(a) * 14, z: z + Math.cos(a) * 14, look: [me[0], me[2]], run: true }); }
    }

    // ---- marksmen: each with a mark of their own, while the light holds
    const light = d.hour() >= 7 && d.hour() < 19 && !d.dark?.(), had = s.marks.length;
    s.marks = s.marks.filter((/** @type {any} */ k) => {
      const r = find(k.id);
      if (!r || r.flee || !light || (busy(r) && !k.mine) || m.now > k.until || near(r) > RADIANT.look + 20) { if (r && k.shot >= RADIANT.shots) say(r, k.hits >= RADIANT.shots * 0.7 ? t('dff.ai.bowGood', 'Not one wasted. Well, nearly.') : t('dff.ai.bowBad', 'The wind. It was the wind.')); return false; }
      const [x, z] = at(r);
      lead(r, { x: k.stand[0], z: k.stand[1], look: k.mark, run: false });
      if (dist(x, z, ...k.stand) < 0.9 && m.now > k.next) {
        if (k.shot >= RADIANT.shots) { k.until = 0; return true; }
        k.next = m.now + RADIANT.every * (0.8 + rnd() * 0.5); k.shot++;
        const hit = rnd() * 100 < k.aim, a = rnd() * Math.PI * 2, off = hit ? rnd() * 0.22 : 0.55 + rnd() * 0.7;
        if (hit) k.hits++;
        d.shoot(town, [x, r.person.pos[1] + 1.45, z], [k.mark[0] + Math.sin(a) * off, r.person.pos[1] + 1.05 + Math.cos(a) * off * 0.6, k.mark[1] + Math.cos(a) * off]);
        if (near(r) < 18 && rnd() < 0.25) say(r, hit ? pick([t('dff.ai.bow1', 'Dead centre.'), t('dff.ai.bow2', 'There. Breathe, then loose.')]) : pick([t('dff.ai.bow3', 'Wide again.'), t('dff.ai.bow4', 'Curse this string.')]));
      }
      return true;
    });
    if (light && s.marks.length < RADIANT.marks && m.now > s.nextMark) {
      s.nextMark = m.now + 11;
      const keen = calm.filter((/** @type {any} */ r) => !busy(r) && !r.res.child && !r.person.moving && near(r) < RADIANT.look && (r.res.cls != null || isBrave(r.res)) && mindOf(r.res, town).en > 35 && lwSeed(textSeed(String(r.res.id)), day, 0x626f77) % 3 === 0 && !s.marks.some((/** @type {any} */ k) => k.id === r.res.id) && (s.rest?.get(r.res.id) ?? 0) < m.now);
      for (const r of keen.slice(0, 3)) {
        const [x, z] = at(r); let got = null;
        for (let i = 0; i < 10 && !got; i++) { const a = ((lwSeed(textSeed(String(r.res.id)), day) % 360) * Math.PI) / 180 + i * 0.63, n = RADIANT.lane[0] + ((i * 7) % 6), to = [x + Math.sin(a) * n, z + Math.cos(a) * n]; if (rows.every((/** @type {any} */ q) => q === r || offLine([x, z], to, at(q)) > 1.3) && offLine([x, z], to, [me[0], me[2]]) > 2 && d.lane(town, [x, z], to)) got = { to, a }; }
        if (!got) continue;
        (s.rest ??= new Map()).set(r.res.id, m.now + RADIANT.rest * 4);
        s.marks.push({ id: r.res.id, mine: true, stand: [x, z], mark: got.to, yaw: got.a + Math.PI, aim: aimOf(r.res), shot: 0, hits: 0, next: m.now + 3, until: m.now + RADIANT.rest });
        say(r, pick([t('dff.ai.bowGo', 'Time I kept my eye in.'), t('dff.ai.bowGo2', 'Stand clear of the mark!')]));
        break;
      }
    }
    if (s.marks.length !== had || s.marks.some((/** @type {any} */ k) => !k.told)) { for (const k of s.marks) k.told = true; d.marks(town, s.marks.map((/** @type {any} */ k) => [k.mark[0], k.mark[1], k.yaw])); }

    // ---- hungry, penniless, and no great scruples
    if (!s.thief && m.now > s.nextThief) {
      s.nextThief = m.now + 15;
      const r = calm.find((/** @type {any} */ x) => !busy(x) && !x.res.child && !x.res.guard && near(x) < RADIANT.look && steals(mindOf(x.res, town), d.purse?.(x.res, town)));
      const door = r && (d.food?.(town) ?? []).map((/** @type {any} */ q) => [q.x + Math.sin(q.yaw ?? 0) * 1.2, q.z + Math.cos(q.yaw ?? 0) * 1.2]).sort((/** @type {number[]} */ a, /** @type {number[]} */ b) => dist(a[0], a[1], ...at(r)) - dist(b[0], b[1], ...at(r)))[0];
      if (door && dist(door[0], door[1], ...at(r)) < 70) s.thief = { id: r.res.id, door, until: m.now + 60, took: 0 };
    }
    if (s.thief) {
      const k = s.thief, r = find(k.id);
      if (!r || m.now > k.until) { s.thief = null; s.nextThief = m.now + 90; }
      else if (k.run) lead(r, { x: k.run[0], z: k.run[1], look: k.run, run: true });
      else {
        lead(r, { x: k.door[0], z: k.door[1], look: k.door, run: false });
        if (dist(...at(r), k.door[0], k.door[1]) < 1.2 && !k.took) k.took = m.now + RADIANT.loaf;
        if (k.took && m.now > k.took) {
          const [x, z] = at(r), saw = rows.filter((/** @type {any} */ q) => q !== r && !q.res.child && dist(...at(q), x, z) < RADIANT.seen && reports(mindOf(q.res, town)))[0], a = rnd() * Math.PI * 2;
          d.fed?.(r.res, town);
          if (saw) { say(saw, pick([t('dff.ai.thief1', 'Thief! That one took a loaf!'), t('dff.ai.thief2', 'Hey! You have not paid for that!')]), true); k.run = [x + Math.sin(a) * 30, z + Math.cos(a) * 30]; k.until = m.now + 9; } else { if (near(r) < 12) say(r, t('dff.ai.thief3', 'Nobody saw. Nobody ever does.')); s.thief = null; s.nextThief = m.now + 90; }
        }
      }
    }

    // ---- one who cannot abide the player
    for (const r of calm) {
      if (near(r) > 7 || busy(r) || s.drawn.has(r.res.id)) continue;
      const ai = mindOf(r.res, town), like = d.liking?.(r.res, town) ?? 0;
      if (like > -20) continue;
      if (draws(ai, like) && !r.res.child && ai.co > 0) { s.drawn.add(r.res.id); if (d.provoke?.(r, town)) { say(r, pick([t('dff.ai.draw1', 'You! I have waited for this.'), t('dff.ai.draw2', 'You have some nerve, showing your face here.')]), true); break; } }
      else if (!s.sour.has(r.res.id) && m.now > (s.sourAt ?? 0)) { s.sour.add(r.res.id); s.sourAt = m.now + RADIANT.sour; say(r, ai.co < 2 ? t('dff.ai.sour1', 'Oh no. Not that one.') : t('dff.ai.sour2', 'Keep walking. Nobody wants you here.')); }
    }

    // ---- talk nobody wrote a part for: one says something, one near answers, on and on by itself
    if (s.chat) {
      const c = s.chat, a = find(c.who[c.i % 2]), b = find(c.who[(c.i + 1) % 2]);
      if (!a || !b || a.flee || b.flee || dist(...at(a), ...at(b)) > RADIANT.chatNear + 2) s.chat = null;
      else { if (!busy(a)) lead(a, { x: at(a)[0], z: at(a)[1], look: at(b), run: false }); if (!busy(b)) lead(b, { x: at(b)[0], z: at(b)[1], look: at(a), run: false });
        if (m.now > c.next) { const line = c.lines[c.i]; if (line == null) s.chat = null; else { say(a, line, false, 4); c.i++; c.next = m.now + 3.9; } } }
    } else if (m.now > s.nextChat) {
      s.nextChat = m.now + 5;
      const l = d.topics?.(town) ?? [], still = calm.filter((/** @type {any} */ r) => !busy(r) && !r.person.moving && !r.res.guard && near(r) < 16);
      for (const a of l.length ? still : []) {
        const b = still.find((/** @type {any} */ x) => x !== a && dist(...at(x), ...at(a)) < RADIANT.chatNear);
        if (!b) continue;
        let n = Math.floor(rnd() * l.length); if (n === s.last) n = (n + 1) % l.length; s.last = n;
        s.chat = { who: [a.res.id, b.res.id], lines: l[n], i: 0, next: m.now }; s.nextChat = m.now + RADIANT.chatRest; break;
      }
    }
  }
  /** Active interceptable crime witness in `town`, or null. */
  function activeWitness(/** @type {any} */ town) {
    const s = towns.get(town);
    return s?.tell ? { id: s.tell.id, until: s.tell.until } : null;
  }
  /** Intercept and silence the active witness before they reach a guard. */
  function stopWitness(/** @type {any} */ town, /** @type {string} */ id) {
    const s = towns.get(town);
    if (!s?.tell || (id && s.tell.id !== id)) return false;
    s.tell = null;
    return true;
  }
  /** Manually trigger a witness run (e.g. from a street holdup seen by a bystander). */
  function triggerWitness(/** @type {any} */ town, /** @type {string} */ witnessId, /** @type {number} */ nowS = 0) {
    const s = towns.get(town);
    if (!s || !witnessId) return false;
    s.tell = { id: witnessId, until: nowS + 22 };
    return true;
  }
  return { think, mindOf, activeWitness, stopWitness, triggerWitness, of: (/** @type {any} */ town) => towns.get(town) ?? null };
}
/** How far point `p` is from the line `a`-`b`. */
export function offLine(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ p) {
  const dx = b[0] - a[0], dz = b[1] - a[1], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return dist(a[0] + dx * k, a[1] + dz * k, p[0], p[1]);
}
