// @ts-check
// THE HUNT (Daggerfall Ultimate), IN THE WORLD: meat-eaters that run the wild animals down and eat, and huntsmen who come out from the towns with a
// bow, shoot them, take the meat and the hides, turn on any beast or foe that comes near, and carry the bag to a shop for coin
// (systems/wildAnimals/huntLaw.js the rules and the book). Each is a body of the outdoor pool fighting with the pool's own blows and arrows: this only
// names its quarry (`f.quarry`, characters/enemy/enemyTargets.js) and, between fights, where it walks.
import { t } from '../systems/textManager.js';
import { animalName, animalOf, isWildAnimal } from '../systems/wildAnimals/animalLaw.js';
import { CARNIVORES, PRICE, bagFull, book, emptyBag, hidesIn, prowler, rolledBag, worthOf } from '../systems/wildAnimals/huntLaw.js';

export const HUNT = Object.freeze({ tick: 0.25, scent: 36, giveUp: 24, chase: 1.6, eatS: 14, fullS: 90, shy: 11, prowl: 0.4,
  men: 1, manFirst: 20, manWait: 100, sees: 62, bow: 30, danger: 24, tooLong: 34, long: 260, marketFirst: 25, marketWait: 170 });
const flat = (/** @type {ArrayLike<number>} */ a, /** @type {ArrayLike<number>} */ b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const FOODS = new Set([535, 536, 537, 538]);
const ARCHERS = Object.freeze([141, 142]);

/** @param {{ pool: any, rows: Record<string, any>, on: () => boolean, may: () => boolean, me: () => { feet: number[], yaw: number }, animals: () => any[], bolt: (f: any, from: number[]) => void, climate: () => number, level: () => number, minute: () => number,
 *  wet: (x: number, z: number) => boolean, ground: (x: number, z: number) => number, wild: (p: number[]) => boolean, town: (p: number[]) => { key: string, name: string, edge: number[], far: number } | null, inTown: () => { key: string, name: string } | null,
 *  shop: (feet: number[]) => { at: number[], out: number[], name: string } | null, clear: (a: number[], b: number[]) => boolean, sold: (key: string, meat: number, gold: number) => void, player: () => any, pay: (n: number) => boolean, give: (item: any) => void, meat: () => any,
 *  say: (s: string) => void, show: (spec: any) => void, coin?: () => void, rnd?: () => number }} d */
export function createWildHunt(d) {
  const rnd = d.rnd ?? Math.random;
  let clock = 0, manIn = HUNT.manFirst, marketIn = HUNT.marketFirst, standing = false;
  const day = () => Math.floor(d.minute() / 1440), light = () => { const h = (d.minute() % 1440) / 60; return h >= 5.5 && h < 20; };
  const men = () => d.pool.foes.filter((/** @type {any} */ f) => f.huntsman && !f.dead && !f.puppet);
  const near = (/** @type {any} */ f) => flat(d.me().feet, f.ai.feet);
  const nearest = (/** @type {any[]} */ l, /** @type {number[]} */ at, /** @type {number} */ within) => { let best = null, b = within; for (const x of l) { const r = flat(x.ai.feet, at); if (r < b) { b = r; best = x; } } return best; };
  const meatOf = (/** @type {any} */ f) => (f.entity?.items ?? []).filter((/** @type {any} */ i) => FOODS.has(i?.templateIndex));
  const leave = (/** @type {any} */ f, /** @type {any[]} */ gone) => { f.entity.items = f.entity.items.filter((/** @type {any} */ i) => !gone.includes(i)); };
  /** Loose a body from everything this host asked of it: its own mind again. */
  const free = (/** @type {any} */ f) => { f.quarry = null; f.ai.grazing = false; f.ai.walkGoal = null; f.ai.huntPace = 1; };

  // ---- the meat-eaters
  function beast(/** @type {any} */ f, /** @type {number} */ dt) {
    const m = (f._hunt ??= { rest: 2 + rnd() * 14, eat: 0, on: 0, hp: f.entity.health }), ai = f.ai, me = near(f), hurt = f.entity.health < m.hp;
    m.hp = f.entity.health;
    if (hurt) { if (f.quarry || m.eat > 0) free(f); m.eat = 0; m.rest = 40; return; }   // struck: it forgets its dinner
    if (m.eat > 0) { m.eat -= dt; if (m.eat <= 0 || me < HUNT.shy) { m.eat = 0; m.rest = HUNT.fullS * (0.7 + rnd()); free(f); } else ai.grazing = true; return; }
    const q = f.quarry;
    if (q) {
      m.on += dt;
      const gap = flat(q.ai.feet, ai.feet);
      if (q.dead) { free(f); if (gap < 5 && q.corpse) { const l = meatOf(q); leave(q, l.slice(0, Math.ceil(l.length * 0.6))); m.eat = HUNT.eatS; ai.grazing = true; } else m.rest = 12; return; }
      if (m.on > HUNT.giveUp || gap > 70 || !d.pool.foes.includes(q) || (me < HUNT.shy && me < gap)) { free(f); m.rest = 15 + rnd() * 20; return; }   // too fast, or a man too near
      ai.target = q; ai.huntPace = HUNT.chase;
      if (gap < 10) d.bolt(q, ai.feet);
      return;
    }
    if ((m.rest -= dt) > 0 || me < HUNT.shy) return;
    const prey = nearest(d.animals().filter((x) => !x.puppet), ai.feet, HUNT.scent);
    if (!prey) { m.rest = 3; return; }
    f.quarry = prey; m.on = 0;
  }
  /** Something follows a herd now and then. `herd` its bodies. */
  async function follow(/** @type {any[]} */ herd) {
    if (!herd.length || rnd() > HUNT.prowl || !d.on()) return null;
    return prowl(herd[0].ai.feet);
  }
  async function prowl(/** @type {number[]} */ at) {
    const id = prowler(d.climate(), d.level(), d.rows, rnd), me = d.me().feet;
    if (id == null) return null;
    const away = Math.atan2(at[0] - me[0], at[2] - me[2]) + (rnd() - 0.5) * 1.4, x = at[0] + Math.sin(away) * 24, z = at[2] + Math.cos(away) * 24, y = d.ground(x, z);
    if (!Number.isFinite(y) || d.wet(x, z) || !d.wild([x, y, z])) return null;
    const f = await d.pool.spawnFoe(id, [x, y, z], { yaw: rnd() * 6.28, loose: true, transient: true, eliteFoe: false, champion: null, traits: false });
    if (f) f._hunt = { rest: 3 + rnd() * 5, eat: 0, on: 0, hp: f.entity.health };
    return f;
  }

  // ---- the huntsmen
  async function huntsman(/** @type {number[]} */ at, /** @type {any} */ mind, yaw = rnd() * 6.28) {
    const f = await d.pool.spawnFoe(ARCHERS[rnd() < 0.5 ? 0 : 1], at, { yaw, allied: true, loose: true, transient: true, eliteFoe: false, champion: null, traits: false });
    if (!f) return null;
    f.huntsman = { mode: 'hunt', bag: emptyBag(), age: 0, t: 0, body: null, skip: new Map(), hp: f.entity.health, ...mind };
    f.entity.name = t('dff.hunt.name', 'Huntsman');
    return f;
  }
  const walk = (/** @type {any} */ f, /** @type {number[]} */ to, pace = 1) => { const g = f.ai.walkGoal; f.ai.grazing = false; if (!g || flat(g, to) > 1.5) f.ai.walkTo(to, { pace }); };
  /** The danger nearest a man: any hostile body that is no ally and no game. */
  const danger = (/** @type {any} */ f) => nearest(d.pool.foes.filter((/** @type {any} */ x) => x !== f && !x.dead && !x.puppet && x.ai?.feet && x.ai.isHostile && x.entity?.team !== 'PlayerAlly' && !isWildAnimal(x) && !x.yielded), f.ai.feet, HUNT.danger);

  function man(/** @type {any} */ f, /** @type {number} */ dt) {
    const m = f.huntsman, ai = f.ai, at = ai.feet;
    m.age += dt; m.t += dt;
    if (f.entity.team !== 'PlayerAlly') { free(f); return; }   // struck by the player: a man like any other now
    const foe = danger(f);
    if (foe) {
      if (f.quarry !== foe) { free(f); f.quarry = foe; m.t = 0; if (near(f) < 35 && !m.warned) { m.warned = true; d.say(t('dff.hunt.beware', 'The huntsman draws his bow. Something is coming!')); } }
      ai.target = foe; return;
    }
    if (f.quarry && !isWildAnimal(f.quarry)) { free(f); m.warned = false; m.t = 0; }
    if (f.entity.health < f.entity.maxHealth) f.entity.health = Math.min(f.entity.maxHealth, f.entity.health + dt * 0.6);
    if (m.mode === 'shop') { shop(f, m, dt); return; }
    if (m.mode === 'gather') {
      const b = m.body;
      if (!b || b._gone || !b.corpse || m.t > 22) { m.mode = 'hunt'; m.body = null; free(f); return; }
      if (flat(b.ai.feet, at) > 2.4) { walk(f, b.ai.feet, 1.1); m.t2 = 0; return; }
      ai.walkGoal = null; ai.grazing = true;
      if ((m.t2 = (m.t2 ?? 0) + dt) < 3) return;
      const l = meatOf(b), k = animalOf(b.mobileType)?.key;
      m.bag.meat += l.length;
      if (k) m.bag.hides[k] = (m.bag.hides[k] ?? 0) + 1;
      d.pool.removeCorpse(b);
      m.mode = 'hunt'; m.body = null; m.t = 0; free(f);
      return;
    }
    if (m.mode === 'home') { home(f, m); return; }
    const q = f.quarry;
    if (q) {
      if (q.dead) { free(f); m.t = 0; if (q.corpse && flat(q.ai.feet, at) < 70) { m.mode = 'gather'; m.body = q; } return; }
      if (m.t > HUNT.tooLong || !d.pool.foes.includes(q)) { m.skip.set(q, m.age + 40); free(f); m.t = 0; return; }
      if (flat(q.ai.feet, at) > HUNT.bow + 8) { const p = q.ai.feet; f.quarry = null; walk(f, [p[0], p[1], p[2]], 1.15); m.stalk = q; }
      else ai.target = q;
      return;
    }
    if (bagFull(m.bag) || m.age > HUNT.long || !light()) { m.mode = 'home'; m.t = 0; free(f); return; }
    const prey = nearest(d.animals().filter((x) => !x.puppet && !(m.skip.get(x) > m.age)), at, HUNT.sees);
    if (prey) {
      if (flat(prey.ai.feet, at) > HUNT.bow) { walk(f, [...prey.ai.feet], 1.1); if (m.stalk !== prey) { m.stalk = prey; m.t = 0; } if (m.t > HUNT.tooLong) { m.skip.set(prey, m.age + 40); m.t = 0; } }
      else { free(f); f.quarry = prey; ai.target = prey; m.t = 0; }
      return;
    }
    if (!ai.walkGoal) { const a = ai.yaw + (rnd() - 0.5) * 2, x = at[0] + Math.sin(a) * 22, z = at[2] + Math.cos(a) * 22; if (!d.wet(x, z)) walk(f, [x, at[1], z], 0.7); }
    if (m.t > 45 && m.bag.meat) { m.mode = 'home'; m.t = 0; }
  }
  /** Home with the bag: towards the nearest town, and out of the player's sight he is there. */
  function home(/** @type {any} */ f, /** @type {any} */ m) {
    const at = f.ai.feet, to = (m.town ??= d.town(at));
    if (!to) { const me = d.me().feet, a = Math.atan2(at[0] - me[0], at[2] - me[2]); walk(f, [at[0] + Math.sin(a) * 30, at[1], at[2] + Math.cos(a) * 30]); if (near(f) > 90) gone(f); return; }
    const far = flat(to.edge, at), k = Math.min(1, 30 / Math.max(1, far));
    if (far < 8 || near(f) > 95) { gone(f); return; }
    walk(f, [at[0] + (to.edge[0] - at[0]) * k, at[1], at[2] + (to.edge[2] - at[2]) * k], 1);
  }
  function gone(/** @type {any} */ f) {
    const m = f.huntsman, to = m.town ?? d.town(f.ai.feet);
    if (to && !m.sent) { m.sent = true; book.send(to.key, m.bag, d.minute() + 10 + to.far / 80); }
    d.pool.removeFoe(f);
  }
  /** Down the street to the shop's door, and in with the bag. */
  function shop(/** @type {any} */ f, /** @type {any} */ m, /** @type {number} */ dt) {
    const door = m.door, r = flat(door.at, f.ai.feet);
    if (r > 1.9 && m.t < 40) { walk(f, door.at, 0.9); return; }
    f.ai.walkGoal = null; f.ai.grazing = true;
    if ((m.t2 = (m.t2 ?? 0) + dt) < 1.5) return;
    const gold = trade(m.key, m.bag);
    if (near(f) < 45) { d.coin?.(); d.say(t('dff.hunt.sold', 'A huntsman sells {bag} to {shop} for {gold} gold.', { bag: words(m.bag), shop: door.name, gold })); }
    d.pool.removeFoe(f);   // through the door
  }
  function trade(/** @type {string} */ key, /** @type {any} */ bag) { const gold = book.sell(key, bag, day()); d.sold(key, bag.meat, gold); return gold; }
  const words = (/** @type {any} */ b) => [b.meat ? t('dff.hunt.meat', '{n} meat', { n: b.meat }) : '', ...Object.entries(b.hides).map(([k, n]) => (n === 1 ? t('dff.hunt.hide', 'a {kind} hide', { kind: k }) : t('dff.hunt.hides', '{n} {kind} hides', { n, kind: k })))].filter(Boolean).join(', ');

  /** One comes to market where the player can see it: down the clear ground before a shop's door. */
  async function market(/** @type {{ key: string, name: string }} */ town, force = false) {
    const me = d.me(), door = d.shop(me.feet);
    if (!door) return null;
    for (const r of [30, 24, 18, 12, 8]) for (const side of [0, 0.4, -0.4, 0.9, -0.9, 1.6, -1.6, 2.4, -2.4, 3.1]) {
      const c = Math.cos(side), s = Math.sin(side), dir = [door.out[0] * c + door.out[2] * s, 0, door.out[2] * c - door.out[0] * s], x = door.at[0] + dir[0] * r, z = door.at[2] + dir[2] * r, y = d.ground(x, z), off = Math.atan2(x - me.feet[0], z - me.feet[2]) - me.yaw;
      if (!Number.isFinite(y) || d.wet(x, z) || !d.clear([x, y, z], door.at) || (!force && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < 0.9 && flat([x, y, z], me.feet) < 34)) continue;
      return huntsman([x, y, z], { mode: 'shop', bag: book.due(town.key, d.minute()) ?? rolledBag(rnd), door, key: town.key }, Math.atan2(-dir[0], -dir[2]));
    }
    return null;
  }
  async function ride(force = false) {
    const me = d.me(), game = d.animals().filter((x) => !x.puppet);
    for (let i = 0; i < 12; i++) {
      const a = rnd() * 6.283, off = Math.abs(Math.atan2(Math.sin(a - me.yaw), Math.cos(a - me.yaw))), r = force ? 18 : 44 + rnd() * 26, g = game.length && !force ? game[Math.floor(rnd() * game.length)].ai.feet : me.feet, x = g[0] + Math.sin(a) * r, z = g[2] + Math.cos(a) * r, y = d.ground(x, z);
      if (!Number.isFinite(y) || d.wet(x, z) || !d.wild([x, y, z]) || (!force && (flat([x, y, z], me.feet) > 100 || (off < 0.9 && flat([x, y, z], me.feet) < 50)))) continue;
      return huntsman([x, y, z], {});
    }
    return null;
  }

  function frame(/** @type {number} */ dt) {
    if (!(dt > 0) || (clock += dt) < HUNT.tick) return;
    const step = Math.min(1, clock); clock = 0;
    for (const f of [...d.pool.foes]) {
      if (f.puppet || !f.ai?.feet) continue;
      if (f.huntsman) { if (!f.dead) man(f, step); else if (!f.corpse && !f.huntsman.sent && f.huntsman.mode !== 'shop') { f.huntsman.sent = true; const to = d.town(f.ai.feet); if (to) book.send(to.key, f.huntsman.bag, d.minute() + 20); }   // out of sight: he walks on home
        else if (f.corpse && !f.huntsman.fell) { f.huntsman.fell = true; const b = f.huntsman.bag; for (let i = 0; i < Math.min(8, b.meat); i++) { const it = d.meat(); if (it) f.entity.items.push(it); } } continue; }   // slain: his bag is on him
      if (!f.dead && CARNIVORES.has(f.mobileType) && f.entity.team !== 'PlayerAlly' && f.companion == null && !f.questBehaviour && f.campId == null && f.livingRole == null) beast(f, step);
    }
    book.arrive(d.minute(), (k, bag) => trade(k, bag));
    const town = d.inTown();
    if (town) book.stand(town.key);
    if (standing || !d.on() || !d.may()) return;
    const go = (/** @type {Promise<any>} */ p, /** @type {(f: any) => void} */ then) => { standing = true; p.then(then).catch((e) => console.warn('[hunt] stand', e?.message ?? e)).finally(() => { standing = false; }); };
    if (town) {
      if ((marketIn -= step) > 0 || !light()) return;
      marketIn = 12;
      if (!men().length) go(market(town), (f) => { if (f) marketIn = HUNT.marketWait * (0.7 + rnd() * 0.8); });
    } else if ((manIn -= step) <= 0) {
      manIn = 10;
      if (light() && men().length < HUNT.men && d.wild(d.me().feet) && d.animals().length) go(ride(), (f) => { if (f) manIn = HUNT.manWait * (0.7 + rnd() * 0.8); });
    }
  }

  /** A press on one. True: answered here. */
  function press(/** @type {any} */ f, /** @type {number} */ distance) {
    if (!f?.huntsman || f.entity?.team !== 'PlayerAlly') return false;
    const m = f.huntsman, b = m.bag;
    if (distance > 5) { d.say(t('dff.hunt.hail', 'The huntsman raises a hand.')); return true; }
    const line = f.quarry && !isWildAnimal(f.quarry) ? t('dff.hunt.busy', '"Not now! Stay behind me."') : m.mode === 'shop' || m.mode === 'home' ? t('dff.hunt.toMarket', '"I am off to sell this lot. It should fetch {n} gold."', { n: worthOf(b) })
      : f.quarry ? t('dff.hunt.quiet', '"Hush. There is a {name} over there."', { name: String(animalName(f.quarry.mobileType)).toLowerCase() }) : t('dff.hunt.hunting', '"Good country for game. Walk softly."');
    const bag = b.meat || hidesIn(b) ? t('dff.hunt.bag', 'In his bag: {bag}.', { bag: words(b) }) : t('dff.hunt.empty', 'His bag is empty.');
    d.show({ lines: [t('dff.hunt.name', 'Huntsman'), line, bag], options: [
      ...(b.meat ? [{ code: '1', label: `1 - ${t('dff.hunt.buy', 'Buy 1 meat ({n} gold)', { n: PRICE.sell })}`, action: () => { if (f.dead || b.meat < 1) return; if (!d.pay(PRICE.sell)) { d.say(t('dff.hunt.poor', 'You do not have enough gold.')); return; } b.meat--; const it = d.meat(); if (it) d.give(it); d.coin?.(); Promise.resolve().then(() => press(f, distance)); } }] : []),
      { code: '0', label: `0 - ${t('parley.opt.leave', 'Leave')}`, action: () => {} } ] });
    return true;
  }
  return { frame, press, follow, prowl, ride, market, men, bagOf: (/** @type {any} */ f) => f.huntsman?.bag ?? null };
}
