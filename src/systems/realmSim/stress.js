// @ts-check
// THE REALM SIMULATION, RULER STRESS & MENTAL BREAKS (Daggerfall Ultimate): trait-driven stress (0..300) with 3 break thresholds (100/200/300). Pure.
import { alive, dice } from './characters.js';
import { councilBonuses } from './council.js';
import { dynastyLegacyBonuses } from './legacies.js';
import { lifestyleModifiers } from './lifestyles.js';
import { remember } from './opinions.js';
import { die } from './succession.js';
import { vassalsOf } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Character} Character @typedef {import('./types.d.ts').Event} Event */

export const STRESS_MAX = 300;

/** Current stress level: 0 (<100), 1 (100..199), 2 (200..299), 3 (300). */
export const stressLevelOf = (/** @type {Character|null|undefined} */ c) => {
  const v = c?.stress ?? 0;
  return v >= 300 ? 3 : v >= 200 ? 2 : v >= 100 ? 1 : 0;
};

/**
 * Computes trait-linked stress delta for a named political action.
 * TRAITS indices (courtLaw.js): 0 brave, 1 craven, 2 generous, 3 greedy, 4 honest, 5 deceitful,
 * 6 just, 7 arbitrary, 8 calm, 9 wrathful, 10 ambitious, 11 content, 12 trusting, 13 paranoid, 14 kind, 15 cruel.
 */
export function stressDeltaForAction(/** @type {Character} */ c, /** @type {string} */ action) {
  const has = (/** @type {number} */ t) => c.traits.includes(t);
  let delta = 0;
  if (action === 'murder' || action === 'hook' || action === 'claim') {
    if (has(4)) delta += 30; // Honest
    if (has(6)) delta += 25; // Just
    if (has(14)) delta += 25; // Kind
    if (has(5)) delta -= 10; // Deceitful
  } else if (action === 'declareWar') {
    if (has(1)) delta += 30; // Craven
    if (has(11)) delta += 20; // Content
    if (has(14)) delta += 15; // Kind
    if (has(0)) delta -= 10; // Brave
  } else if (action === 'gift') {
    if (has(3)) delta += 20; // Greedy
    if (has(2)) delta -= 15; // Generous
  } else if (action === 'execute') {
    if (has(14)) delta += 35; // Kind
    if (has(6)) delta += 15; // Just
    if (has(15)) delta -= 15; // Cruel
  } else if (action === 'blackmailed') {
    delta += has(13) ? 35 : has(8) ? 15 : 25;
  } else if (action === 'secretExposed') {
    delta += has(4) ? 20 : 35;
  } else if (action === 'lostTitle') {
    delta += has(10) ? 40 : has(11) ? 10 : 25;
  }
  return delta;
}

/** Applies a stress change and triggers a mental break if crossing 100, 200, or 300. */
export function addStress(/** @type {RealmState} */ s, /** @type {Character} */ c, /** @type {number} */ delta, /** @type {Event[]|null} */ out = null) {
  if (!alive(c) || !delta) return 0;
  let effDelta = delta;
  if (effDelta > 0) {
    const lfMult = lifestyleModifiers(s, c.id).stressGainMult;
    const legMult = c.houseId ? dynastyLegacyBonuses(s, c.houseId).stressGainMult : 1;
    effDelta = Math.max(0.5, effDelta * lfMult * legMult);
  }
  const prev = c.stress ?? 0;
  const prevLvl = stressLevelOf(c);
  const next = Math.max(0, Math.min(STRESS_MAX, Math.round((prev + effDelta) * 10) / 10));
  if (next > 0) c.stress = next; else delete c.stress;
  const nextLvl = stressLevelOf(c);
  if (nextLvl > prevLvl) {
    mentalBreak(s, c, nextLvl, out);
  }
  return next;
}

/** Applies trait-linked stress for an action. */
export function applyActionStress(/** @type {RealmState} */ s, /** @type {Character} */ c, /** @type {string} */ action, /** @type {Event[]|null} */ out = null) {
  const d = stressDeltaForAction(c, action);
  return d ? addStress(s, c, d, out) : (c.stress ?? 0);
}

/** Monthly passive stress relief from Calm/Content traits and Court Mage. */
export function monthlyStressRelief(/** @type {RealmState} */ s, /** @type {Character} */ c) {
  if (!c.stress || c.stress <= 0) return;
  const bonus = councilBonuses(s, c.id).courtMageStressRelief;
  const traitRelief = (c.traits.includes(8) ? 4 : 0) + (c.traits.includes(11) ? 3 : 0) - (c.traits.includes(13) ? 2 : 0);
  const relief = Math.max(1, 2 + traitRelief + bonus);
  const next = Math.max(0, Math.round((c.stress - relief) * 10) / 10);
  if (next > 0) c.stress = next; else delete c.stress;
}

function mentalBreak(/** @type {RealmState} */ s, /** @type {Character} */ c, /** @type {number} */ level, /** @type {Event[]|null} */ out) {
  let effect = 'cope';
  if (level === 1) {
    // Level 1: lavish spending or lashing out
    const spend = Math.min(c.gold, 80);
    if (spend > 0) { c.gold -= spend; effect = 'splurge'; }
    else { effect = 'lash_out'; for (const v of vassalsOf(s, c.id).slice(0, 3)) remember(s, v, c.id, 'stress', -10); }
    c.stress = Math.max(0, (c.stress ?? 100) - 35);
  } else if (level === 2) {
    // Level 2: dread spike and vassal resentment
    c.dread = Math.min(100, c.dread + 15);
    for (const v of vassalsOf(s, c.id).slice(0, 5)) remember(s, v, c.id, 'stress', -18);
    effect = 'tyrant_outburst';
    c.stress = Math.max(0, (c.stress ?? 200) - 50);
  } else {
    // Level 3: heart failure risk (unless kept) or severe collapse
    if (!c.kept && dice(s, c.seed, 0x573, 100) < 45) {
      effect = 'heart_failure';
      if (out) out.push({ t: 'stressBreak', day: s.day, region: c.region, who: c.seed, name: c.name, level, effect });
      die(s, c, 'stress', undefined, out ?? []);
      return;
    }
    c.infirm = true;
    c.stress = 160;
    effect = 'collapse';
  }
  if (out) out.push({ t: 'stressBreak', day: s.day, region: c.region, who: c.seed, name: c.name, level, effect });
}
