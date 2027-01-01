// @ts-check
// TOWN POLITICS, A SIEGE CARRIED OUT (Daggerfall Ultimate): the soldiers who come gather out of bowshot, march by the side their plan chose, and go in by it -
// a ram at the gate, a tunnel under the wall, a ladder, fire, or bare hands - round the traps they know. Beaten back, they think again. siegePlan.js makes
// the plan, siegeLaw.js holds the prices and the strengths, scenes/siegeHost.js stands and draws all of it.
import { t } from '../textManager.js';
import { isFort, isTrap } from './siegeLaw.js';
import { BURN_S, HACK, LADDER_S, RAM, crosses, planSiege, secondsOf, sidestep } from './siegePlan.js';
import { wayWords } from './townHome.js';

export const GATHER_S = 14, THINK_S = 0.25;
const flat = (/** @type {any} */ p) => (p.length === 3 ? [p[0], p[2]] : p), away = (/** @type {any} */ a, /** @type {any} */ b) => { const p = flat(a), q = flat(b); return Math.hypot(p[0] - q[0], p[1] - q[1]); };
const WAY = (/** @type {string} */ w) => /** @type {any} */ ({ open: t('dff.sj.wOpen', 'They mean to walk in where nothing stands.'), ram: t('dff.sj.wRam', 'They are bringing a ram.'), dig: t('dff.sj.wDig', 'They carry picks and shovels: they mean to dig.'), ladder: t('dff.sj.wLadder', 'They carry a ladder.'), burn: t('dff.sj.wBurn', 'They carry torches and pitch.'), storm: t('dff.sj.wStorm', 'They mean to hack their way in.') })[w] ?? '';
const WHY = (/** @type {string} */ w) => /** @type {any} */ ({ guns: t('dff.sj.yGuns', 'They keep away from the side your engines watch.'), gap: t('dff.sj.yGap', 'They have seen the gap in your walls.'), traps: t('dff.sj.yTraps', 'They know where some of your traps lie.'), wet: t('dff.sj.yWet', 'The ground is too wet to dig.') })[w] ?? '';

/**
 * `posts()` what stands [{ key, i, e, m, at: [x, y, z], yaw, hp }]; `foes()` the bodies of the other side who live; `men()` all who are left of them; `heart()` [x, y, z] what they are after; `feet()` the player's;
 * `floor(x, z, y)`; `hit(key, n)` harm to what stands; `rules()`, `lore()`, `soil()`, `night()`; `ok(x, z)` whether a camp may stand there; `learn({ t, w })`; `say(text)`; `fx(name, at, o)`; `seed`.
 * @param {any} o
 */
export function createSiege(o) {
  let clock = 0, next = 0, phase = 'camp', since = 0, plan = /** @type {any} */ (null), not = /** @type {any[]} */ ([]), lost = 0, had = new Set(), changes = 0, work = 0, wrote = false;
  let ram = /** @type {any} */ (null), ladder = /** @type {any} */ (null), mound = /** @type {any} */ (null), fires = /** @type {any[]} */ ([]);
  const rules = o.rules(), posts = () => o.posts().map((/** @type {any} */ p) => ({ ...p, y: p.at[1], at: flat(p.at) })), find = (/** @type {string} */ key) => posts().find((/** @type {any} */ p) => p.key === key) ?? null;
  const at3 = (/** @type {number[]} */ p, y = NaN) => { const h = o.floor(p[0], p[1], Number.isFinite(y) ? y : o.heart()[1]); return [p[0], Number.isFinite(h) ? h : o.heart()[1], p[1]]; };
  const toward = () => { const h = flat(o.heart()), a = plan.wall ? plan.wall.at : h, dx = a[0] - plan.camp[0], dz = a[1] - plan.camp[1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };

  function decide(first = false) {
    const h = flat(o.heart()), way = planSiege({ posts: posts(), heart: h, rules, lore: o.lore(), men: Math.max(o.men(), o.foes().length), night: o.night?.(), soil: o.soil?.() ?? null, seed: (o.seed ?? 1) + changes * 31, not, ok: o.ok ?? null });
    plan = way; phase = 'camp'; since = clock; lost = 0; work = 0; ram = null; ladder = null; mound = null; wrote = false;
    if (way.way === 'ram') ram = { at: [...way.camp], hp: RAM.hp, hitAt: 0, yaw: 0 };
    const f = o.feet(), w = f ? wayWords(way.camp[0] - f[0], way.camp[1] - f[2]) : null;
    if (w) o.say([first ? t('dff.sj.gather', 'They gather {m} metres to the {dir}.', w) : t('dff.sj.again', 'They pull back, and gather again {m} metres to the {dir}.', w), WAY(way.way), ...(rules.wits ? way.why.map(WHY) : [])].filter(Boolean).join(' '));
  }
  /** How a way in went, told once: the next army hears of it. */
  function tale(/** @type {boolean} */ won) { if (wrote || !plan) return; wrote = true; o.learn({ w: [plan.way, won] }); }
  const lead = (/** @type {any} */ f, /** @type {number[]} */ to, /** @type {any} */ more = {}) => {
    const p = flat(f.ai.feet), traps = plan.shy.length ? posts().filter((/** @type {any} */ x) => plan.shy.includes(x.i)) : [], g = (traps.length && sidestep(p, to, traps)) || to, goal = at3(g, f.ai.feet[1]);
    const h = (f._siegeLead ??= { feet: () => f._siegeGoal, stop: 1, leash: 9, reach: 9 }); f._siegeGoal = goal; h.stop = g === to ? more.stop ?? 1.2 : 0.8; h.leash = more.leash ?? 9; h.reach = more.reach ?? h.leash; if (f.ai.follow !== h) f.ai.follow = h;
  };
  const free = (/** @type {any} */ f) => { if (f.ai.follow === f._siegeLead) f.ai.follow = null; f._siegeIn = true; };
  /** A thing in the way is down: they pour in, or turn to the next wall. */
  function opened(/** @type {string} */ how) {
    tale(true);
    const w = plan.wall, d = toward(), h = flat(o.heart()); plan.through = [w.at[0] + d[0] * 3, w.at[1] + d[1] * 3];
    o.say({ ram: t('dff.sj.dRam', 'The ram has broken through!'), dig: t('dff.sj.dDig', 'The wall sinks and falls in. They dug under it!'), burn: t('dff.sj.dBurn', 'The burning wall comes down!'), storm: t('dff.sj.dStorm', 'They have hacked a way in!'), ladder: t('dff.sj.dLadder', 'They are over the wall!') }[how] ?? t('dff.sj.dIn', 'They are in!'));
    const more = how === 'ladder' ? null : posts().filter((/** @type {any} */ x) => isFort(x.e) && x.hp > 0 && x.key !== w.key).map((/** @type {any} */ x) => ({ x, u: crosses(x, plan.through, h) })).filter((/** @type {any} */ x) => x.u != null).sort((/** @type {any} */ a, /** @type {any} */ b) => a.u - b.u)[0]?.x;
    if (more) { plan.camp = [...plan.through]; plan.wall = more; plan.at = [...more.at]; if (!Number.isFinite(secondsOf(plan.way, more, rules, o.soil?.()))) { plan.way = 'storm'; ram = null; } work = 0; mound = null; phase = 'march'; since = clock; wrote = false; return; }
    phase = 'in'; since = clock;
  }

  function step(/** @type {number} */ dt) {
    const all = o.foes().filter((/** @type {any} */ f) => !f.dead && f.ai?.feet), now = new Set(all);
    for (const f of had) if (!now.has(f)) lost++;
    had = now;
    if (!plan) decide(true);
    if (plan.wall) { const w = find(plan.wall.key); if (w) plan.wall = w; if ((!w || w.hp <= 0) && (phase === 'camp' || phase === 'march')) { if (phase === 'camp') { decide(); return; } opened(plan.way); } }
    // beaten back before the wall is down: they think again
    if (rules.wits > 1 && changes < 3 && (phase === 'march' || phase === 'camp') && (lost >= Math.max(4, Math.ceil((all.length + lost) * 0.55)) || (ram && ram.hp <= 0)) && o.men() > 3) { tale(false); not.push({ side: plan.side, way: plan.way }); changes++; decide(); return; }
    if (ram && ram.hp <= 0) { ram = null; plan.way = 'storm'; }
    const d = toward(), target = plan.wall ? plan.wall.at : flat(o.heart()), side = [d[1], -d[0]];
    if (phase === 'camp') {
      all.forEach((/** @type {any} */ f, /** @type {number} */ i) => { const a = i * 2.4, r = 1.5 + Math.sqrt(i) * 1.4; lead(f, [plan.camp[0] + Math.sin(a) * r, plan.camp[1] + Math.cos(a) * r], { leash: 14 }); });
      const near = all.filter((/** @type {any} */ f) => away(f.ai.feet, plan.camp) < 9).length, wait = changes ? 7 : GATHER_S;
      if ((near >= Math.min(5, o.men()) && clock - since > (changes ? 4 : 7)) || (clock - since > wait && near > 0) || (clock - since > wait * 2 && all.length)) { phase = 'march'; since = clock; for (const f of all) f._siegeRole = null; }
      return;
    }
    if (phase === 'in') {
      for (const f of all) { if (f._siegeIn) continue; const to = plan.through ?? flat(o.heart()); if (away(f.ai.feet, to) < 2.4 || past(f)) free(f); else lead(f, to, { stop: 1, leash: 6 }); }
      return;
    }
    // march and breach
    if (!plan.wall) { for (const f of all) if (away(f.ai.feet, target) < 13) free(f); else if (!f._siegeIn) lead(f, target, { stop: 6, leash: 9 }); if (all.some((/** @type {any} */ f) => f._siegeIn)) tale(true); return; }
    const foot = [target[0] - d[0] * 1.7, target[1] - d[1] * 1.7], want = { ram: RAM.crew, dig: 2, ladder: 1, burn: 1 }[/** @type {string} */ (plan.way)] ?? 0;
    const out = all.filter((/** @type {any} */ f) => !f._siegeIn), crew = out.filter((/** @type {any} */ f) => f._siegeRole === 'crew').slice(0, want), free_ = out.filter((/** @type {any} */ f) => f._siegeRole !== 'crew');
    for (const f of free_.sort((/** @type {any} */ a, /** @type {any} */ b) => away(a.ai.feet, foot) - away(b.ai.feet, foot))) if (crew.length < want) { f._siegeRole = 'crew'; crew.push(f); }
    const rest = out.filter((/** @type {any} */ f) => !crew.includes(f)), guns = posts().filter((/** @type {any} */ p) => !isFort(p.e) && !isTrap(p.e) && p.hp > 0);
    rest.forEach((/** @type {any} */ f, /** @type {number} */ i) => {
      const g = i === 0 && rest.length > 2 && rules.wits ? guns.filter((/** @type {any} */ p) => away(p.at, f.ai.feet) < 26 && !posts().some((/** @type {any} */ w) => isFort(w.e) && w.hp > 0 && crosses(w, flat(f.ai.feet), p.at) != null)).sort((/** @type {any} */ a, /** @type {any} */ b) => away(a.at, f.ai.feet) - away(b.at, f.ai.feet))[0] : null;
      if (g) { lead(f, g.at, { stop: 1.4, leash: 5 }); if (away(f.ai.feet, g.at) < 2.6) o.hit(g.key, HACK * dt); return; }   // one breaks an engine that stands outside the walls
      if (plan.way === 'storm') { lead(f, [foot[0] + side[0] * (i % 3 - 1), foot[1] + side[1] * (i % 3 - 1)], { stop: 0.8, leash: 5 }); if (away(f.ai.feet, target) < 3.2) o.hit(plan.wall.key, HACK * dt); return; }
      if (ladder) { lead(f, [foot[0] - d[0] * (0.6 + i * 0.7) + side[0] * (i % 2 ? 0.9 : -0.9), foot[1] - d[1] * (0.6 + i * 0.7) + side[1] * (i % 2 ? 0.9 : -0.9)], { stop: 0.8, leash: 5 }); return; }   // they wait their turn at its foot
      const back = ram ? 4 : 7; lead(f, [target[0] - d[0] * (back + (i % 2) * 2) + side[0] * ((i % 5) - 2) * 2.2, target[1] - d[1] * (back + (i % 2) * 2) + side[1] * ((i % 5) - 2) * 2.2], { leash: 11, reach: 30 });
    });
    if (plan.way === 'ram' && ram) crew.forEach((/** @type {any} */ f, /** @type {number} */ i) => lead(f, [ram.at[0] + side[0] * (i - 1) * 1.5 - d[0] * 0.8, ram.at[1] + side[1] * (i - 1) * 1.5 - d[1] * 0.8], { stop: 0.7, leash: 4 }));
    else crew.forEach((/** @type {any} */ f, /** @type {number} */ i) => lead(f, [foot[0] + side[0] * (i ? 1 : -1) * (want > 1 ? 0.7 : 0), foot[1] + side[1] * (i ? 1 : -1) * (want > 1 ? 0.7 : 0)], { stop: 0.7, leash: 3 }));
    const there = crew.filter((/** @type {any} */ f) => away(f.ai.feet, foot) < 2.4).length;
    if (plan.way === 'dig' && there) {
      if (!mound) { mound = { at: [...foot], yaw: 0 }; o.say(t('dff.sj.digs', 'They are digging at the wall!')); }
      work += dt * there / 2; mound.share = Math.min(1, work / secondsOf('dig', plan.wall, rules, o.soil?.())); if (mound.share >= 1) o.hit(plan.wall.key, 1e9);
    } else if (plan.way === 'burn' && there) { if ((work += dt) > 2.5 && !fires.some((x) => x.key === plan.wall.key)) { fires.push({ key: plan.wall.key, each: plan.wall.hp / BURN_S }); o.say(t('dff.sj.fire', 'The wall is on fire!')); } } else if (plan.way === 'ladder') {
      if (!ladder && there) { ladder = { at: [...foot], hp: 60 }; o.say(t('dff.sj.ladder', 'A ladder goes up against the wall!')); }
      if (ladder) for (const f of out) if (!past(f) && away(f.ai.feet, foot) < 3.4) climb(f, dt); else if (past(f)) free(f);
      if (ladder && all.some(past)) tale(true);
    }
  }
  /** Whether one stands on the inner side of the wall they came to. */
  const past = (/** @type {any} */ f) => { if (!plan.wall) return true; const d = toward(), p = flat(f.ai.feet); return (p[0] - plan.wall.at[0]) * d[0] + (p[1] - plan.wall.at[1]) * d[1] > 0.6; };
  function climb(/** @type {any} */ f, /** @type {number} */ dt) {
    if (!ladder) return;
    if (ladder.who && (ladder.who.dead || !had.has(ladder.who))) ladder.who = null;
    if (!ladder.who) { ladder.who = f; ladder.up = 0; }
    if (ladder.who !== f || (ladder.up += dt) < LADDER_S) return;
    const d = toward(), to = at3([plan.wall.at[0] + d[0] * 1.8, plan.wall.at[1] + d[1] * 1.8], f.ai.feet[1]);
    f.ai.feet[0] = to[0]; f.ai.feet[1] = to[1]; f.ai.feet[2] = to[2]; ladder.who = null; free(f); o.fx?.('smoke', to, { r: 0.8 });
  }
  return {
    /** Where the next of them come to the field: [x, y, z]. */
    camp() { return plan ? at3(plan.camp) : null; },
    get phase() { return phase; }, get plan() { return plan; }, get changes() { return changes; },
    frame(/** @type {number} */ dt) {
      if (!(dt > 0)) return;
      clock += dt;
      if (ram && plan && phase === 'march' && plan.wall) {
        const d = toward(), stop = [plan.wall.at[0] - d[0] * 2.3, plan.wall.at[1] - d[1] * 2.3], far = away(ram.at, stop), hands = o.foes().filter((/** @type {any} */ f) => !f.dead && f._siegeRole === 'crew' && f.ai?.feet && away(f.ai.feet, ram.at) < RAM.near).length;
        if (far > 0.15) { const u = Math.min(far, RAM.speed * Math.min(1, hands / RAM.crew + (hands ? 0.2 : 0)) * dt); ram.at = [ram.at[0] + (stop[0] - ram.at[0]) / far * u, ram.at[1] + (stop[1] - ram.at[1]) / far * u]; ram.yaw = (Math.atan2(stop[0] - ram.at[0], stop[1] - ram.at[1]) * 180) / Math.PI; ram.hitAt = clock + 1.2; } else if (hands && clock >= ram.hitAt) { ram.hitAt = clock + RAM.every / Math.min(1, hands / RAM.crew + 0.2); ram.swung = clock; o.hit(plan.wall.key, RAM.harm); o.fx?.('shock', at3([plan.wall.at[0] - d[0], plan.wall.at[1] - d[1]]), { r: 1.6 }); o.boom?.(plan.wall.at); }
      }
      for (const f of fires) { const w = find(f.key); if (!w || w.hp <= 0) f.out = true; else o.hit(f.key, f.each * dt); }
      fires = fires.filter((f) => !f.out);
      if (clock < next) return;
      const was = clock - next + THINK_S; next = clock + THINK_S; step(Math.min(1, was));
    },
    /** What the engines' stones and fire do to a ram and a ladder; the player's hand the same. */
    strike(/** @type {number[]} */ at, /** @type {number} */ r, /** @type {number} */ n) { const p = flat(at); if (ram && away(ram.at, p) <= r + 1.4) ram.hp -= n; if (ladder && away(ladder.at, p) <= r + 0.6) { ladder.hp -= n; if (ladder.hp <= 0) topple(); } },
    /** What the player may lay a hand on: [{ id, at }]. */
    hands: () => [...(ram ? [{ id: 'ram', at: at3(ram.at) }] : []), ...(ladder ? [{ id: 'ladder', at: at3(ladder.at) }] : [])],
    touch(/** @type {string} */ id) { if (id === 'ladder' && ladder) { topple(); return true; } if (id === 'ram' && ram) { ram.hp -= 140; o.fx?.('flare', at3(ram.at), { r: 1.2 }); o.say(ram.hp > 0 ? t('dff.sj.ramHurt', 'You smash at the ram. It still holds.') : t('dff.sj.ramGone', 'The ram falls to pieces!')); return true; } return false; },
    /** What is drawn: [{ id, at, yaw, share }]. */
    things() {
      const d = plan ? toward() : [0, 1], yaw = (Math.atan2(d[0], d[1]) * 180) / Math.PI, out = /** @type {any[]} */ ([]);
      if (ram) { const u = ram.swung != null ? Math.max(0, 1 - (clock - ram.swung) * 2) : 0; out.push({ id: 'ram', at: at3([ram.at[0] + d[0] * u * 0.6, ram.at[1] + d[1] * u * 0.6]), yaw }); }
      if (ladder) out.push({ id: 'ladder', at: at3(ladder.at), yaw }); if (mound) out.push({ id: 'mound', at: at3(mound.at), yaw, share: mound.share ?? 0 });
      return out;
    },
    burning: () => fires.map((f) => f.key),
    sprung(/** @type {number} */ i) { o.learn({ t: i }); if (plan && rules.wits > 1 && rules.learn && !plan.shy.includes(i)) plan.shy.push(i); },
    /** The field is over: whoever still has a lead is let go of. */
    end() { if (plan && phase !== 'in') tale(false); for (const f of had) if (f?.ai && f.ai.follow === f._siegeLead) f.ai.follow = null; },
  };
  function topple() { ladder = null; o.say(t('dff.sj.ladderDown', 'The ladder goes over backwards!')); if (plan.way === 'ladder') { if (rules.wits > 1 && changes < 3) { tale(false); not.push({ side: plan.side, way: 'ladder' }); changes++; decide(); } else { plan.way = 'storm'; } } }
}
export const _siegeWords = { WAY, WHY };
