// @ts-check
// FOCUS-TARGET QUICK INTERACTIONS (Daggerfall Ultimate):
// RDR2-style in-world NPC lock-on without opening a full dialog box:
//   - Normal NPC: Greet, Antagonize, Defuse, Rob
//   - Active Crime Witness: Threaten, Bribe, Defuse (before they reach a guard)

import { grudgeOf, recordGrudge, woundSummaryOf } from './streetGrudges.js';
import { personalityOf, pushThought, mindOf, recordBloodFeud, buildNpcInspectSheet } from './dfNpcMind.js';
import { activeStrangeMood, supplyStrangeMood, seedRumor } from './dfWorldEvents.js';
import {
  isKenshiNpcsOn,
  kenshiStateOf,
  treatWoundedNpc,
  recruitDesperateIntoSquad,
} from './kenshiNpcs.js';

export const FOCUS_REACH_M = 6.5;
export const WITNESS_REACH_M = 11.5;
const CONE_COS = 0.72; // ~44 deg half-angle in front of player camera

/**
 * Pick the best focusable NPC in front of the player.
 * Prioritizes an active fleeing crime witness within `WITNESS_REACH_M`,
 * otherwise picks the nearest living NPC in the forward cone within `FOCUS_REACH_M`.
 *
 * @param {{
 *   playerPos: number[]|Float32Array,
 *   yaw: number,
 *   candidates: Array<{ id: string, name: string, pos: number[]|Float32Array, guard?: boolean, child?: boolean, witness?: boolean, person?: any, res?: any, town?: any }>,
 * }} ctx
 */
export function pickFocusTarget({ playerPos, yaw, candidates }) {
  if (!playerPos || !candidates?.length) return null;
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  let bestWitness = null, bestWitnessDist = WITNESS_REACH_M;
  let best = null, bestScore = Infinity;

  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    if (!c?.pos || c.child) continue;
    const dx = c.pos[0] - playerPos[0];
    const dz = c.pos[2] - playerPos[2];
    const d = Math.hypot(dx, dz);
    if (!Number.isFinite(d) || d < 0.35) continue;
    const dot = (dx * fx + dz * fz) / d;

    if (c.witness && d <= bestWitnessDist && dot > 0.35) {
      bestWitness = { ...c, dist: d };
      bestWitnessDist = d;
      continue;
    }
    if (d > FOCUS_REACH_M || dot < CONE_COS) continue;
    const score = d * (1.35 - dot * 0.35);
    if (score < bestScore) {
      bestScore = score;
      best = { ...c, dist: d };
    }
  }
  return bestWitness ?? best;
}

/**
 * Create the Focus-Target quick-interaction controller.
 * @param {{
 *   day?: () => number,
 *   gold?: () => number,
 *   personality?: () => number,
 *   streetwise?: () => number,
 *   etiquette?: () => number,
 *   dread?: () => number,
 *   bounty?: () => number,
 *   bystanders?: (target: any) => number,
 *   weaponName?: () => string,
 *   townKey?: () => string,
 *   townResidents?: () => Array<any>,
 *   squadDesk?: () => any,
 *   rnd?: () => number,
 * }} [deps]
 */
export function createFocusInteract(deps = {}) {
  const rnd = deps.rnd ?? Math.random;
  const pick = (/** @type {readonly string[]} */ arr) => arr[Math.floor(rnd() * arr.length) % arr.length];
  /** Per-NPC session state (greeted cooldown, antagonize stage, robbed). */
  const session = /** @type {Map<string, { greetedAt: number, antCount: number, defusedAt: number, robbed: boolean }>} */ (new Map());

  const stateOf = (/** @type {string} */ id) => {
    let s = session.get(id);
    if (!s) {
      if (session.size > 200) session.clear();
      s = { greetedAt: -1e9, antCount: 0, defusedAt: -1e9, robbed: false };
      session.set(id, s);
    }
    return s;
  };

  /**
   * Perform a quick interaction on the locked target.
   * @param {any} target
   * @param {'greet'|'antagonize'|'defuse'|'rob'|'threaten'|'bribe'|'inspect'|'supply_mood'|'bandage'|'recruit'} action
   * @param {number} [nowS]
   */
  function act(target, action, nowS = Date.now() / 1000) {
    if (!target?.id) return { ok: false, line: '', loud: false };
    const id = String(target.id);
    const st = stateOf(id);
    const day = deps.day?.() ?? 0;
    const per = deps.personality?.() ?? 50;
    const sw = deps.streetwise?.() ?? 25;
    const etq = deps.etiquette?.() ?? 25;
    const dread = deps.dread?.() ?? 0;
    const gold = deps.gold?.() ?? 0;
    const grudge = grudgeOf(id);
    const traits = personalityOf(target);
    const townKey = deps.townKey?.() ?? String(target.town?.key ?? 'local');
    const residents = deps.townResidents?.() ?? [];

    // ---- #8 INSPECTABLE THOUGHTS, PREFERENCES & KENSHI LIMB SHEET ----
    if (action === 'inspect') {
      const sheet = /** @type {any} */ (buildNpcInspectSheet(target, {
        day,
        strangeMood: activeStrangeMood(id),
        townResidents: residents,
      }));
      if (isKenshiNpcsOn()) {
        const kst = kenshiStateOf(id);
        if (kst) {
          sheet.kenshi = {
            conscious: kst.conscious,
            blood: Math.round(kst.blood),
            role: kst.role,
            limbs: { ...kst.limbs },
            skills: { ...kst.skills },
            nemeses: kst.nemeses.slice(),
          };
        }
      }
      return { ok: true, inspectSheet: sheet, line: '', loud: false };
    }

    // ---- KENSHI FIELD BANDAGE / FIRST AID ----
    if (action === 'bandage') {
      const res = treatWoundedNpc(id, { healerId: 'player', day });
      if (!res.ok) {
        return { ok: false, line: 'Their wounds need no binding right now.', loud: false };
      }
      return {
        ok: true,
        regardDelta: res.woke ? 18 : 12,
        loud: false,
        line: res.woke
          ? 'By the Eight... you bound my wounds and brought me back. I owe you my life.'
          : 'Thank you, traveller — those bandages stop the bleeding.',
      };
    }

    // ---- KENSHI DESPERATE / BEATEN SQUAD RECRUITMENT ----
    if (action === 'recruit') {
      const res = recruitDesperateIntoSquad(
        { id, name: target.name || 'Wanderer', role: target.guard ? 'guard' : 'townsfolk' },
        { squadDesk: deps.squadDesk?.() ?? null, gold, personality: per, day },
      );
      if (!res.ok) {
        const msg = res.reason === 'insufficient_gold'
          ? `Not enough coin (${res.cost}g needed to recruit them).`
          : res.reason === 'already_companion'
            ? 'They already march with your band.'
            : 'They are not desperate enough to abandon their life here.';
        return { ok: false, goldDelta: 0, line: msg, loud: false };
      }
      return {
        ok: true,
        goldDelta: -res.cost,
        regardDelta: 25,
        recruited: res.member,
        loud: false,
        line: `(${res.cost}g) I have nothing left to lose — point the road and I will fight at your side.`,
      };
    }

    // ---- #4 STRANGE MOOD MATERIAL SUPPLY ----
    if (action === 'supply_mood') {
      const res = supplyStrangeMood(id, { day, gold });
      return {
        ok: res.ok,
        goldDelta: res.ok ? -res.goldCost : 0,
        regardDelta: res.ok ? 30 : 0,
        artifact: res.artifact,
        loud: res.ok,
        line: res.line,
      };
    }

    // ---- WITNESS INTERCEPT ACTIONS ----
    if (target.witness) {
      if (action === 'threaten') {
        // Brave witnesses resist threats; cowardly ones fold easily
        const braveMod = (50 - traits.bravery) * 0.004;
        const chance = Math.max(0.08, Math.min(0.95, 0.35 + sw * 0.005 + dread * 0.004 + (per - 40) * 0.002 + braveMod));
        const success = rnd() < chance;
        recordGrudge(id, { name: target.name, kind: 'threatened', day });
        pushThought(target, { tag: 'threatened', label: 'was threatened into silence', delta: 24, day });
        if (success) {
          return {
            ok: true, witnessStopped: true, regardDelta: -14, loud: false,
            line: pick([
              'All right, all right! I saw nothing — just let me go!',
              'Keep your blade down! My lips are sealed, I swear it!',
              'I will forget your face. Just walk away!',
            ]),
          };
        }
        return {
          ok: false, witnessStopped: false, regardDelta: -20, loud: true,
          line: pick([
            'Help! They are threatening me! Guards!',
            'You cannot scare me quiet — WATCH!',
          ]),
        };
      }
      if (action === 'bribe') {
        // Greedy witnesses take a smaller bribe (-25%); pious witnesses demand more (+20%)
        const rawCost = Math.max(25, Math.min(250, Math.round((deps.bounty?.() ?? 50) * 0.5) + 25));
        const costMod = traits.greed >= 65 ? 0.75 : (traits.piety >= 75 ? 1.2 : 1.0);
        const cost = Math.max(15, Math.round(rawCost * costMod));
        if (gold < cost) {
          return {
            ok: false, witnessStopped: false, goldDelta: 0, loud: false,
            line: `Not enough coin (${cost}g needed to buy their silence).`,
          };
        }
        pushThought(target, { tag: 'bribed', label: `pocketed ${cost} gold to look the other way`, delta: traits.greed >= 60 ? -12 : 8, day });
        return {
          ok: true, witnessStopped: true, goldDelta: -cost, regardDelta: -2, loud: false,
          line: pick([
            `(${cost}g) ...Funny. Suddenly I cannot remember a single thing.`,
            `(${cost}g) Coin talks louder than the watch. Get out of sight.`,
          ]),
        };
      }
      if (action === 'defuse') {
        const empMod = (traits.empathy - 50) * 0.004;
        const chance = Math.max(0.1, Math.min(0.92, 0.3 + etq * 0.005 + per * 0.004 + empMod));
        const success = rnd() < chance;
        if (success) {
          pushThought(target, { tag: 'defused', label: 'was talked down from a misunderstanding', delta: -6, day });
          return {
            ok: true, witnessStopped: true, regardDelta: 2, loud: false,
            line: pick([
              'A misunderstanding? Fine... I will keep walking. Do not push your luck.',
              'If you say so. Just settle down before the watch notices.',
            ]),
          };
        }
        return {
          ok: false, witnessStopped: false, regardDelta: -6, loud: true,
          line: pick([
            'Save your excuses for the magistrate! Guards!',
            'I know what I saw — stay back!',
          ]),
        };
      }
    }

    // ---- STANDARD NPC QUICK INTERACTIONS ----
    if (action === 'greet') {
      if (grudge) {
        const scars = woundSummaryOf(id);
        return {
          ok: true, regardDelta: 1, loud: false,
          line: scars
            ? `Not you again... you gave me ${scars}. Stay back.`
            : grudge.kind === 'robbed'
              ? pick(['Not you again... keep your hands where I can see them.', 'You have nerve greeting me after robbing me.'])
              : pick(['Not you again. My jaw still aches from last time.', 'Save the pleasantries — I remember what you did.']),
        };
      }
      if (nowS - st.greetedAt < 30) {
        return { ok: true, regardDelta: 0, loud: false, line: pick(['Yes, good day to you too.', 'We just spoke, friend.']) };
      }
      st.greetedAt = nowS;
      const boost = per >= 65 ? 3 : 2;
      pushThought(target, { tag: 'greeted', label: 'exchanged warm greetings with a traveller', delta: -6, day });
      return {
        ok: true, regardDelta: boost, loud: false,
        line: target.guard
          ? pick(['Citizen. Keep the peace and all is well.', 'Stay safe out there, traveller.'])
          : pick([
            `Well met, traveller. May ${traits.favDeity} keep you.`,
            'Good day! Good to see a polite face on the street.',
            `Fair winds to you — nothing beats a mug of ${traits.favDrink} after a long road.`,
          ]),
      };
    }

    if (action === 'antagonize') {
      st.antCount += 1;
      // Wrathful citizens (>= 80 wrath) who aren't in a good mood escalate to a fistfight on the FIRST Antagonize!
      const curStress = mindOf(id)?.stress ?? 0;
      const instantEscalate = !target.guard && traits.wrath >= 80 && curStress >= 0;
      const escalate = st.antCount >= 2 || instantEscalate;
      recordGrudge(id, { name: target.name, kind: escalate ? 'punched' : 'antagonized', day });
      pushThought(target, { tag: 'insulted', label: 'was insulted in the street by a stranger', delta: escalate ? 28 : 16, day });
      if (escalate) {
        st.antCount = 0;
        seedRumor({ originTown: townKey, kind: 'duel', text: `${target.name || 'A local'} came to blows in a street brawl!`, day });
        return {
          ok: true, regardDelta: -18, provoke: true, loud: true,
          line: target.guard
            ? pick(['That is enough! You are coming with me!', 'Disorderly conduct! Defend yourself!'])
            : pick(['That does it! Put up your fists!', 'I have had enough of your mouth!', 'Nobody talks to me like that!']),
        };
      }
      return {
        ok: true, regardDelta: -8, provoke: false, loud: false,
        line: target.guard
          ? pick(['Watch your tongue, citizen. One more word and you will answer for it.', 'Move along before I write you up.'])
          : pick(['What did you just say to me? Keep walking.', 'Watch yourself. I am in no mood for your lip.', 'Back off before this gets ugly.']),
      };
    }

    if (action === 'defuse') {
      if (nowS - st.defusedAt < 15) {
        return { ok: true, regardDelta: 0, loud: false, line: 'Easy. Everything is settled.' };
      }
      st.defusedAt = nowS;
      const minorBounty = deps.bounty?.() ?? 0;
      if (target.guard && minorBounty > 0 && minorBounty <= 120) {
        const ok = rnd() < Math.min(0.85, 0.35 + etq * 0.005 + per * 0.004);
        if (ok) {
          return {
            ok: true, clearMinorBounty: true, regardDelta: 4, loud: false,
            line: 'Fine — I will let this minor matter slide. Stay out of trouble.',
          };
        }
        return {
          ok: false, regardDelta: -3, loud: false,
          line: 'Nice try. The law is the law.',
        };
      }
      st.antCount = 0;
      pushThought(target, { tag: 'defused', label: 'settled a tense moment peacefully', delta: -10, day });
      return {
        ok: true, regardDelta: grudge ? 3 : 2, loud: false,
        line: pick([
          'Fair enough. Let us forget about it.',
          'Alright, alright — no harm done.',
          'Good. Keep a cool head and we are fine.',
        ]),
      };
    }

    if (action === 'rob') {
      if (target.guard) {
        return {
          ok: false, regardDelta: -25, provoke: true, crime: true, loud: true,
          line: 'Trying to rob a city guard?! Halt, criminal!',
        };
      }
      if (st.robbed) {
        return { ok: false, regardDelta: -2, loud: false, line: 'I have nothing left! Leave me be!' };
      }
      st.robbed = true;
      recordGrudge(id, { name: target.name, kind: 'robbed', day });
      pushThought(target, { tag: 'robbed', label: 'was robbed at knifepoint in broad daylight', delta: 36, day });
      recordBloodFeud({ victimId: id, victimName: target.name || 'a citizen', kind: 'robbed', day, townResidents: residents });
      seedRumor({ originTown: townKey, kind: 'feud', text: `${target.name || 'A resident'} was robbed in the street!`, day });
      const loot = Math.max(8, Math.round(12 + rnd() * 38 + sw * 0.35));
      const seenBy = deps.bystanders?.(target) ?? 0;
      return {
        ok: true,
        goldDelta: loot,
        regardDelta: -28,
        crime: seenBy > 0,
        triggerWitness: seenBy > 0,
        loud: seenBy > 0,
        line: seenBy > 0
          ? `Take the ${loot} gold — someone, help! Thief!`
          : `Take my purse (${loot}g) and leave me alive!`,
      };
    }

    return { ok: false, line: '', loud: false };
  }

  return { act, clear: () => session.clear() };
}
