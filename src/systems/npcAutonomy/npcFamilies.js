// @ts-check
// ═══════════════════════════════════════════════════════════════════════════════
// PILLAR 2: AUTONOMOUS NPC-TO-NPC FAMILIES, AGING & SUCCESSION
//
// Gives town residents real lifecycles on top of the seeded census:
//  - Deterministic starting ages (18..62) advancing with the in-game calendar.
//  - Autonomous NPC-to-NPC courtship & marriages (shared surname + shared home door).
//  - Births & children aging into adult workers at age 16 (inheriting traits/gifts).
//  - Old-age & death succession: adult heirs or spouses inherit the trade/shop/purse.
// Pure logic — zero DOM or scene imports.
// ═══════════════════════════════════════════════════════════════════════════════

import { mix } from '../cityEvents/cityEventLaw.js';
import { AUTONOMY_LIMITS } from './npcAutonomyConfig.js';
import { pushThought } from '../livingWorld/dfNpcMind.js';

export const ADULT_AGE = 16;
export const MARRY_MIN_AGE = 18;
export const MARRY_MAX_AGE = 48;
export const BIRTH_MAX_AGE = 42;
export const ELDER_AGE = 68;

const CHILD_FIRST_NAMES = Object.freeze([
  'Alaric', 'Bryn', 'Celia', 'Doran', 'Elara', 'Fenn', 'Gwen', 'Haldor',
  'Iona', 'Jorin', 'Kira', 'Lira', 'Maren', 'Nils', 'Orla', 'Perrin',
  'Rowan', 'Sera', 'Talen', 'Vesper', 'Wren', 'Ysolda',
]);

/**
 * Extracts a surname from a full NPC name ("Alaric Thorne" -> "Thorne").
 * @param {string} name
 */
export function surnameOf(name) {
  const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  return parts.length > 1 ? parts[parts.length - 1] : (parts[0] || 'Folk');
}

/**
 * Deterministic starting age (18..62) + elapsed calendar years since `baseDay`.
 * @param {number} seed
 * @param {number} day
 * @param {number} [baseDay]
 */
export function ageOfNpc(seed, day, baseDay = 0) {
  const startAge = 18 + (mix(seed >>> 0, 0x616765) % 45);
  const elapsed = Math.max(0, Math.floor((day - baseDay) / AUTONOMY_LIMITS.DAYS_PER_YEAR));
  return startAge + elapsed;
}

/**
 * Resolves the active family record for a resident in a town.
 * @param {any} townState
 * @param {string} residentId
 * @param {number} seed
 * @param {number} day
 * @param {number} [baseDay]
 */
export function familySummaryOf(townState, residentId, seed, day, baseDay = 0) {
  const age = ageOfNpc(seed, day, baseDay);
  const marriages = townState?.marriages ?? [];
  const children = townState?.children ?? [];
  const successions = townState?.successions ?? [];
  const m = marriages.find((/** @type {any} */ x) => x.a === residentId || x.b === residentId) ?? null;
  const spouseId = m ? (m.a === residentId ? m.b : m.a) : null;
  const spouseName = m ? (m.a === residentId ? m.bName : m.aName) : null;
  const kids = children
    .filter((/** @type {any} */ c) => c.parentA === residentId || c.parentB === residentId)
    .map((/** @type {any} */ c) => ({
      id: c.id,
      name: c.name,
      age: Math.max(0, Math.floor((day - c.birthDay) / AUTONOMY_LIMITS.DAYS_PER_YEAR)),
      grown: !!c.grown,
    }));
  const inherited = successions.find((/** @type {any} */ s) => s.heirId === residentId) ?? null;
  const deceased = townState?.elderDead?.[residentId] ?? null;
  const homeOverride = m && m.b === residentId && m.home != null ? m.home : null;
  return {
    age,
    married: !!m,
    spouseId,
    spouseName,
    houseName: m?.surname ?? null,
    homeOverride,
    children: kids,
    inheritedJob: inherited?.job ?? null,
    inheritedFrom: inherited?.fromName ?? null,
    deceased: !!deceased,
  };
}

/**
 * Handles succession when a resident dies (old age, road death, or player slaying):
 * transfers their trade/shop continuity to an adult child or spouse if available.
 *
 * @param {any} townState
 * @param {{
 *   residentId: string,
 *   residentName: string,
 *   job?: string,
 *   townName: string,
 *   day: number,
 *   cause?: 'age'|'slain'|'road',
 *   onChronicle?: (textKey: string, fallback: string, params: Record<string, any>) => void,
 * }} ctx
 * @returns {{ heirId: string, heirName: string, job: string } | null}
 */
export function resolveResidentSuccession(townState, ctx) {
  const { residentId, residentName, job = 'labourer', townName, day, cause = 'age', onChronicle } = ctx;
  const marriages = (townState.marriages ??= []);
  const children = (townState.children ??= []);
  const successions = (townState.successions ??= []);
  const elderDead = (townState.elderDead ??= {});
  elderDead[residentId] = { day, cause, name: residentName };

  // Push grief thoughts onto surviving spouse & children
  const marriageForGrief = marriages.find((/** @type {any} */ m) => m.a === residentId || m.b === residentId);
  if (marriageForGrief) {
    const spId = marriageForGrief.a === residentId ? marriageForGrief.b : marriageForGrief.a;
    if (spId && !elderDead[spId]) {
      pushThought(spId, { tag: 'grieved_kin', label: `mourned the passing of spouse ${residentName}`, delta: 38, day });
    }
  }
  for (const c of children) {
    if ((c.parentA === residentId || c.parentB === residentId) && !elderDead[c.id]) {
      pushThought(c.id, { tag: 'grieved_kin', label: `mourned the death of ${residentName}`, delta: 34, day });
    }
  }

  // Prefer an adult child, else the living spouse
  const grownKid = children.find(
    (/** @type {any} */ c) => (c.parentA === residentId || c.parentB === residentId) && c.grown && !elderDead[c.id],
  );
  const marriage = marriages.find((/** @type {any} */ m) => m.a === residentId || m.b === residentId);
  const spouseId = marriage ? (marriage.a === residentId ? marriage.b : marriage.a) : null;
  const spouseName = marriage ? (marriage.a === residentId ? marriage.bName : marriage.aName) : null;
  const livingSpouse = spouseId && !elderDead[spouseId] ? { id: spouseId, name: spouseName } : null;

  const heir = grownKid
    ? { id: grownKid.id, name: grownKid.name }
    : livingSpouse;

  if (!heir) return null;

  if (successions.length >= AUTONOMY_LIMITS.MAX_SUCCESSIONS_PER_TOWN) successions.shift();
  successions.push({
    fromId: residentId,
    fromName: residentName,
    heirId: heir.id,
    heirName: heir.name,
    job,
    day,
  });

  // Update selfJob continuity for the heir if they are a town resident
  const selfJobs = (townState.selfJobs ??= {});
  if (job && job !== 'beggar' && job !== 'guard') selfJobs[heir.id] = job;

  onChronicle?.(
    'dff.autonomy.evSuccession',
    '{heir} inherited the {job} trade of {from} in {town}.',
    { heir: heir.name, job, from: residentName, town: townName },
  );

  return { heirId: heir.id, heirName: heir.name, job };
}

/**
 * Advances one in-game day of autonomous NPC family life in a town:
 *  1. Unmarried adults may marry (forming a shared household & home door).
 *  2. Married couples may have a child.
 *  3. Children reaching age 16 come of age and join the town's adult population (`onComeOfAge`).
 *  4. Elderly residents (>= 68) have a gentle annual mortality roll triggering succession.
 *
 * @param {any} townState
 * @param {{
 *   townKey: string,
 *   townName: string,
 *   day: number,
 *   baseDay?: number,
 *   souls: Array<{ id: string, seed: number, name: string, job?: string, home?: number | null }>,
 *   prosperous?: boolean,
 *   onComeOfAge?: (townKey: string, child: { id: string, name: string, seed: number }) => void,
 *   onElderDeath?: (townKey: string, residentId: string) => void,
 *   onChronicle?: (textKey: string, fallback: string, params: Record<string, any>) => void,
 * }} ctx
 * @returns {{ married: number, born: number, grown: number, succeeded: number }}
 */
export function tickTownFamiliesDay(townState, ctx) {
  const { townKey, townName, day, baseDay = 0, souls, prosperous = true, onComeOfAge, onElderDeath, onChronicle } = ctx;
  const marriages = (townState.marriages ??= []);
  const children = (townState.children ??= []);
  const elderDead = (townState.elderDead ??= {});
  const migrated = townState.migrated ?? {};
  let married = 0;
  let born = 0;
  let grown = 0;
  let succeeded = 0;

  const marriedSet = new Set();
  for (const m of marriages) {
    marriedSet.add(m.a);
    marriedSet.add(m.b);
  }

  // 1. Autonomous NPC-to-NPC marriage (checked every 5 days per town)
  if (
    day % 5 === 0 &&
    marriages.length < AUTONOMY_LIMITS.MAX_MARRIAGES_PER_TOWN &&
    souls.length >= 2
  ) {
    const eligible = souls.filter((s) => {
      if (!s || marriedSet.has(s.id) || elderDead[s.id] || migrated[s.id]) return false;
      const age = ageOfNpc(s.seed, day, baseDay);
      return age >= MARRY_MIN_AGE && age <= MARRY_MAX_AGE;
    });
    const roll = mix(mix(day, townKey.length + (eligible[0]?.seed ?? 1)), 0x6d617272) % 100;
    if (eligible.length >= 2 && roll < (prosperous ? 22 : 10)) {
      const a = eligible[roll % eligible.length];
      const b = eligible[(roll + 1) % eligible.length];
      if (a && b && a.id !== b.id) {
        const surname = surnameOf(a.name);
        marriages.push({
          a: a.id,
          b: b.id,
          aName: a.name,
          bName: b.name,
          surname,
          home: a.home ?? b.home ?? null,
          day,
        });
        marriedSet.add(a.id);
        marriedSet.add(b.id);
        married++;
        pushThought(a, { tag: 'married', label: `wed ${b.name} in ${townName}`, delta: -34, day });
        pushThought(b, { tag: 'married', label: `wed ${a.name} in ${townName}`, delta: -34, day });
        onChronicle?.(
          'dff.autonomy.evMarriage',
          '{a} and {b} wed in {town}, founding House {house}.',
          { a: a.name, b: b.name, town: townName, house: surname },
        );
      }
    }
  }

  // 2. Births for married couples (checked every 10 days)
  if (day % 10 === 0 && marriages.length > 0 && children.length < AUTONOMY_LIMITS.MAX_CHILDREN_PER_TOWN) {
    const m = marriages[mix(day, 0x62697274) % marriages.length];
    if (m && !elderDead[m.a] && !elderDead[m.b]) {
      const existingKids = children.filter((/** @type {any} */ c) => c.parentA === m.a && c.parentB === m.b).length;
      const roll = mix(mix(day, m.day + existingKids), 0x6b6964) % 100;
      if (existingKids < 3 && roll < (prosperous ? 20 : 8)) {
        const cSeed = mix(mix(day, m.day + children.length + 1), 0x6368696c) >>> 0;
        const first = CHILD_FIRST_NAMES[cSeed % CHILD_FIRST_NAMES.length];
        const name = `${first} ${m.surname}`;
        children.push({
          id: `child:${townKey}:${cSeed}`,
          name,
          seed: cSeed,
          parentA: m.a,
          parentB: m.b,
          surname: m.surname,
          birthDay: day,
          grown: false,
        });
        born++;
        pushThought(m.a, { tag: 'child_born', label: `celebrated the birth of ${name}`, delta: -28, day });
        pushThought(m.b, { tag: 'child_born', label: `celebrated the birth of ${name}`, delta: -28, day });
        onChronicle?.(
          'dff.autonomy.evBirth',
          'A child, {child}, was born to {a} and {b} in {town}.',
          { child: name, a: m.aName, b: m.bName, town: townName },
        );
      }
    }
  }

  // 3. Children coming of age (>= 16 years)
  for (const c of children) {
    if (c.grown) continue;
    const age = Math.floor((day - c.birthDay) / AUTONOMY_LIMITS.DAYS_PER_YEAR);
    if (age >= ADULT_AGE) {
      c.grown = true;
      grown++;
      onComeOfAge?.(townKey, { id: c.id, name: c.name, seed: c.seed });
      onChronicle?.(
        'dff.autonomy.evGrown',
        '{child} came of age in {town} and joined the town workforce.',
        { child: c.name, town: townName },
      );
    }
  }

  // 4. Old-age mortality & shop/trade succession (checked every 15 days)
  if (day % 15 === 0 && souls.length > 0) {
    const elders = souls.filter((s) => s && !elderDead[s.id] && !migrated[s.id] && ageOfNpc(s.seed, day, baseDay) >= ELDER_AGE);
    if (elders.length > 0) {
      const pick = elders[mix(day, 0x656c64) % elders.length];
      const age = ageOfNpc(pick.seed, day, baseDay);
      const chance = Math.min(35, 4 + (age - ELDER_AGE) * 2);
      if (mix(mix(pick.seed >>> 0, day), 0x70617373) % 100 < chance) {
        onElderDeath?.(townKey, pick.id);
        const heir = resolveResidentSuccession(townState, {
          residentId: pick.id,
          residentName: pick.name,
          job: pick.job ?? 'labourer',
          townName,
          day,
          cause: 'age',
          onChronicle,
        });
        if (heir) succeeded++;
      }
    }
  }

  return { married, born, grown, succeeded };
}
