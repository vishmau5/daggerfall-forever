// @ts-check
// TOWN POLITICS, A BATTLE FOUGHT BEFORE THE PLAYER: two numbers of soldiers, stood a few at a time in the street. A fighter
// speaks for several soldiers where there are many (`each`), so a city's garrison is a fight and not a slaughter. It ends when one
// side has nobody left to stand, or the player falls or walks away. The numbers left are the towns' own to count.
import { MOBILE_TYPES } from '../../characters/mobile/mobileTypes.js';
import { EQUIP_SLOTS, equipTableOf, getEquipSlot, getItemHands, ITEM_HANDS } from '../equip.js';
import { itemArmorValue, SHIELD_PARTS, SHIELD_VALUES } from '../armorMaterials.js';
import { ART_DOES } from './villageLaw.js';
import { steerFollow } from '../../ai/gambitSteer.js';
import { groupSlot } from '../squad/battlePlan.js';
import { ARMY, FORM_DOES, RANKS as ARMS, rankAt, slotOf } from './courtLaw.js';
import { cloneGearItem, gearCombatBonus, soldierCombatBonus } from './patrolLaw.js';

export const FIGHTERS = 12;       // the most fighters one side sends in a battle
export const FOES_UP = 5, FRIENDS_UP = 6;
export const FIRST_WAVE_S = 4, WAVE_S = 5;
export const FLED_S = 25;         // out of the town so long is a retreat
const RANKS = Object.freeze({ foot: MOBILE_TYPES.Warrior, archer: MOBILE_TYPES.Archer, knight: MOBILE_TYPES.Knight, shock: MOBILE_TYPES.Barbarian, horse: MOBILE_TYPES.Knight });
export const RIDE_SPEED = 1.6, RIDE_LIFT = 0.95;   // a horseman's pace beside a man on foot, and how high they sit
/** How far one leaves its place for a foe, by the order it stands under; null: no place to keep. */
const LEASH = Object.freeze({ follow: 13, hold: 9, back: 4, charge: null });
/** The same of an escort told to charge: they come back when there is nobody left to fight. */
const ESCORT_CHARGE = 40;
const ROGUES = Object.freeze([MOBILE_TYPES.Rogue, MOBILE_TYPES.Thief, MOBILE_TYPES.Burglar]);   // hired bandits, at the player's side

const ARMOR_BODY_PART = Object.freeze({
  [EQUIP_SLOTS.Head]: 0,
  [EQUIP_SLOTS.RightArm]: 1,
  [EQUIP_SLOTS.LeftArm]: 2,
  [EQUIP_SLOTS.ChestArmor]: 3,
  [EQUIP_SLOTS.Gloves]: 4,
  [EQUIP_SLOTS.LegsArmor]: 5,
  [EQUIP_SLOTS.Feet]: 6,
});

/** Equip a soldier's gifted unique weapon, shield & armour onto a spawned 3D entity (both equipTableOf & entity.items). */
function applySoldierGear(/** @type {any} */ entity, /** @type {any} */ eq) {
  if (!entity || !eq || typeof eq !== 'object') return;
  const slots = equipTableOf(entity);
  entity.items ??= [];
  if (eq.w) {
    const w = cloneGearItem(eq.w);
    if (w) {
      slots[EQUIP_SLOTS.RightHand] = w;
      if (getItemHands(w) === ITEM_HANDS.Both) slots[EQUIP_SLOTS.LeftHand] = null;
      entity.weapon = w;
      entity.items.push(w);
    }
  }
  if (eq.s) {
    const s = cloneGearItem(eq.s);
    if (s && (!slots[EQUIP_SLOTS.RightHand] || getItemHands(slots[EQUIP_SLOTS.RightHand]) !== ITEM_HANDS.Both)) {
      slots[EQUIP_SLOTS.LeftHand] = s;
      entity.items.push(s);
      if (Array.isArray(entity.armorValues)) {
        const sv = SHIELD_VALUES.get(Number(s.templateIndex)) ?? itemArmorValue(s);
        const parts = SHIELD_PARTS.get(Number(s.templateIndex)) ?? [1, 2, 3];
        for (const p of parts) {
          if (Number.isFinite(entity.armorValues[p])) entity.armorValues[p] = Math.max(-25, entity.armorValues[p] - sv);
        }
      }
    }
  }
  if (Array.isArray(eq.a)) {
    for (const raw of eq.a) {
      const piece = cloneGearItem(raw);
      if (!piece) continue;
      const slot = getEquipSlot(entity, piece);
      if (slot === EQUIP_SLOTS.None) continue;
      slots[slot] = piece;
      entity.items.push(piece);
      const part = /** @type {any} */ (ARMOR_BODY_PART)[slot];
      if (part != null && Array.isArray(entity.armorValues) && Number.isFinite(entity.armorValues[part])) {
        const av = itemArmorValue(piece);
        entity.armorValues[part] = Math.max(-25, entity.armorValues[part] - av);
      }
    }
  }
}

const side = (/** @type {number} */ n) => { const each = Math.max(1, Math.ceil(n / FIGHTERS)); return { men: Math.max(0, Math.floor(n)), each, up: /** @type {any[]} */ ([]), asked: 0, sent: 0 }; };

/**
 * `foes`, `friends` the soldiers of each side; `stand(hit)`, `inPool(f)`, `remove(f)` the street's foes; `level()` the player's;
 * `there()` whether the player is still in the town, `dead()` whether they fell; `done({ how, foes, friends })`: 'won', 'lost' or 'fled'.
 * Orders: `army` the ranks of each side of 100 ({ us, them }), `form()` and `order()` what the player has called, `edge` how well they are led (of 100);
 * `horse` the share of the player's who ride; `who()` the next of them by name ({ art, skill, captain }), `fell(who)` one of those dead;
 * `taught` what the player's soldiers were taught, `elite` the share of knights, sword-singers or marines among them, `eliteType(i)` their kind, `eliteDoes`; `foeElite` { share, type };
 * `feet()` and `ahead()` (a unit [x, z]) the player's; `goal()` ({ at, n }) where they were sent to hold, or null;
 * `escort`: no battle but the soldiers who walk with the player - no other side, no end but their own; `friendsUp()` the most of the player's to stand at once.
 * @param {any} o
 */
export function createTownBattle(o) {
  const them = side(o.foes), us = side(o.friends), rogues = o.friends > 0 ? (o.rogues ?? 0) / o.friends : 0;
  /** The next fighter's kind: bandits stand among the player's as often as they are of them. */
  const rankOf = (/** @type {ReturnType<typeof side>} */ s) => {
    const i = s.sent++;
    if (s === us && Math.floor((i + 1) * rogues) > Math.floor(i * rogues)) return { rank: 'rogue', type: ROGUES[i % ROGUES.length] };
    if (s === them && theirs?.length) return { rank: 'foot', type: theirs[i % theirs.length] };
    const best = s === us ? o.elite ?? 0 : theirs ? 0 : o.foeElite?.share ?? 0, bestType = s === us ? o.eliteType?.(i) : o.foeElite?.type;
    if (best > 0 && bestType != null && Math.floor((i + 1) * best + 0.3) > Math.floor(i * best + 0.3)) return { rank: 'elite', type: bestType };
    const horse = s === us ? o.horse ?? 0 : 0;
    if (horse > 0 && Math.floor((i + 1) * horse + 0.5) > Math.floor(i * horse + 0.5)) return { rank: 'horse', type: RANKS.horse };
    const rank = rankAt((s === us ? o.army?.()?.us : o.army?.()?.them) ?? ARMY, i);
    return { rank, type: /** @type {any} */ (RANKS)[rank] };
  };
  const theirs = /** @type {number[]|null} */ (o.foeKinds ?? null);   // the wild lands' own: no soldiers
  const taught = { hit: 0, life: 0, pace: 0, horse: 0, bow: 0, elite: 0, ...(o.taught ?? {}) };   // what their lessons are worth (cultureLaw.js)
  const form = () => o.form?.() ?? 'line', order = () => o.order?.() ?? 'charge';
  let anchor = /** @type {number[]|null} */ (null), face = [0, 1], last = /** @type {number[]|null} */ (null), seen = /** @type {number[]|null} */ (null), said = '';
  /** Where the leader stands and faces: the player, or the ground they were told to hold. */
  function lead() {
    const at = o.feet?.();
    if (!at) return;
    if (seen) {   // the world is laid out again round the player as they walk: every kept place moves by the same step
      const jx = at[0] - seen[0], jz = at[2] - seen[2];
      if (Math.hypot(jx, jz) > 60) { if (anchor) { anchor[0] += jx; anchor[2] += jz; } if (last) { last[0] += jx; last[2] += jz; } }
    }
    seen = [...at];
    const goal = order() === 'hold' ? o.goal?.() ?? null : null, now = goal ? `go ${goal.n}` : order();
    if (said !== now) { said = now; face = o.ahead?.() ?? face; anchor = goal ? [...goal.at] : now === 'hold' ? [at[0], at[1], at[2]] : null; last = [...at]; }
    if (anchor) return;
    if (last) { const dx = at[0] - last[0], dz = at[2] - last[2], d = Math.hypot(dx, dz); if (d > 2.5) { face = [dx / d, dz / d]; last = [...at]; } } else last = [...at];   // they turn when the player walks, not with every look
  }
  /** One of the player's own put in its place in the formation. */
  function post(/** @type {any} */ f) {
    const leash = /** @type {any} */ (LEASH)[order()] ?? (o.escort ? ESCORT_CHARGE : null), b = f.townPost;
    const does = /** @type {any} */ (FORM_DOES)[form()] ?? FORM_DOES.line;
    f.entity.damageScale = b.base * (1 + (does.hit + (o.edge ?? 0) + (b.rank === 'horse' ? (order() === 'charge' ? 50 : 15) : 0)) / 100) * (1 + (b.rank === 'rogue' ? 0 : taught.hit + (b.rank === 'horse' ? taught.horse : b.rank === 'archer' ? taught.bow : b.rank === 'elite' ? taught.elite : 0))) * b.hit * (1 + drums);
    if (does.hold > 0 && f.entity.health > 0 && f.entity.maxHealth > 0) f.entity.health = Math.min(f.entity.maxHealth, f.entity.health + f.entity.maxHealth * does.hold * 0.0002);   // shields together: a tight rank wears its wounds longer
    if (leash == null || !o.feet) { f.ai.follow = steerFollow(f, null); return; }
    b.follow.leash = leash;
    const go = steerFollow(f, b.follow);   // GAMBITS
    if (f.ai.follow !== go) f.ai.follow = go;
  }
  /** The players' own who mend and drum: what the living ones do for the rest. */
  let drums = 0;
  function mates(/** @type {number} */ dt) {
    let mend = 0;
    drums = 0;
    for (const f of us.up) if (!f.dead) { mend += f.townPost?.mend ?? 0; drums += f.townPost?.all ?? 0; }
    if (mend > 0) for (const f of us.up) if (!f.dead && f.entity.health > 0 && f.entity.maxHealth > 0) f.entity.health = Math.min(f.entity.maxHealth, f.entity.health + f.entity.maxHealth * mend * dt);
  }
  const placeOf = (/** @type {any} */ f) => {
    const at = anchor ?? o.feet?.(), i = us.up.indexOf(f);
    if (!at || i < 0) return null;
    let [right, ahead] = slotOf(form(), i, us.up.length, f.townPost.rank);
    const plan = o.plan?.(f.townPost.rank) ?? null;   // THE BATTLE PLAN: a rank with a place of its own on the field stands there, in its own formation
    if (plan) { const l = us.up.filter((x) => x.townPost?.rank === f.townPost.rank), [a, b] = groupSlot(plan.f, l.indexOf(f), l.length); right = -(plan.x + a); ahead = plan.z + b; }
    if (order() === 'back') ahead -= 7;
    return [at[0] + face[0] * ahead - face[1] * right, at[1], at[2] + face[1] * ahead + face[0] * right];
  };
  let wait = o.escort ? 0.4 : FIRST_WAVE_S, look = 0, gone = 0, over = false, epoch = 0;

  function nearestNamedAlly(/** @type {any} */ foe) {
    const pos = foe?.ai?.feet;
    let best = null;
    let bestD = Infinity;
    for (const a of us.up) {
      if (a.dead || !a.townPost?.who?.id) continue;
      const af = a.ai?.feet;
      const d = pos && af ? Math.hypot(af[0] - pos[0], af[2] - pos[2]) : 0;
      if (d < bestD) {
        bestD = d;
        best = a.townPost.who;
      }
    }
    return best;
  }
  function muster(/** @type {ReturnType<typeof side>} */ s) {
    s.up = s.up.filter((f) => {
      if (f.dead) {
        s.men = Math.max(0, s.men - s.each);
        if (s === them && o.kill) {
          const killer = nearestNamedAlly(f);
          if (killer) o.kill(killer, { count: s.each });
        }
        if (f.townPost?.who) o.fell?.(f.townPost.who);
        return false;
      }
      return o.inPool(f);   // one the street let go (walked away from) is not dead: it stands again
    });
  }
  function send(/** @type {ReturnType<typeof side>} */ s, /** @type {number} */ most, /** @type {any} */ spawn) {
    const fighters = Math.ceil(s.men / s.each), room = Math.min(most, fighters) - s.up.length - s.asked;
    for (let i = 0; i < Math.min(room, 2); i++) {
      const at = epoch;
      s.asked++;
      const next = rankOf(s);
      Promise.resolve(o.stand({ mobileType: next.type, ...(s === them && o.camp?.() ? { at: o.camp() } : {}), minDistance: s === us ? 4 : 11, maxDistance: s === us ? 14 : 26, lineOfSightCheck: false,
        spawn: { level: Math.max(1, o.level() + (s.sent % 3) - 1), champion: null, eliteFoe: false, traits: false, transient: true, ...spawn } }))
        .catch(() => null).then((f) => {
          if (at !== epoch) { if (f) o.remove(f); return; }
          s.asked--;
          if (!f?.ai || !f.entity) return;
          f.townSoldier = true;
          f.townFoeSide = o.foeSide ?? null;   // co-op: the friend who leads the other side
          if (s === them) f.ai.isHostile = true; else {
            f._suppressLoot = true;
            f.townPost = { rank: next.rank, base: f.entity.damageScale > 0 ? f.entity.damageScale : 1, follow: { feet: () => placeOf(f), stop: 0.9, leash: 13 }, hit: 1, mend: 0, all: 0, who: null };
            const who = next.rank === 'rogue' ? null : o.who?.() ?? null, art = who && /** @type {any} */ (ART_DOES)[who.art];
            if (art) {   // somebody, and what they are good at (captain, general, hierarchy rank, level & gifted gear)
              const k = who.skill * (who.captain ? 1.6 : who.general ? 1.4 : 1);
              const prog = who.level || who.rank ? soldierCombatBonus({ lv: who.level ?? 1, rk: who.rank?.tier ?? 0 }, !!who.general) : { hit: 1, life: 1 };
              const gear = who.eq ? gearCombatBonus(who.eq) : { hit: 1, life: 1 };
              f.townPost.who = who;
              f.townPost.hit = (1 + (art.hit ?? 0) * k + (who.captain ? 0.15 : who.general ? 0.12 : 0)) * prog.hit * gear.hit;
              f.townPost.mend = (art.mend ?? 0) * k;
              f.townPost.all = (art.all ?? 0) * k;
              if (who.level && f.entity.level != null) f.entity.level = Math.max(f.entity.level, who.level);
              if (f.entity.maxHealth > 0) {
                const life = Math.max(1, Math.round(f.entity.maxHealth * (1 + (art.life ?? 0) * k + (who.captain ? 0.3 : who.general ? 0.25 : 0)) * prog.life * gear.life));
                f.entity.maxHealth = life;
                f.entity.health = life;
              }
              if (who.eq) applySoldierGear(f.entity, who.eq);
            }
            const best = next.rank === 'elite' ? o.eliteDoes : null, life = (best?.life ?? 1) * (next.rank === 'rogue' ? 1 : 1 + taught.life);
            if (best) f.townPost.hit *= best.hit;
            if (life !== 1 && f.entity.maxHealth > 0) { f.entity.maxHealth = Math.max(1, Math.round(f.entity.maxHealth * life)); f.entity.health = f.entity.maxHealth; }
            if (next.rank === 'horse') f.townMount = RIDE_LIFT;
            if (f.ai && (next.rank === 'horse' || (taught.pace > 0 && next.rank !== 'rogue'))) f.ai.ridePace = (next.rank === 'horse' ? RIDE_SPEED : 1) * (1 + taught.pace);
          }
          s.up.push(f);
        });
    }
  }
  function end(/** @type {string} */ how) {
    if (over) return;
    over = true; epoch++;
    for (const f of [...them.up, ...us.up]) if (!f.dead && o.inPool(f)) { f._suppressLoot = true; o.remove(f); }
    them.up = []; us.up = [];
    o.done({ how, foes: them.men, friends: us.men });
  }
  return {
    each: () => ({ foes: them.each, friends: us.each }),
    left: () => ({ foes: them.men, friends: us.men }),
    /** The player's own who stand now, by rank. */
    ranks: () => { const n = /** @type {any} */ ({ rogue: 0, horse: 0, elite: 0 }); for (const r of ARMS) n[r] = 0; for (const f of us.up) if (!f.dead) n[f.townPost?.rank ?? 'foot']++; return n; },
    /** Those beside the player now who have names. */
    named: () => us.up.filter((f) => !f.dead && f.townPost?.who).map((f) => f.townPost.who),
    /** All who stand now, and on which side. */
    fighters: () => [...us.up.map((f) => ({ f, them: false })), ...them.up.map((f) => ({ f, them: true }))].filter((x) => !x.f.dead),
    /** Off the field with no end to it: another game fights this one. */
    clear() { over = true; epoch++; for (const f of [...them.up, ...us.up]) if (!f.dead && o.inPool(f)) { f._suppressLoot = true; o.remove(f); } them.up = []; us.up = []; },
    /** The horsemen, for the world to stand their horses under. */
    riders: () => us.up.filter((f) => !f.dead && f.townMount),
    standing: () => ({ foes: them.up.length, friends: us.up.length }),
    get over() { return over; },
    end,
    frame(/** @type {number} */ dt) {
      if (over) return;
      if (o.dead()) return end('lost');
      if (!(dt > 0)) return;
      gone = o.there() ? 0 : gone + dt;
      if (gone > FLED_S && !o.escort) return end('fled');
      if ((look -= dt) <= 0) {
        look = 0.4;
        muster(them); muster(us);
        lead();
        mates(0.4);
        for (const f of us.up) if (f.townPost) post(f);
        if (o.escort ? us.men <= 0 : them.men <= 0) return end(o.escort ? 'lost' : 'won');
      }
      if (gone > 0 || (wait -= dt) > 0) return;
      wait = o.escort ? 1.5 : WAVE_S;
      send(them, FOES_UP, { team: 'TownSoldiers' });
      send(us, o.friendsUp?.() ?? FRIENDS_UP, { allied: true });
    },
  };
}
