// @ts-check
// WILD ANIMALS (Daggerfall Ultimate), IN THE WORLD: herds stood out of sight round the player in the open country, grazing, drifting, and off as
// soon as anyone comes too near or strikes one; and a wild horse won by hand (systems/wildAnimals/animalLaw.js the rules). Each is a foe of the
// outdoor pool, so its body, its meat and co-op are the pool's own. A player stands only their own; the pool lets them go past its own range.
import { t } from '../systems/textManager.js';
import { ANIMALS, TRUST, alarmRange, animalOf, animalName, court, isWildAnimal, rollHerd, strokeChance } from '../systems/wildAnimals/animalLaw.js';

export const HERDS = Object.freeze({ most: 16, first: 2, wait: 9, retry: 4, wind: 6, near: 42, far: 84, calm: 25, reach: 4 });
const flat = (/** @type {ArrayLike<number>} */ a, /** @type {ArrayLike<number>} */ b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** @param {{ pool: any, on: () => boolean, may: () => boolean, me: () => { feet: number[], yaw: number, sneaking: boolean, riding: boolean }, others: () => any[], climate: () => number, wet: (x: number, z: number) => boolean,
 *  hunters?: () => any[], stood?: (herd: any[]) => void, ground: (x: number, z: number) => number, wild: (p: number[]) => boolean, player: () => any, foodFor: (items: any[]) => any, spend: (item: any) => void, keep: () => void, say: (s: string) => void, show: (spec: any) => void, neigh?: (p: number[]) => void, rnd?: () => number }} d */
export function createAnimalHost(d) {
  const rnd = d.rnd ?? Math.random;
  let wait = HERDS.first, herd = 0, hasWas = false, speed = 0, standing = false;
  const was = [0, 0, 0], _list = /** @type {any[]} */ ([]), _men = /** @type {any[]} */ ([]), _alarmOpt = { speed: 0, sneaking: false, riding: false, calm: false };
  const fillMine = () => { _list.length = 0; for (const f of d.pool.foes) if (isWildAnimal(f) && !f.dead) _list.push(f); return _list; };
  const mine = () => d.pool.foes.filter((/** @type {any} */ f) => isWildAnimal(f) && !f.dead);
  const mindOf = (/** @type {any} */ f) => (f._wild ??= { herd: 0, drift: 1 + rnd() * 6, wind: HERDS.wind, hp: f.entity?.health ?? 0, trust: 0, calm: 0 });

  function bolt(/** @type {any} */ f, /** @type {number[]} */ from, together = true) {
    const m = mindOf(f), a = animalOf(f.mobileType);
    if (!a || f.puppet) return;
    if (!(f.ai.fleeLeft > 1.5) || m.slow) f.ai.flee(from, 4 + rnd() * 2.5, m.wind > 0 ? a.flee : a.flee * 0.5);
    m.slow = false; m.calm = 0; m.drift = 3 + rnd() * 5;
    if (together && m.herd) for (const o of mine()) if (o !== f && mindOf(o).herd === m.herd) bolt(o, from, false);
  }

  /** One herd, stood together. The first spot found that is dry, wild and out of the player's eye. */
  async function stand(/** @type {any} */ a, /** @type {number} */ n, /** @type {number[] | null} */ spot = null) {
    const me = d.me(), id = ++herd, out = /** @type {any[]} */ ([]);
    for (let i = 0; !spot && i < 14; i++) {
      const turn = rnd() * Math.PI * 2, off = Math.abs(Math.atan2(Math.sin(turn - me.yaw), Math.cos(turn - me.yaw))), r = HERDS.near + rnd() * (HERDS.far - HERDS.near), x = me.feet[0] + Math.sin(turn) * r, z = me.feet[2] + Math.cos(turn) * r, y = d.ground(x, z);
      if ((off < 0.85 && r < HERDS.far * 0.85) || !Number.isFinite(y) || d.wet(x, z) || !d.wild([x, y, z]) || Math.abs(y - d.ground(x + 4, z)) > 3.2 || Math.abs(y - d.ground(x, z + 4)) > 3.2) continue;
      spot = [x, y, z];
    }
    if (!spot) return out;
    for (let i = 0; i < n; i++) {
      const x = spot[0] + (i ? (rnd() - 0.5) * 9 : 0), z = spot[2] + (i ? (rnd() - 0.5) * 9 : 0), y = d.ground(x, z);
      if (!Number.isFinite(y) || d.wet(x, z)) continue;
      const f = await d.pool.spawnFoe(a.id, [x, y, z], { yaw: rnd() * Math.PI * 2, loose: true, transient: true, eliteFoe: false, champion: null, traits: false });
      if (!f?.ai) continue;
      f.ai.isHostile = false;
      mindOf(f).herd = id;
      out.push(f);
    }
    return out;
  }

  function frame(/** @type {number} */ dt) {
    if (!(dt > 0)) return;
    const list = fillMine(), me = d.me();
    if (hasWas) { const v = flat(me.feet, was) / dt; if (v < 60) speed += (v - speed) * Math.min(1, dt * 4); }
    was[0] = me.feet[0]; was[1] = me.feet[1]; was[2] = me.feet[2]; hasWas = true;
    _men.length = 0;
    if (list.length) {
      _men.push({ feet: me.feet, speed, sneaking: me.sneaking, riding: me.riding, mine: true });
      const others = d.others();
      if (others) for (let i = 0; i < others.length; i++) _men.push({ feet: others[i].feet, speed: 2, sneaking: false, riding: false, mine: false });
      const hunters = d.hunters?.();
      if (hunters) for (let i = 0; i < hunters.length; i++) _men.push({ feet: hunters[i].ai.feet, speed: 2, sneaking: true, riding: false, mine: false });
    }
    for (let li = 0; li < list.length; li++) {
      const f = list[li], ai = f.ai;
      ai.isHostile = false; ai.target = null; ai.secondaryTarget = null;   // struck or not, it never fights
      if (f.puppet) continue;   // a friend's animal is moved by their game
      ai.grazing = true;
      const m = mindOf(f), a = /** @type {any} */ (animalOf(f.mobileType)), hp = f.entity.health;
      m.calm = Math.max(0, m.calm - dt);
      if (hp < m.hp) { m.hp = hp; m.trust = 0; bolt(f, me.feet); continue; }
      m.hp = hp;
      if (ai.fleeLeft > 0 && !m.slow) { const had = m.wind; m.wind -= dt; if (had > 0 && m.wind <= 0) ai.fleePace = a.flee * 0.5; } else m.wind = Math.min(HERDS.wind, m.wind + dt * 0.5);   // it runs itself out
      let near = null;
      for (let mi = 0; mi < _men.length; mi++) {
        const p = _men[mi];
        _alarmOpt.speed = p.speed; _alarmOpt.sneaking = p.sneaking; _alarmOpt.riding = p.riding; _alarmOpt.calm = p.mine && m.calm > 0;
        if (flat(p.feet, ai.feet) < alarmRange(a, _alarmOpt)) { near = p; break; }
      }
      if (near) { bolt(f, near.feet); continue; }
      if (ai.fleeLeft > 0) continue;
      if ((m.drift -= dt) > 0) continue;
      m.drift = 5 + rnd() * 9;   // a few steps to fresh grass, back towards the others when it has strayed
      let far = null;
      for (let oi = 0; oi < list.length; oi++) { const o = list[oi]; if (o !== f && mindOf(o).herd === m.herd && flat(o.ai.feet, ai.feet) > 12) { far = o; break; } }
      const turn = far ? Math.atan2(far.ai.feet[0] - ai.feet[0], far.ai.feet[2] - ai.feet[2]) : ai.yaw + (rnd() - 0.5) * 2.4;
      if (d.wet(ai.feet[0] + Math.sin(turn) * 4, ai.feet[2] + Math.cos(turn) * 4)) continue;
      m.slow = true;
      ai.flee([ai.feet[0] - Math.sin(turn) * 40, ai.feet[1], ai.feet[2] - Math.cos(turn) * 40], 1.5 + rnd() * 2, 0.24);
    }
    if (standing || (wait -= dt) > 0) return;
    if (!d.on() || !d.may() || !d.wild(me.feet)) { wait = HERDS.retry; return; }
    let own = 0; for (let li = 0; li < list.length; li++) if (!list[li].puppet) own++;
    const roll = own < HERDS.most - 1 ? rollHerd(d.climate(), rnd) : null;
    if (!roll) { wait = HERDS.retry * 2; return; }
    standing = true;
    stand(roll.animal, Math.min(roll.n + 1, HERDS.most - own)).then((l) => { if (l.length) d.stood?.(l); wait = l.length ? HERDS.wait * (0.6 + rnd()) : HERDS.retry; }).catch((e) => { wait = 30; console.warn('[animals] stand', e?.message ?? e); }).finally(() => { standing = false; });
  }

  /** A press on one. True: it was answered here. */
  function press(/** @type {any} */ f, /** @type {number} */ distance) {
    const a = animalOf(f.mobileType), name = animalName(f.mobileType);
    if (!a) return false;
    if (distance > HERDS.reach) { d.say(t('dff.animal.far', 'Come closer, slowly.')); return true; }
    if (a.key !== 'horse') { bolt(f, d.me().feet); d.say(t('dff.animal.shy', 'The {name} shies away.', { name: String(name).toLowerCase() })); return true; }
    if (f.puppet) { d.say(t('dff.animal.theirs', 'This horse has its eye on your friend. Let them tame it.')); return true; }
    const m = mindOf(f);
    m.calm = HERDS.calm; f.ai.fleeLeft = 0;
    ask(f, m.trust ? t('dff.animal.knows', 'It knows your smell now. Trust: {n} of 100.', { n: m.trust }) : t('dff.animal.wary', 'A wild horse. It watches you, ears up, ready to run.'));
    return true;
  }
  function ask(/** @type {any} */ f, /** @type {string} */ line) {
    const m = mindOf(f), p = d.player(), food = d.foodFor(p?.items ?? []), chance = strokeChance({ trust: m.trust, personality: p?.stats?.personality ?? 50, luck: p?.stats?.luck ?? 50 });
    const act = (/** @type {'food' | 'stroke'} */ what) => () => { if (f.dead || !d.pool.foes.includes(f)) return; if (what === 'food') { if (!food) return; d.spend(food); } const r = court(m.trust, what, { chance, rnd }); m.trust = r.trust; m.calm = HERDS.calm;
      if (r.won) return win(f);
      if (!r.ok) { bolt(f, d.me().feet); d.say(t('dff.animal.bolts', 'It throws up its head and bolts!')); return; }
      const next = what === 'food' ? t('dff.animal.ate', 'It eats from your hand. Trust: {n} of 100.', { n: m.trust }) : t('dff.animal.stood', 'It lets you stroke its neck. Trust: {n} of 100.', { n: m.trust });
      Promise.resolve().then(() => ask(f, next)); };
    d.show({ lines: [animalName(f.mobileType), line], options: [
      ...(food ? [{ code: '1', label: `1 - ${t('dff.animal.feed', 'Offer it food ({food})', { food: food.name ?? 'food' })}`, action: act('food') }] : []),
      { code: '2', label: `2 - ${t('dff.animal.stroke', 'Stroke its neck ({n}% chance)', { n: chance })}`, action: act('stroke') },
      { code: '0', label: `0 - ${t('parley.opt.leave', 'Leave')}`, action: () => {} },
    ] });
  }
  function win(/** @type {any} */ f) {
    const at = [...f.ai.feet];
    d.pool.removeFoe(f);
    d.neigh?.(at);
    d.keep();
    d.say(t('dff.animal.won', 'The horse is yours! Ride it from Transport.'));
  }

  /** The console's: a herd just ahead. */
  async function call(/** @type {string} */ key, /** @type {number} */ n) {
    const a = ANIMALS.find((x) => x.key === key), me = d.me();
    if (!a) return 0;
    const x = me.feet[0] + Math.sin(me.yaw) * 16, z = me.feet[2] + Math.cos(me.yaw) * 16;
    return (await stand(a, n, [x, d.ground(x, z), z])).length;
  }
  return { frame, press, call, bolt, list: mine, trustOf: (/** @type {any} */ f) => mindOf(f).trust, won: TRUST.won };
}
