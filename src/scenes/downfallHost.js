// @ts-check
// BEATEN, NOT DEAD (Daggerfall Ultimate), IN THE WORLD (systems/downfall/downfallLaw.js the rules). The fate is settled as the player falls (`fell`),
// taken up by the respawn (`begin`, `land`, `wake`), and lived after: a prisoner among real guards, who may pay, talk, work, slip away, or fight;
// a thief somewhere with the player's things; a wound that heals.
import { t } from '../systems/textManager.js';
import { increaseDrainMagnitude } from '../systems/statMods.js';
import { computeEntityMods } from '../systems/entityMods.js';
import { MOBILE_TYPES } from '../characters/mobile/mobileTypes.js';
import * as D from '../systems/downfall/downfallLaw.js';
import { coopHas, coopNameOf, coopOnJoin, coopOnWord, coopSend } from '../systems/online/coopBus.js';

const M = /** @type {Record<string, number>} */ (MOBILE_TYPES);
const BAND = [M.Rogue, M.Thief, M.Barbarian, M.Burglar], ORCS = [M.Orc, M.OrcSergeant, M.Orc, M.Orc];
const NEAR = 14, WAY = 62, FLED = 85;
const WOUND = 'downfall';

/** @param {any} d what world.js lends */
export function createDownfall(d) {
  const roll = d.roll ?? Math.random, S = D.record, on = () => d.on();
  let loads = -1, look = 0, asked = false, asking = false, standing = false, t0 = 0, quiet = 0;
  let camp = /** @type {{ foes: any[], alarm: boolean } | null} */ (null), duel = /** @type {any} */ (null);
  const flat = (/** @type {number[]} */ a, /** @type {number[]} */ b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  const write = (/** @type {string} */ kind, /** @type {any} */ x, /** @type {string|undefined} */ c = undefined) => d.write?.(kind, { foe: d.name(), ...x }, c) ?? undefined;
  const lost = (/** @type {any} */ f) => !f || !d.inPool(f);

  // ---- among friends: who is held, where, so they may come for them
  const WORD = 'dffheld', held = /** @type {Map<string, any>} */ (new Map());
  let told = '';
  /** What my friends are told of me: my cage, or that I am out. */
  function tellFriends(/** @type {boolean} */ again_ = false) {
    if (d.solo !== false) return;
    const c = S().cap, w = c?.n3 ? { by: c.by, n: c.n3, yaw: c.yaw, orc: c.sort === 'orc', cage: !!c.cage, near: d.where?.()?.near ?? null } : null, k = JSON.stringify(w);
    if (k === told && !again_) return;
    if (!w && !told) return;
    told = w ? k : ''; coopSend(WORD, w ?? { out: 1 });
  }
  const cages = () => d.others?.([...held].filter(([id, w]) => coopHas(id) && w.cage).map(([, w]) => w.at));
  if (d.solo === false) {
    coopOnWord(WORD, (/** @type {string} */ from, /** @type {any} */ m) => {
      if (!on()) return;
      const was = held.get(from);
      if (!m || m.out || !Array.isArray(m.n) || m.n.length !== 3 || !m.n.every(Number.isFinite)) { if (was) { held.delete(from); cages(); d.say(t('dff.df.friendOut', '{name} is free again.', { name: coopNameOf(from) })); } return; }
      if (was && JSON.stringify(was.at.n) === JSON.stringify(m.n)) return;
      held.set(from, { by: String(m.by ?? '?').slice(0, 60), cage: m.cage === true, at: { who: from, n: m.n.map(Number), yaw: m.yaw === 90 ? 90 : 0, orc: m.orc === true } });
      cages();
      d.say(typeof m.near === 'string' ? t('dff.df.friendHeld', '{name} is held prisoner by {by}, in the wild near {town}. Kill the guards to set your friend free!', { name: coopNameOf(from), by: String(m.by ?? '?').slice(0, 60), town: m.near.slice(0, 40) }) : t('dff.df.friendHeld2', '{name} is held prisoner by {by}!', { name: coopNameOf(from), by: String(m.by ?? '?').slice(0, 60) }));
    });
    coopOnJoin(() => { if (S().cap) tellFriends(true); });
  }

  // ---- the fall
  /** The player has fallen: what will become of them. `forced` the console's. */
  function fell(/** @type {string|null} */ forced = null) {
    D.setPendingFate(null);
    if (!on()) return null;
    const by = d.killer(), sort = D.sortOf(by?.type), s = S(), day = d.day();
    const kind = (s.cap ? null : forced) ?? D.fateOf({ sort, dice: Math.floor(roll() * 100), captive: !!s.cap, thief: !!s.thief, days: day - s.last, foe: !!by?.name });
    if (!kind) return null;
    const f = { kind, sort: sort === 'orc' ? 'orc' : 'person', type: by?.type ?? M.Rogue, name: by?.name ?? null };
    D.setPendingFate(f);
    return f;
  }
  /** The respawn takes it up, once. */
  function begin() { const f = D.pendingFate(); D.setPendingFate(null); return f && on() ? f : null; }
  /** Where a prisoner is held: open land by the place they fell, or null. */
  const land = (/** @type {any} */ f, /** @type {{ x: number, y: number }} */ px) => (f?.kind === 'taken' ? d.wilds(px) : null);
  /** The waking, before the save is made: what is gone is gone. Answers what the box says. */
  function wake(/** @type {any} */ f, /** @type {{ x: number, y: number }|null} */ at) {
    const s = S(), day = d.day(), name = f.name ?? d.person(Math.floor(roll() * 1e9)), said = /** @type {string[]} */ ([]);
    let kind = f.kind;
    if (kind === 'taken' && !at) kind = 'robbed';   // nowhere to hold anybody
    if (kind === 'robbed' && s.thief) kind = 'wounded';
    if (kind === 'thrown') {
      const c = s.cap; dropCamp(); s.cap = null; d.stands?.(null); tellFriends();
      hand({ n: c?.by ?? name, t: f.type }, c?.e);
      write('dfthrown', { who: c?.by ?? name }, c?.e);
      return [t('dff.df.thrown', '{who} got tired of you and had you thrown on the road. They have kept what was yours.', { who: c?.by ?? name }), whereIs()];
    }
    if (kind === 'taken') {
      s.stash = strip(); s.gold = d.takeGold(1); s.last = day;
      s.cap = { by: name, sort: f.sort, px: at?.x ?? 0, py: at?.y ?? 0, d: day, n: D.guardsOf(d.level()), tries: 0, ransom: D.ransomOf(d.level(), d.fiefs?.() ?? 0) };
      s.cap.e = write('dftaken', { who: name });
      asked = false; quiet = 0;
      said.push(f.sort === 'orc' ? t('dff.df.takenOrc', 'You wake with your hands tied. Orcs are arguing about you in their own tongue. Their chief, {who}, speaks yours.', { who: name }) : t('dff.df.taken', 'You wake with your hands tied, by a dead fire. {who} is going through your pack.', { who: name }));
      if (s.stash.length || s.gold) said.push(t('dff.df.stripped', 'They have your weapons, your pack and {gold} gold.', { gold: s.gold }));
    } else if (kind === 'robbed') {
      const pack = d.pack(), best = D.bestOf(pack, D.thingsTaken(Math.floor(roll() * 90)), d.worth);
      d.remove(best);
      const gold = d.takeGold(0.6);
      if (!best.length && !gold) { said.push(t('dff.df.poor', '{who} went through your pockets, found nothing worth having, and left you your boots out of pity.', { who: name })); return said; }
      s.stash = best; s.gold = gold; hand({ n: name, t: f.type >= 128 ? f.type : M.Rogue }, write('dfrobbed', { who: name }));
      said.push(t('dff.df.robbed', '{who} beat you and took {things}.', { who: name, things: [gold ? t('dff.df.gold', '{n} gold', { n: gold }) : '', ...best.map(d.label)].filter(Boolean).join(', ') }), whereIs());
    } else {
      wound(day);
      if (f.name) { d.felledBy?.(); said.push(t('dff.df.leftDead', '{who} left you for dead and went home. You were not quite dead.', { who: name })); }
      else said.push(t('dff.df.found', '{who} found you lying in the open and dragged you to safety.', { who: d.person(Math.floor(roll() * 1e9)) }));
      said.push(t('dff.df.wound', 'You are wounded: slower and weaker for {n} days, or until a healer or a spell mends you.', { n: D.WOUND_DAYS }));
    }
    return said;
  }
  /** Weapons in hand and all that is loose in the pack, off the player. */
  function strip() { const l = d.pack(true); d.remove(l); return l; }
  /** What was taken goes with a thief to some town near. */
  function hand(/** @type {any} */ who, /** @type {string|undefined} */ e) {
    const s = S();
    if (!s.stash.length && !s.gold) return;
    if (s.thief) { s.thief.items.push(...s.stash); s.thief.gold += s.gold; }
    else s.thief = { n: who.n, t: who.t >= 128 ? who.t : M.Rogue, items: s.stash, gold: s.gold, k: d.lair?.() ?? null, d: d.day(), at: d.day() + 1, ...(e ? { e } : {}) };
    s.stash = []; s.gold = 0;
  }
  const whereIs = () => { const f = S().thief; return !f ? '' : f.k ? t('dff.df.where', '{who} was seen on the road to {town}. Go there and look in the street.', { who: f.n, town: d.townName(f.k) }) : t('dff.df.whereNone', '{who} will turn up again somewhere.', { who: f.n }); };
  function giveBack() { const s = S(), n = s.stash.length; d.give(s.stash, s.gold); s.stash = []; s.gold = 0; return n; }
  function wound(/** @type {number} */ day) {
    const p = d.entity(), l = (p.activeEffects ??= []);
    for (const [stat, by] of /** @type {[string, number][]} */ ([['speed', 12], ['strength', 8]])) {
      let e = l.find((/** @type {any} */ x) => x.src === WOUND && x.stat === stat);
      if (!e) { e = { kind: 'drainAttribute', stat, magnitude: 0, permanent: true, src: WOUND }; l.push(e); increaseDrainMagnitude(p, e, by); }
    }
    S().wound = { u: day + D.WOUND_DAYS };
  }
  function heal() { const p = d.entity(); if (Array.isArray(p.activeEffects)) { p.activeEffects = p.activeEffects.filter((/** @type {any} */ x) => x.src !== WOUND); computeEntityMods(p); } S().wound = null; }

  // ---- the prisoner
  function dropCamp() { if (camp) for (const f of camp.foes) if (!f.dead && !lost(f)) d.remove_(f); camp = null; }
  async function pitch() {
    const c = S().cap; if (!c || camp || standing) return;
    standing = true;
    if (!c.n3) {   // where it is: land for the cage if there is any, and the prisoner in it
      const g = d.site?.(c.sort === 'orc') ?? null, at = g?.n ?? d.toNatives([...d.feet()]);
      c.n3 = [at[0], at[1], at[2]]; c.yaw = g?.yaw ?? 0; c.cage = !!g;
    } else if (c.cage) d.stands?.({ n: c.n3, yaw: c.yaw, orc: c.sort === 'orc' });
    if (c.cage) d.cell?.();
    const made = { foes: /** @type {any[]} */ ([]), alarm: false }, n = loads, kinds = c.sort === 'orc' ? ORCS : BAND;
    try {
      for (let i = 0; i < c.n; i++) {
        const f = await d.stand({ mobileType: kinds[i % kinds.length], minDistance: 4, maxDistance: 10, lineOfSightCheck: false, spawn: { level: Math.max(1, d.level() - 1), champion: null, eliteFoe: false, traits: false, transient: true } });
        if (n !== loads || S().cap !== c) { if (f) d.remove_(f); for (const g of made.foes) d.remove_(g); return; }
        if (!f?.ai) continue;
        f.captor = true; f.ai.isHostile = false;
        if (!made.foes.length && f.entity) f.entity.displayNameOverride = c.by;
        made.foes.push(f);
      }
      camp = made;
      tellFriends();
    } finally { standing = false; }
  }
  const again = () => { asked = false; quiet = 2; };
  /** Free, and how. `kept` the gear came along. */
  function free(/** @type {string} */ how, kept = true) {
    const c = S().cap; if (!c) return;
    write(how, { who: c.by }, c.e);
    dropCamp();
    if (kept) giveBack(); else hand({ n: c.by, t: M.Rogue }, c.e);
    S().cap = null; asked = false; d.stands?.(null); tellFriends();
  }
  function alarm() { if (!camp || camp.alarm) return; camp.alarm = true; for (const f of camp.foes) if (!f.dead && f.ai) f.ai.isHostile = true; }
  /** Caught at it: a beating, and the third time they have had enough. */
  function caught(/** @type {string} */ line) {
    const c = S().cap; c.tries++;
    const p = d.entity(); p.health = Math.max(1, Math.round(Math.min(p.health, p.maxHealth) * 0.6));
    if (c.tries >= D.TRIES_MOST) { const by = c.by; free('dfthrown', false); d.say(t('dff.df.thrown', '{who} got tired of you and had you thrown on the road. They have kept what was yours.', { who: by })); d.say(whereIs()); return; }
    d.say(line); again();
  }
  function menu() {
    const c = S().cap; if (!c) return;
    const bank = d.bank(), pal = d.friend?.() ?? null, slip = D.slipChance(d.stealth(), c.tries), talk = D.talkChance(d.speech(), c.tries);
    asked = asking = true;
    const act = (/** @type {() => void} */ f) => () => { asking = false; if (S().cap === c && !camp?.alarm && camp?.foes.some((x) => !x.dead)) f(); };
    const rows = /** @type {[string, () => void][]} */ ([
      [t('dff.df.mSlip', 'Wait for the dark and slip away ({n} in 100)', { n: pal ? 100 : slip }), () => {
        d.untilNight();
        if (pal) { free('dfrescue'); d.away?.(); d.say(t('dff.df.rescue', 'Somebody cuts the rope in the dark. "Quiet," says {who}. "I told you I would come." Your pack is on their shoulder.', { who: pal })); return; }
        if (roll() * 100 < slip) { const kept = roll() * 100 < slip * 0.6; free('dfescaped', kept); d.away?.(); d.say(kept ? t('dff.df.slippedAll', 'You work the rope loose, lift your pack from beside a sleeping guard, and walk away.') : t('dff.df.slipped', 'You work the rope loose and crawl into the dark. Your things are still by the fire.')); if (!kept) d.say(whereIs()); }
        else caught(t('dff.df.caught', 'A branch breaks under your knee. They drag you back and beat you for it.')); }],
      [t('dff.df.mFight', 'Break loose, grab a blade and fight all {n}', { n: camp?.foes.filter((f) => !f.dead).length ?? c.n }), () => { d.arm(); alarm(); d.say(t('dff.df.fight', 'You tear free and snatch a blade from the ground!')); }],
      [t('dff.df.mTalk', 'Talk them round ({n} in 100)', { n: talk }), () => {
        if (roll() * 100 < talk) { S().gold = 0; free('dftalked'); d.say(t('dff.df.talked', '{who} laughs and laughs. "Take your rags and go. The gold stays."', { who: c.by })); }
        else caught(t('dff.df.noTalk', '"You talk too much," says {who}, and somebody hits you.', { who: c.by })); }],
      [t('dff.df.mWork', 'Work for them for {n} days', { n: D.REST_DAYS }), () => { const p = d.entity(); d.pass(D.REST_DAYS * 24); if (!(p.health > 0)) return; const s = S(), best = D.bestOf(s.stash, 1, d.worth)[0]; if (best) s.stash = s.stash.filter((x) => x !== best); s.gold = 0; free('dfworked'); d.say(best ? t('dff.df.worked', 'You cut wood and carry water, and they let you go. {who} keeps your gold and your {thing}.', { who: c.by, thing: d.label(best) }) : t('dff.df.workedPoor', 'You cut wood and carry water, and they let you go.')); }],
    ]);
    if (bank >= c.ransom) rows.unshift([t('dff.df.mPay', 'Send to your bank for the ransom: {n} gold', { n: c.ransom }), () => { if (!d.payBank(c.ransom)) { again(); return; } S().gold = 0; free('dfransom'); d.say(t('dff.df.paid', 'The gold comes by evening. {who} counts it twice, cuts the rope, and gives you your pack.', { who: c.by })); }]);
    d.choose([t('dff.df.held', '{who} holds you for a ransom of {n} gold.', { who: c.by, n: c.ransom }), ...(bank < c.ransom ? [t('dff.df.noBank', 'You have {n} in the bank. It is not enough.', { n: bank })] : []), ...(pal ? [t('dff.df.palNear', 'Between the trees you think you see {who}.', { who: pal })] : [])],
      [...rows.map(([label, action], i) => ({ code: `Digit${i + 1}`, label: `${i + 1} - ${label}`, action: act(action) })),
        { code: 'Digit0', label: `0 - ${t('dff.df.mWait', 'Look around first')}`, action: () => { asking = false; quiet = d.solo === false && d.party?.() ? 120 : 20; d.say(t('dff.df.watch', 'They did not even lock you in. If you go far enough without being seen, you are free. Your pack stays here.')); } }]);
  }
  function prisoner(/** @type {number} */ step) {
    const c = S().cap, day = d.day();
    if (!camp) { if (day - c.d > 30) { free('dfescaped', false); return; } pitch().catch(() => {}); return; }
    const live = camp.foes.filter((f) => !f.dead && !lost(f)), off = flat(d.feet(), d.fromNatives(c.n3) ?? d.feet());
    if (!live.length) { if (!camp.foes.length && (t0 += step) < 20) { camp = null; return; } const by = c.by; free('dfbroke'); d.say(t('dff.df.won', '{who} and the rest are down. Your pack is by the fire, and everything is in it.', { who: by })); t0 = 0; return; }
    if (off > FLED || (off > WAY && !camp.alarm)) { const by = c.by; free('dfescaped', false); d.say(t('dff.df.ran', 'Nobody is behind you any more. {who} still has your things.', { who: by })); d.say(whereIs()); return; }
    if (!camp.alarm) {
      if (live.length < camp.foes.length || live.some((f) => f.ai.isHostile || f.entity.health < f.entity.maxHealth)) { alarm(); if (d.solo === false && d.party?.()) d.say(t('dff.df.friendCame', 'Shouting outside. Somebody has come for you!')); return; }
      if (off > NEAR && roll() * 100 > D.slipChance(d.stealth(), c.tries) + (d.sneaking() ? 12 : -10) + (d.night() ? 12 : 0) + 8) { alarm(); d.say(t('dff.df.seen', '"Hey! It is loose!"')); return; }
      if (off <= NEAR && (quiet -= step) <= 0 && !asked) menu();
      else if (quiet <= 0) asked = false;
    }
  }

  // ---- the thief
  function thief() {
    const f = S().thief, day = d.day();
    if (day - f.d > D.THIEF_DAYS) { write('dfsold', { who: f.n }, f.e); d.say(t('dff.df.sold', 'Word comes that {who} has sold the last of your things and gone to sea.', { who: f.n })); S().thief = null; return; }
    if (asking || duel || day < f.at || d.busy() || d.danger() || !d.street(f.k) || roll() > 0.35) return;
    const price = Math.max(20, Math.round(f.items.reduce((/** @type {number} */ n, /** @type {any} */ i) => n + d.worth(i), 0) * 0.3 + 30));
    asking = true;
    const act = (/** @type {() => void} */ g) => () => { asking = false; g(); };
    d.choose([t('dff.df.thief', 'You know that back. {who} is standing at a stall, wearing something of yours.', { who: f.n })], [
      { code: 'Digit1', label: `1 - ${t('dff.df.take', 'Take it back by force')}`, action: act(() => fight(f)) },
      ...(f.items.length ? [{ code: 'Digit2', label: `2 - ${t('dff.df.buy', 'Buy your things back: {n} gold', { n: price })}`, action: act(() => { if (!d.pay(price)) { d.say(t('dff.town.poor', 'You do not have the gold.')); f.at = day + 1; return; } d.give(f.items, 0); write('dfbought', { who: f.n }, f.e); S().thief = null; d.say(t('dff.df.bought', '"Business is business," says {who}, and hands over your things.', { who: f.n })); }) }] : []),
      { code: 'Digit3', label: `3 - ${t('dff.df.later', 'Not now')}`, action: act(() => { f.at = day + 1; }) },
    ]);
  }
  function fight(/** @type {any} */ f) {
    const w = { f, one: /** @type {any} */ (null), t: 0 }; duel = w;
    Promise.resolve(d.stand({ mobileType: f.t, minDistance: 5, maxDistance: 11, lineOfSightCheck: false, spawn: { level: d.level(), champion: null, eliteFoe: false, traits: false, transient: true } })).catch(() => null).then((x) => {
      if (duel !== w) { if (x) d.remove_(x); return; }
      if (!x?.ai) { duel = null; f.at = d.day(); return; }
      x.ai.isHostile = true; if (x.entity) x.entity.displayNameOverride = f.n; w.one = x;
    });
  }
  function brawl(/** @type {number} */ step) {
    const w = duel, x = w.one, f = w.f; w.t += step;
    if (!x) { if (w.t > 15) duel = null; return; }
    if (x.dead || !(x.entity?.health > 0)) {
      duel = null; d.give(f.items, f.gold); write('dfback', { who: f.n }, f.e); S().thief = null;
      d.say(t('dff.df.back', 'You have your things back from {who}.', { who: f.n })); return;
    }
    if (lost(x) || flat(x.ai.feet, d.feet()) > 75 || w.t > 240) { duel = null; if (!lost(x)) d.remove_(x); f.at = d.day() + 2; d.say(t('dff.df.lostThief', '{who} is gone. Try again in a day or two.', { who: f.n })); }
  }

  function frame(/** @type {number} */ dt) {
    if (loads !== D.recordLoads()) { loads = D.recordLoads(); camp = null; duel = null; asking = asked = standing = false; quiet = 0; t0 = 0; if (!S().cap) { d.stands?.(null); tellFriends(); } }
    if ((look += dt) < 0.5) return;
    const step = look; look = 0;
    const s = S();
    if (held.size) { let gone = false; for (const id of [...held.keys()]) if (!coopHas(id)) { held.delete(id); gone = true; } if (gone) cages(); }
    if (!s.cap && !s.thief && !s.wound && !duel) return;
    if (!d.ready()) return;
    if (s.wound && d.day() >= s.wound.u) { heal(); d.say(t('dff.df.healed', 'Your wound has closed. You can move properly again.')); }
    if (asking && !d.busy()) asking = false;
    if (duel) { brawl(step); return; }
    if (d.busy()) return;
    if (s.cap) { if (d.outside()) prisoner(step); }
    else if (s.thief) thief();
  }
  return {
    fell, begin, land, wake, frame,
    /** The hours have passed: a dead prisoner is worth nothing, so they kept this one alive. */
    woken: () => { if (S().cap) d.fit(); },
    /** Those the player may want to find: for the Legends page. */
    watch: () => { const f = S().thief; return f ? [{ stance: 'enemy', name: f.n, meta: f.k ? t('dff.df.wThief', 'has your things, in {town}', { town: d.townName(f.k) }) : t('dff.df.wThief2', 'has your things') }] : []; },
    get held() { return held; }, get captive() { return !!S().cap; }, get camp() { return camp; }, get duel() { return duel; }, soon: () => { const f = S().thief; if (f) f.at = d.day(); return f?.k ?? null; },
  };
}
