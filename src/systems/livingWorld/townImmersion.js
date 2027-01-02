// @ts-check
// LIVING TOWN IMMERSION DIRECTOR (Daggerfall Ultimate):
// Adds CK3-aware ambient chatter, NPC-to-NPC micro-interactions, Dread/Artifact/Supernatural recognition,
// persistent named local deed memory, guard shift salutes & alertness, diegetic head-tracking/body language,
// tavern atmosphere micro-events, and crowd reactions to world events — all at 2 Hz with zero per-frame GC.

import { lwSeed, textSeed } from './seed.js';
import { onRealmEvent } from '../realmSim/eventBus.js';
import { grudgeOf, isGrudgeBandaged, walkSpeedMultOf, woundSummaryOf } from './streetGrudges.js';
import { warFrontTownProfile } from '../politics/warFront.js';
import {
  pushThought,
  mindOf,
  compatibilityOf,
  recordNpcMeeting,
  evaluateUnmetNeed,
  pendingAvengers,
  markAvengerSpawned,
  claimAvenger,
  tickMindDecay,
} from './dfNpcMind.js';
import { BUILDING_TYPES } from '../../world/buildingNames.js';
import {
  rumorsKnownInTown,
  maybeStartStrangeMood,
  listStrangeMoods,
  tickStrangeMoods,
} from './dfWorldEvents.js';
import {
  isKenshiNpcsOn,
  kenshiSpeedMultOf,
  kenshiStateOf,
  stepKenshiStates,
  planAllyRescue,
  deliverToHealer,
  healLimbsDaily,
} from './kenshiNpcs.js';

const PHYSICAL_BARKS = Object.freeze({
  bloody: Object.freeze([
    'By the Eight, you are drenched in blood! Wash up before stepping into a shop.',
    'Keep that gore off the cobblestones — go rinse yourself at the river or inn.',
    'Gods preserve us, whose blood is that on your mail?!',
  ]),
  muddy: Object.freeze([
    'Tracking half the province\'s mud across the square, are we?',
    'Look at those boots — you have been tramping through the mire.',
  ]),
  masked: Object.freeze([
    'Why hide your face in broad daylight? Honest folk show their eyes.',
    'A covered face draws the watch\'s eye round here, stranger.',
  ]),
  staggered: Object.freeze([
    'You look half-dead on your feet — find a healer or a bed.',
    'Steady there, traveller, you are swaying like a reed.',
  ]),
});

const GRUDGE_BARKS = Object.freeze({
  punched: Object.freeze([
    'Not you again... my jaw still aches from last time.',
    'Stay back! I have not forgotten what you did to me.',
    'Keep your fists to yourself or I am calling the watch!',
  ]),
  robbed: Object.freeze([
    'Not you again! Keep your hands off my purse!',
    'That is the cutpurse who held me up — stay away from me!',
  ]),
  antagonized: Object.freeze([
    'Oh, not you again. Go pick a fight with someone else.',
    'Keep walking — I want nothing to do with you.',
  ]),
  threatened: Object.freeze([
    'Stay away from me! I kept my mouth shut, didn\'t I?!',
    'Not you again... leave me in peace.',
  ]),
});

/**
 * Check whether a shopkeeper or innkeeper should warn/refuse service for physical state
 * or a Dwarf Fortress-style stress withdrawal/meltdown.
 * @param {{ bloody?: boolean, armed?: boolean, keeperId?: string }} [state]
 * @returns {string|null}
 */
export function serviceRefusalReason(state) {
  if (state?.armed) return 'Sheathe that weapon before asking for service.';
  if (state?.bloody) return 'Wash the blood off your armor before I do business with you.';
  if (state?.keeperId) {
    const m = mindOf(state.keeperId);
    if (m?.breakdown === 'withdrawal') return 'Leave me be... I have no heart for business today.';
    if (m?.breakdown === 'tantrum' || m?.breakdown === 'berserk') return 'Get out of my shop before I smash the counter!';
  }
  return null;
}

const dist = (/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) =>
  Math.hypot(ax - bx, az - bz);

const MAX_DEED_MEMORY = 16;
const MAX_PROCLAMATIONS = 8;

const CK3_BARKS = Object.freeze({
  war: Object.freeze([
    'They say banners march on the border — stock up on grain while you can.',
    'Another war across the Bay. Pray the levies hold the walls.',
    'The smiths have been forging spearheads since dawn.',
  ]),
  embargo: Object.freeze([
    'Harbour trade is choked by embargoes — prices doubled overnight.',
    'No merchant ships from across the Bay since the embargo fell.',
    'Even salt costs twice what it did last week.',
  ]),
  lowControl: Object.freeze([
    'Bandits hit another cart on the high road — nobody is safe past the gate.',
    'The lord has lost grip on the countryside; keep your blade close.',
    'Half the watch is stretched thin chasing outlaws.',
  ]),
  numidium: Object.freeze([
    'Scholars whisper of an ancient brass colossus waking in the Bay...',
    'Every court in Tamriel is hunting some Dwemer totem.',
    'The stars look ill tonight — dark omens over the Iliac Bay.',
  ]),
  guildFeud: Object.freeze([
    'The guilds and the crown are at each other\'s throats again.',
    'Mages and merchants alike are grumbling about the lord\'s taxes.',
  ]),
});

const DREAD_BARKS = Object.freeze([
  'Step aside... do not meet their eyes.',
  'By Stendarr, let them pass!',
  'Keep your voice down — you know who that is.',
]);

const SUPERNATURAL_BARKS = Object.freeze({
  vampire: Object.freeze([
    'Pale as a crypt... did you see those eyes?',
    'There is a chill of the grave about that stranger.',
  ]),
  lich: Object.freeze([
    'Merciful Mara... the air smells of tomb dust when they pass.',
    'That one walks with the shadow of necromancy.',
  ]),
  werewolf: Object.freeze([
    'Did you hear the howling near the gate last night?',
    'The hounds always whine when that traveller walks by.',
  ]),
});

const TAVERN_EVENTS = Object.freeze({
  bard: Object.freeze([
    '♪ Raise a horn to the Iliac wind, where crowns are won and lost! ♪',
    '♪ From Daggerfall\'s towers to Sentinel\'s sands, drink deep before the frost! ♪',
  ]),
  cheer: Object.freeze([
    'Another round of spiced ale for the table!',
    'To the realm — and to surviving another winter!',
  ]),
  mercenary: Object.freeze([
    'Looking for coin? Free companies are hiring swords for the coming campaign.',
    'My blade goes to whichever lord pays in honest gold.',
  ]),
  spymaster: Object.freeze([
    'Psst... every noble house in this region hides a secret worth its weight in gold.',
    'Keep to the shadows, friend. The court has ears in every tavern.',
  ]),
});

const CONV_PAIRS = Object.freeze([
  ['Did you see the price of flour at the stalls?', 'Aye, highway robbery by any other name.'],
  ['The watch changed shifts early today.', 'With trouble on the roads, I am glad for it.'],
  ['Heard a ship docked at dawn with silks from Sentinel.', 'Only the nobles can afford them now.'],
  ['How fares your kin out by the farms?', 'Well enough, if the storms hold off.'],
]);

/**
 * Canonical town key shared across focusInteract, townImmersion, and dfWorldEvents (`px,py`).
 * @param {any} town
 */
export function townKeyOf(town) {
  const t = town?.o?.town ?? town;
  if (t && Number.isFinite(t.px) && Number.isFinite(t.py)) return `${t.px},${t.py}`;
  return String(town?.key ?? 'local');
}

const NEED_BUILDING_TYPES = Object.freeze({
  temple: Object.freeze([BUILDING_TYPES.Temple]),
  tavern: Object.freeze([BUILDING_TYPES.Tavern]),
  market: Object.freeze([BUILDING_TYPES.GeneralStore, BUILDING_TYPES.PawnShop, BUILDING_TYPES.ClothingStore, BUILDING_TYPES.Bookseller]),
  forge: Object.freeze([BUILDING_TYPES.WeaponSmith, BUILDING_TYPES.Armorer]),
});

const NEED_CALM_LINES = Object.freeze({
  grieve: 'found a moment of quiet solace for their grief',
  pray: 'felt calmed after offering a prayer',
  drink: 'unwound with a warm drink at the tavern',
  socialize: 'cheered up chatting in the town square',
  admire: 'enjoyed browsing fine craftwork at the stalls',
  craft: 'felt focused by the heat of the forge',
  excitement: 'found lively company in the square',
});

/**
 * Find the nearest matching town spot `{ x, z }` for an unmet need's `targetKind`.
 * @param {any} town
 * @param {string} targetKind
 * @param {number[]|Float32Array} fromPos
 * @returns {{ x: number, z: number } | null}
 */
export function spotForNeedKind(town, targetKind, fromPos) {
  const places = town?._places ?? town?.places ?? town?.o?.places ?? null;
  if (!places) return null;
  const fx = fromPos?.[0] ?? 0;
  const fz = fromPos?.[2] ?? 0;
  const wantedTypes = NEED_BUILDING_TYPES[targetKind] ?? null;

  /** @type {{ x: number, z: number } | null} */
  let best = null;
  let bestD = Infinity;
  const check = (/** @type {any} */ pt) => {
    if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.z)) return;
    const d = Math.hypot(pt.x - fx, pt.z - fz);
    if (d < bestD) { bestD = d; best = { x: pt.x, z: pt.z }; }
  };

  if (wantedTypes && places.doors) {
    const entries = places.doors instanceof Map ? [...places.doors.entries()] : Object.entries(places.doors);
    for (const [key, door] of entries) {
      const btype = places.types?.get ? places.types.get(key) : places.types?.[key];
      if (wantedTypes.includes(btype)) check(door);
    }
  }
  if (!best && Array.isArray(places.spots)) {
    for (const s of places.spots) {
      if (targetKind === 'square' || !wantedTypes || s.kind === targetKind) check(s);
    }
  }
  if (!best && places.center) check(places.center);
  return best;
}

/**
 * Create the Living Town Immersion Director.
 * @param {{
 *   grandStrategy?: (town: any) => ({ atWar?: boolean, embargoes?: number, control?: number, numidiumStage?: number, guildFeud?: boolean, rulerDread?: number, rulerOpinion?: number } | null),
 *   playerProfile?: () => ({ dread?: number, opinion?: number, armed?: boolean, artifactName?: string|null, isVampire?: boolean, isLich?: boolean, isWerewolf?: boolean, inTavern?: boolean, bloody?: boolean, masked?: boolean, staggered?: boolean, muddy?: boolean } | null),
 *   deeds?: () => Array<{ type: string, label: string, positive?: boolean }>,
 *   spawnAvenger?: (feud: any, speakerRow: any, town: any) => boolean,
 *   onTantrumBrawl?: (brawlerRow: any, victimRow: any, town: any) => void,
 *   hour?: () => number,
 *   weather?: () => string|null,
 *   rnd?: () => number,
 * }} [deps]
 */
export function createTownImmersion(deps = {}) {
  const rnd = deps.rnd ?? Math.random;
  const pick = (/** @type {readonly string[]} */ arr) => arr[Math.floor(rnd() * arr.length) % arr.length];

  /** Recent player deeds remembered by named locals (persisted in-session, bounded). */
  const deedMemory = /** @type {Array<{ type: string, label: string, positive: boolean }>} */ ([]);
  /** Pending world-event proclamations for town criers. */
  const proclamations = /** @type {string[]} */ ([]);
  /** Per-town runtime state (WeakMap so unloaded towns are GC'd cleanly). */
  const townState = /** @type {WeakMap<any, any>} */ (new WeakMap());

  function recordDeed(/** @type {string} */ type, /** @type {string} */ label, positive = true) {
    deedMemory.unshift({ type, label, positive });
    if (deedMemory.length > MAX_DEED_MEMORY) deedMemory.length = MAX_DEED_MEMORY;
  }

  function pushProclamation(/** @type {string} */ text) {
    if (!text) return;
    proclamations.push(text);
    if (proclamations.length > MAX_PROCLAMATIONS) proclamations.shift();
  }

  // Subscribe to the unified Grand Strategy Event Bus (#9 Crowd Reactions to World Events)
  const unsub = onRealmEvent('*', (_s, ev) => {
    const kind = ev?.t || ev?.type;
    if (!kind) return;
    if (kind === 'war_declared' || kind === 'war') {
      pushProclamation('Hear ye! War has been declared across the realm!');
    } else if (kind === 'siege_started' || kind === 'siegeStarted') {
      pushProclamation('Sound the alarm! Armies lay siege in the realm!');
    } else if (kind === 'siege_ended' || kind === 'siege_complete' || kind === 'siegeWon') {
      recordDeed('siege_broken', 'broke the siege', true);
      pushProclamation('Word from the front: a siege has been decided!');
    } else if (kind === 'embargo_enacted' || kind === 'trade_embargo') {
      pushProclamation('By decree of the court, a trade embargo is now in force!');
    } else if (kind === 'numidium_progress' || kind === 'numidium_stage') {
      pushProclamation('Rumours spread of the Brass God stirring across Tamriel!');
    } else if (kind === 'dilemma_resolved' || kind === 'dilemmaResolved') {
      pushProclamation('A new proclamation has been issued from the lord\'s hall!');
    } else if (kind === 'tradeRouteRaided') {
      pushProclamation('Outlaws struck a merchant caravan on the high road!');
    } else if (kind === 'banditRealmFounded') {
      pushProclamation('Word spreads: outlaws have seized a holding by force of arms!');
    }
  });

  function getState(/** @type {any} */ town) {
    let st = townState.get(town);
    if (!st) {
      st = {
        barkAt: 0,
        convAt: 0,
        activeConv: /** @type {{ a: string, b: string, until: number, replyAt: number, replied: boolean, pairIdx: number } | null} */ (null),
        dreadAt: 0,
        physicalAt: 0,
        grudgeAt: 0,
        deedAt: 0,
        guardAt: 0,
        tavernAt: 0,
        crierAt: 0,
        salutedHour: -1,
        tantrumAt: 0,
        tantrumDay: -1,
        tantrumsToday: 0,
        lastKenshiAt: -1,
        kenshiRescues: /** @type {Map<string, { rescuerId: string, destX: number, destZ: number, startedAt: number }>} */ (new Map()),
        needWalks: /** @type {Map<string, { x: number, z: number, need: string, targetKind: string, day: number }>} */ (new Map()),
      };
      townState.set(town, st);
    }
    return st;
  }

  /**
   * Called at ~2 Hz from `streetMind.js`'s `think(town, m)` so zero extra timers are needed.
   * @param {any} town
   * @param {any} m
   * @param {any[]} free
   * @param {any[]} rows
   * @param {(row: any, text: string, loud?: boolean, secs?: number) => void} say
   */
  function think(town, m, free, rows, say) {
    const me = town._lastPlayer;
    if (!me || !rows?.length) return;
    const st = getState(town);
    const now = m.now;
    const hour = deps.hour ? deps.hour() : (((town._now ?? 720) % 1440) / 60);
    const isNight = hour < 6 || hour >= 20;
    const wx = String(deps.weather?.() ?? '').toLowerCase();
    const coldOrWet = wx === 'snow' || wx === 'rain' || wx === 'thunder';
    const gs = deps.grandStrategy?.(town) ?? null;
    const prof = deps.playerProfile?.() ?? null;
    const allDeeds = deps.deeds?.()?.length ? deps.deeds() : deedMemory;

    // ------------------------------------------------------------------
    // #6 Living Guard Patrols & Frontline War Atmosphere
    // ------------------------------------------------------------------
    const townReg = Number(town.o?.town?.region ?? -1);
    const dayNow = Math.floor((town._now ?? 0) / 1440);

    // ------------------------------------------------------------------
    // KENSHI NPC SURVIVAL TICK: step unconsciousness/bleedout & ally rescues (zero-alloc when idle)
    // ------------------------------------------------------------------
    if (isKenshiNpcsOn()) {
      const kDt = st.lastKenshiAt >= 0 ? Math.max(0, Math.min(2.5, now - st.lastKenshiAt)) : 0.5;
      st.lastKenshiAt = now;
      const stepped = stepKenshiStates(kDt, dayNow);
      if (stepped.woke.length) {
        for (let i = 0; i < stepped.woke.length; i++) {
          const wokeRow = rows.find((r) => String(r.res?.id ?? '') === stepped.woke[i]);
          if (wokeRow) say(wokeRow, 'Ugh... my head... I am still breathing.', false, 3.6);
        }
      }
      // Dispatch nearby healthy townsfolk to carry unconscious locals to a healer/temple
      const healerSpot = spotForNeedKind(town, 'temple', me) ?? spotForNeedKind(town, 'square', me);
      if (healerSpot) {
        for (let i = 0; i < rows.length; i++) {
          const wr = rows[i];
          const wid = String(wr.res?.id ?? '');
          if (!wid) continue;
          const kst = kenshiStateOf(wid);
          if (!kst || kst.conscious !== 'unconscious') {
            st.kenshiRescues.delete(wid);
            continue;
          }
          const active = st.kenshiRescues.get(wid);
          if (!active && !kst.carriedBy) {
            const allies = free
              .filter((r) => r.res?.id != null && String(r.res.id) !== wid && !r.res?.child)
              .map((r) => ({ id: String(r.res.id), pos: r.person.pos, faction: r.res.guard ? 'guards' : 'townsfolk' }));
            const plan = planAllyRescue(wid, allies, healerSpot, wr.person?.pos ?? null);
            if (plan) {
              st.kenshiRescues.set(wid, { rescuerId: plan.rescuerId, destX: plan.destination.x, destZ: plan.destination.z, startedAt: now });
              const resRow = rows.find((r) => String(r.res?.id ?? '') === plan.rescuerId);
              if (resRow) {
                m.want.set(resRow.res.id, { x: plan.destination.x, z: plan.destination.z, run: true });
                say(resRow, `Hold on, ${wr.res.name || 'friend'} — I'm getting you to a healer!`, true, 4.0);
              }
            }
          } else if (active) {
            const resRow = rows.find((r) => String(r.res?.id ?? '') === active.rescuerId);
            const arrived = !resRow || dist(resRow.person.pos[0], resRow.person.pos[2], active.destX, active.destZ) < 4.5 || (now - active.startedAt) > 18;
            if (arrived) {
              deliverToHealer(wid, dayNow);
              st.kenshiRescues.delete(wid);
            }
          }
        }
      }
    } else {
      st.lastKenshiAt = -1;
    }
    const warFront = townReg >= 0 ? warFrontTownProfile(townReg, gs ?? {}, dayNow) : null;
    const highAlert = !!(warFront?.frontline || (gs && ((gs.control ?? 80) < 50 || gs.atWar)));
    const guards = rows.filter((r) => r.res?.guard);
    for (let i = 0; i < guards.length; i++) {
      const g = guards[i];
      g.person.carryingLantern = isNight || !!warFront?.nightBraziers;
      g.person.highAlert = highAlert;
      const dMe = dist(g.person.pos[0], g.person.pos[2], me[0], me[2]);
      if (highAlert && dMe < 6 && now > st.guardAt) {
        st.guardAt = now + 26;
        say(g, warFront?.shortageNotice ?? (gs?.atWar ? 'Stay alert, citizen. The realm is at war — double patrols on the walls.' : 'Keep your hands where I can see them — bandits have been bold lately.'), false, 4.0);
      }
      // Shift-change salute between passing guards near 06:00, 14:00, or 22:00
      const hrInt = Math.floor(hour);
      if ((hrInt === 6 || hrInt === 14 || hrInt === 22) && st.salutedHour !== hrInt) {
        for (let j = i + 1; j < guards.length; j++) {
          const g2 = guards[j];
          if (dist(g.person.pos[0], g.person.pos[2], g2.person.pos[0], g2.person.pos[2]) < 3.5) {
            st.salutedHour = hrInt;
            g.person.idlePose = 'salute';
            g2.person.idlePose = 'salute';
            say(g, 'Shift change — all quiet on the square.', false, 3.2);
            break;
          }
        }
      }
    }

    // ------------------------------------------------------------------
    // #9 World-Event Proclamations by Town Criers
    // ------------------------------------------------------------------
    if (proclamations.length && now > st.crierAt) {
      const crier = free.find((r) => dist(r.person.pos[0], r.person.pos[2], me[0], me[2]) < 22) ?? rows[0];
      if (crier) {
        st.crierAt = now + 18;
        const msg = proclamations.shift();
        if (msg) say(crier, msg, true, 4.8);
      }
    }

    // ------------------------------------------------------------------
    // #8 Tavern Atmosphere & Social Micro-Events
    // ------------------------------------------------------------------
    if (prof?.inTavern && now > st.tavernAt) {
      const patron = free.find((r) => dist(r.person.pos[0], r.person.pos[2], me[0], me[2]) < 14);
      if (patron) {
        st.tavernAt = now + 16;
        const roll = rnd();
        const line = roll < 0.3
          ? pick(TAVERN_EVENTS.bard)
          : roll < 0.6
            ? pick(TAVERN_EVENTS.cheer)
            : roll < 0.8
              ? pick(TAVERN_EVENTS.mercenary)
              : pick(TAVERN_EVENTS.spymaster);
        say(patron, line, false, 4.2);
      }
    }

    // ------------------------------------------------------------------
    // #4 Reputation, Dread & Appearance Recognition + #7 Head-Tracking / Idle Poses
    // ------------------------------------------------------------------
    const highDread = (prof?.dread ?? 0) >= 50;
    for (let i = 0; i < free.length; i++) {
      const r = free[i];
      const p = r.person;
      const dMe = dist(p.pos[0], p.pos[2], me[0], me[2]);

      // Reset transient idle pose before evaluating
      p.idlePose = null;

      // Escalating Grudge / Fistfight Memory + #6 Persistent Scars & Limp
      const day = Math.floor((town._now ?? 0) / 1440);
      const grudge = grudgeOf(r.res.id);
      p.bandaged = isGrudgeBandaged(r.res.id, day);
      p.walkSpeedMult = walkSpeedMultOf(r.res.id) * kenshiSpeedMultOf(r.res.id);
      p.limp = p.walkSpeedMult < 1;

      // #1 Feed weather & warFront thoughts at low cadence (once per day per NPC)
      if (coldOrWet && st.lastMindDay !== day && i < 6) {
        pushThought(r.res, { tag: 'soaked_rain', label: 'got soaked in foul weather', delta: 9, day });
      }
      if (warFront?.atWar && st.lastMindDay !== day && i < 4) {
        pushThought(r.res, { tag: 'war_fear', label: 'worried about the war on the border', delta: 12, day });
      }

      // #1 Stress Breakdowns (tantrum / berserk / catatonic / withdrawal)
      const mind = mindOf(r.res.id);
      if (mind && mind.breakdown !== 'none' && !m.want.has(r.res.id)) {
        if (mind.breakdown === 'catatonic') {
          const ang = Math.atan2(p.pos[0] - me[0], p.pos[2] - me[2]);
          m.want.set(r.res.id, { x: p.pos[0] + Math.sin(ang) * 7, z: p.pos[2] + Math.cos(ang) * 7, look: [me[0], me[2]], run: true });
          p.idlePose = 'cower';
          if (dMe < 9 && now > (st.mindAt ?? 0)) { st.mindAt = now + 20; say(r, 'No, no, make it stop! I cannot take any more!', true, 3.8); }
          continue;
        }
        if (mind.breakdown === 'tantrum' || mind.breakdown === 'berserk') {
          p.idlePose = 'tantrum';
          if (st.tantrumDay !== day) { st.tantrumDay = day; st.tantrumsToday = 0; }
          if (dMe < 18 && now > (st.tantrumAt ?? 0) && st.tantrumsToday < 2) {
            st.tantrumAt = now + 90;
            st.tantrumsToday += 1;
            st.mindAt = now + 18;
            say(r, mind.breakdown === 'berserk' ? 'EVERYONE OUT OF MY WAY — I WILL BREAK THIS WHOLE STREET!' : 'I have had it! Someone is going to pay for this miserable day!', true, 4.2);
            // Tantrum consequence: brawl with nearest bystander, guard responds, witnesses gain thoughts (bounded to prevent spirals)
            const victim = free.find((o) => o !== r && !o.res?.guard && dist(o.person.pos[0], o.person.pos[2], p.pos[0], p.pos[2]) < 8);
            if (victim) {
              m.want.set(r.res.id, { x: victim.person.pos[0], z: victim.person.pos[2], look: [victim.person.pos[0], victim.person.pos[2]], run: true });
              pushThought(victim.res, { tag: 'tantrum_victim', label: `was dragged into a street brawl by ${r.res.name || 'a neighbour'}`, delta: 16, day });
              recordNpcMeeting(r.res, victim.res, day, { deltaOverride: -28 });
              deps.onTantrumBrawl?.(r, victim, town);
            }
            const nearGuard = guards.find((g) => dist(g.person.pos[0], g.person.pos[2], p.pos[0], p.pos[2]) < 24);
            if (nearGuard) {
              m.want.set(nearGuard.res.id, { x: p.pos[0], z: p.pos[2], look: [p.pos[0], p.pos[2]], run: true });
              say(nearGuard, 'Break it up! Step back before I haul you to the cells!', true, 4.0);
            }
            let witCount = 0;
            for (let w = 0; w < free.length && witCount < 4; w++) {
              const o = free[w];
              if (o === r || o === victim || o.res?.guard) continue;
              if (dist(o.person.pos[0], o.person.pos[2], p.pos[0], p.pos[2]) < 12) {
                const wm = mindOf(o.res.id);
                if (!wm || wm.stress < 60) {
                  pushThought(o.res, { tag: 'witnessed_tantrum', label: 'witnessed a violent street tantrum', delta: 10, day });
                }
                witCount++;
              }
            }
            // Release stress after the outburst so the same NPC does not loop endlessly
            pushThought(r.res, { tag: 'tantrum_brawl', label: 'lost their temper in a public brawl', delta: -28, day });
          } else if (dMe < 9 && now > (st.mindAt ?? 0)) {
            st.mindAt = now + 18;
            say(r, mind.breakdown === 'berserk' ? 'EVERYONE OUT OF MY WAY — I WILL BREAK THIS WHOLE STREET!' : 'I have had it! Someone is going to pay for this miserable day!', true, 4.2);
          }
        } else if (mind.breakdown === 'withdrawal') {
          p.idlePose = 'withdrawn';
        }
      }

      // #3 Unmet Needs & Emergent Daily Goal Overrides (walk to targetKind & calm on arrival)
      const activeWalk = st.needWalks.get(r.res.id);
      if (activeWalk) {
        const dGoal = dist(p.pos[0], p.pos[2], activeWalk.x, activeWalk.z);
        if (dGoal <= 2.4) {
          st.needWalks.delete(r.res.id);
          m.want.delete(r.res.id);
          const calmLabel = NEED_CALM_LINES[activeWalk.need] ?? `felt calmer after visiting the ${activeWalk.targetKind}`;
          pushThought(r.res, { tag: 'need_fulfilled', label: calmLabel, delta: activeWalk.need === 'grieve' ? -18 : -14, day });
          p.idlePose = 'warm_hands';
        } else if (!m.want.has(r.res.id)) {
          m.want.set(r.res.id, { x: activeWalk.x, z: activeWalk.z, look: [activeWalk.x, activeWalk.z], run: false });
          p.idlePose = activeWalk.need === 'grieve' ? 'grieve' : 'need';
        }
      } else if (!m.want.has(r.res.id) && dMe < 16 && now > (st.needAt ?? 0)) {
        const need = evaluateUnmetNeed(r.res, { hour, day });
        if (need && need.urgency >= 40) {
          st.needAt = now + 26;
          say(r, need.bark, false, 3.8);
          p.idlePose = need.need === 'grieve' ? 'grieve' : 'need';
          const spot = spotForNeedKind(town, need.targetKind, p.pos);
          if (spot) {
            st.needWalks.set(r.res.id, { x: spot.x, z: spot.z, need: need.need, targetKind: need.targetKind, day });
            m.want.set(r.res.id, { x: spot.x, z: spot.z, look: [spot.x, spot.z], run: false });
          }
        }
      }

      if (grudge && dMe < 6.2 && !m.want.has(r.res.id)) {
        const ang = Math.atan2(p.pos[0] - me[0], p.pos[2] - me[2]);
        m.want.set(r.res.id, {
          x: me[0] + Math.sin(ang) * 5.8,
          z: me[2] + Math.cos(ang) * 5.8,
          look: [me[0], me[2]],
          run: false,
        });
        p.idlePose = 'wary';
        if (now > st.grudgeAt) {
          st.grudgeAt = now + 20;
          const scars = woundSummaryOf(r.res.id);
          const bank = GRUDGE_BARKS[grudge.kind] ?? GRUDGE_BARKS.punched;
          say(r, scars ? `Look at this — ${scars}. I will never forget your face.` : pick(bank), false, 4.0);
        }
        continue;
      }

      // High Dread: nearby civilians visibly back away and murmur in fear
      if (highDread && dMe < 5.2 && !m.want.has(r.res.id)) {
        const ang = Math.atan2(p.pos[0] - me[0], p.pos[2] - me[2]);
        m.want.set(r.res.id, {
          x: me[0] + Math.sin(ang) * 6.0,
          z: me[2] + Math.cos(ang) * 6.0,
          look: [me[0], me[2]],
          run: false,
        });
        p.idlePose = 'cower';
        if (now > st.dreadAt) {
          st.dreadAt = now + 22;
          say(r, pick(DREAD_BARKS), false, 3.6);
        }
        continue;
      }

      // Supernatural or Court Artifact recognition
      if (dMe < 6.0 && now > st.dreadAt) {
        if (prof?.isLich) {
          st.dreadAt = now + 26;
          say(r, pick(SUPERNATURAL_BARKS.lich), false, 3.8);
        } else if (prof?.isVampire) {
          st.dreadAt = now + 26;
          say(r, pick(SUPERNATURAL_BARKS.vampire), false, 3.8);
        } else if (prof?.isWerewolf) {
          st.dreadAt = now + 26;
          say(r, pick(SUPERNATURAL_BARKS.werewolf), false, 3.8);
        } else if (prof?.artifactName) {
          st.dreadAt = now + 32;
          say(r, `Is that ${prof.artifactName}?! Gods preserve us...`, false, 4.0);
        }
      }

      // Physical State Reactions (blood-spattered, masked/hooded, muddy, staggered)
      if (dMe < 5.8 && now > st.physicalAt && prof) {
        if (prof.bloody) {
          st.physicalAt = now + 24;
          say(r, pick(PHYSICAL_BARKS.bloody), false, 4.0);
        } else if (prof.masked) {
          st.physicalAt = now + 28;
          say(r, pick(PHYSICAL_BARKS.masked), false, 3.8);
        } else if (prof.staggered) {
          st.physicalAt = now + 26;
          say(r, pick(PHYSICAL_BARKS.staggered), false, 3.8);
        } else if (prof.muddy) {
          st.physicalAt = now + 32;
          say(r, pick(PHYSICAL_BARKS.muddy), false, 3.6);
        }
      }

      // #7 Diegetic Body Language & Soft Head-Tracking toward approaching player
      if (!p.moving && dMe < 5.5 && !m.want.has(r.res.id) && (!st.activeConv || (st.activeConv.a !== r.res.id && st.activeConv.b !== r.res.id))) {
        m.want.set(r.res.id, { x: p.pos[0], z: p.pos[2], look: [me[0], me[2]], run: false });
        p.idlePose = 'look_player';
      } else if (!p.moving && (coldOrWet || isNight)) {
        p.idlePose = 'warm_hands';
      }
    }

    // ------------------------------------------------------------------
    // #5 Persistent Named Locals & Deed Memory Barks
    // ------------------------------------------------------------------
    if (allDeeds.length && now > st.deedAt) {
      const local = free.find((r) => dist(r.person.pos[0], r.person.pos[2], me[0], me[2]) < 6.5);
      if (local) {
        st.deedAt = now + 30;
        const deed = allDeeds[0];
        const line = deed.positive !== false
          ? `You're the one who ${deed.label}! Folk round here won't forget that.`
          : `We heard you ${deed.label}. Best watch your step in this town.`;
        say(local, line, false, 4.2);
      }
    }

    // ------------------------------------------------------------------
    // #2 Contextual Ambient Chatter (CK3 Grand Strategy Overheard Barks)
    // ------------------------------------------------------------------
    if (gs && now > st.barkAt) {
      const speaker = free.find((r) => {
        const dMe = dist(r.person.pos[0], r.person.pos[2], me[0], me[2]);
        return dMe > 2.0 && dMe < 11.0;
      });
      if (speaker) {
        let bank = null;
        if ((gs.numidiumStage ?? 0) >= 2) bank = CK3_BARKS.numidium;
        else if (gs.atWar) bank = CK3_BARKS.war;
        else if ((gs.embargoes ?? 0) > 0) bank = CK3_BARKS.embargo;
        else if ((gs.control ?? 80) < 48) bank = CK3_BARKS.lowControl;
        else if (gs.guildFeud) bank = CK3_BARKS.guildFeud;
        if (bank) {
          st.barkAt = now + 18;
          say(speaker, pick(bank), false, 4.0);
        }
      }
    }

    const curDay = Math.floor((town._now ?? 0) / 1440);
    const sharedKey = townKeyOf(town);
    if (st.lastMindDay !== curDay) {
      st.lastMindDay = curDay;
      tickMindDecay(curDay);
      tickStrangeMoods(curDay);
      if (isKenshiNpcsOn()) healLimbsDaily(curDay);
      // #4 Occasionally spark a Strange Mood on a local artisan
      const artisan = free.find((r) => /smith|alchem|enchant|armor|weapon/i.test(String(r.res?.job ?? '')));
      if (artisan) {
        maybeStartStrangeMood({
          artisanId: artisan.res.id,
          artisanName: artisan.res.name || 'Artisan',
          townKey: sharedKey,
          day: curDay,
          rnd,
        });
      }
    }

    // #7 Blood Feud Avenger Confrontation (spawns a real fighter; resolved only after the meeting)
    if (now > (st.feudAt ?? 0) && free.length) {
      const due = pendingAvengers(curDay)[0];
      const speaker = due && free.find((r) => !r.res?.guard && dist(r.person.pos[0], r.person.pos[2], me[0], me[2]) < 12);
      if (due && speaker) {
        st.feudAt = now + 35;
        say(speaker, `House ${due.family} remembers ${due.victimName}! ${due.avengerName} sends their regards!`, true, 5.0);
        if (deps.spawnAvenger) {
          const spawned = deps.spawnAvenger(due, speaker, town);
          if (spawned) markAvengerSpawned(due.victimId);
        } else {
          claimAvenger(due.victimId);
          m.want.set(speaker.res.id, { x: me[0], z: me[2], look: [me[0], me[2]], run: true });
        }
      }
    }

    // #4 Strange Mood cries & #5 Town-Local Propagated Rumors
    if (now > (st.rumorAt ?? 0) && free.length) {
      const townKey = sharedKey;
      const activeMood = listStrangeMoods(townKey)[0];
      const localRumors = rumorsKnownInTown(townKey);
      const speaker = free.find((r) => dist(r.person.pos[0], r.person.pos[2], me[0], me[2]) < 11);
      if (speaker && activeMood) {
        st.rumorAt = now + 24;
        say(speaker, `${activeMood.artisanName} is locked in a ${activeMood.kind} trance — shouting for ${activeMood.materialLabel}!`, false, 4.4);
      } else if (speaker && localRumors.length) {
        st.rumorAt = now + 26;
        const rum = localRumors[lwSeed(textSeed(speaker.res.id), Math.floor(now)) % localRumors.length];
        say(speaker, rum.text, false, 4.2);
      }
    }

    // ------------------------------------------------------------------
    // #3 NPC-to-NPC Micro-Interactions (Personality Clashes vs. Friendships)
    // ------------------------------------------------------------------
    if (st.activeConv) {
      if (now >= st.activeConv.until) {
        st.activeConv = null;
      } else {
        const ra = free.find((r) => r.res.id === st.activeConv.a);
        const rb = free.find((r) => r.res.id === st.activeConv.b);
        if (!ra || !rb) {
          st.activeConv = null;
        } else {
          ra.person.idlePose = 'converse';
          rb.person.idlePose = 'converse';
          if (!m.want.has(ra.res.id)) m.want.set(ra.res.id, { x: ra.person.pos[0], z: ra.person.pos[2], look: [rb.person.pos[0], rb.person.pos[2]], run: false });
          if (!m.want.has(rb.res.id)) m.want.set(rb.res.id, { x: rb.person.pos[0], z: rb.person.pos[2], look: [ra.person.pos[0], ra.person.pos[2]], run: false });
          if (!st.activeConv.replied && now >= st.activeConv.replyAt) {
            st.activeConv.replied = true;
            const reply = st.activeConv.replyText ?? CONV_PAIRS[st.activeConv.pairIdx % CONV_PAIRS.length][1];
            say(rb, reply, !!st.activeConv.clash, 3.6);
          }
        }
      }
    } else if (now > st.convAt && free.length >= 2) {
      // Find two nearby civilians within 1.4..4.5m of each other and near the player
      outer: for (let i = 0; i < free.length; i++) {
        const ra = free[i];
        if ((m.want.has(ra.res.id) && ra.person.idlePose !== 'look_player') || dist(ra.person.pos[0], ra.person.pos[2], me[0], me[2]) > 18) continue;
        for (let j = i + 1; j < free.length; j++) {
          const rb = free[j];
          if (m.want.has(rb.res.id) && rb.person.idlePose !== 'look_player') continue;
          const gap = dist(ra.person.pos[0], ra.person.pos[2], rb.person.pos[0], rb.person.pos[2]);
          if (gap >= 1.4 && gap <= 4.5) {
            const pairIdx = lwSeed(textSeed(String(ra.res.id)), Math.floor(now)) % CONV_PAIRS.length;
            const compat = compatibilityOf(ra.res, rb.res);
            const opener = compat.clash
              ? 'You always spout nonsense! Keep your opinions to yourself!'
              : compat.bond
                ? `Nothing beats ${compat.topic} — glad someone else here has taste!`
                : CONV_PAIRS[pairIdx][0];
            const replyText = compat.clash
              ? 'Watch your tongue before I lose my patience with you!'
              : compat.bond
                ? 'Aye, we should share a mug at the tavern tonight!'
                : CONV_PAIRS[pairIdx][1];
            if (compat.clash) {
              pushThought(ra.res, { tag: 'street_argument', label: 'argued heatedly with a neighbour', delta: 10, day: curDay });
              pushThought(rb.res, { tag: 'street_argument', label: 'argued heatedly with a neighbour', delta: 10, day: curDay });
            } else if (compat.bond) {
              pushThought(ra.res, { tag: 'good_company', label: `bonded over ${compat.topic}`, delta: -8, day: curDay });
              pushThought(rb.res, { tag: 'good_company', label: `bonded over ${compat.topic}`, delta: -8, day: curDay });
            }
            recordNpcMeeting(ra.res, rb.res, curDay);
            st.activeConv = { a: ra.res.id, b: rb.res.id, until: now + 11, replyAt: now + 3.8, replied: false, pairIdx, clash: compat.clash, replyText };
            st.convAt = now + 24;
            ra.person.idlePose = 'converse';
            rb.person.idlePose = 'converse';
            m.want.set(ra.res.id, { x: ra.person.pos[0], z: ra.person.pos[2], look: [rb.person.pos[0], rb.person.pos[2]], run: false });
            m.want.set(rb.res.id, { x: rb.person.pos[0], z: rb.person.pos[2], look: [ra.person.pos[0], ra.person.pos[2]], run: false });
            say(ra, opener, compat.clash, 3.6);
            break outer;
          }
        }
      }
    }
  }

  return {
    think,
    recordDeed,
    pushProclamation,
    getDeeds: () => deedMemory.slice(),
    dispose: () => { unsub(); },
  };
}
