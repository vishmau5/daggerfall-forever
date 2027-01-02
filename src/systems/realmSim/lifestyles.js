// @ts-check
// THE REALM SIMULATION — CK3 LIFESTYLE SKILL TREES & PERKS (Daggerfall Ultimate):
// 5 tracks (Diplomacy, Martial, Stewardship, Intrigue, Learning) with monthly XP accumulation,
// unlockable perks, and active perk actions (Golden Obligations, Meritocracy, Truth is Relative).
// Pure & headless: zero DOM, zero window, zero Math.random.
import lifestylesJson from '../../../data/grand-strategy/lifestyles.json' with { type: 'json' };
import { alive, isPlayer } from './characters.js';
import { remember } from './opinions.js';
import { claim, liegeOf, primary } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Event} Event */

export const LIFESTYLE_DATA = Object.freeze(lifestylesJson);
export const LIFESTYLE_TRACKS = Object.freeze(LIFESTYLE_DATA.tracks);
export const BASE_MONTHLY_XP = Number(LIFESTYLE_DATA.baseMonthlyXp ?? 25);
export const PERK_COST_XP = Number(LIFESTYLE_DATA.perkCostXp ?? 100);

/** Lookup a lifestyle track definition by ID. */
export function lifestyleTrackOf(/** @type {string} */ trackId) {
  return LIFESTYLE_TRACKS.find((t) => t.id === trackId) ?? null;
}

/** Lookup a perk definition and its parent track by perk ID. */
export function perkDefOf(/** @type {string} */ perkId) {
  for (const tr of LIFESTYLE_TRACKS) {
    const p = tr.perks.find((x) => x.id === perkId);
    if (p) return { track: tr, perk: p };
  }
  return null;
}

/** Ensures a ruler's lifestyle progress record exists on `s.lifestyles`. */
export function ensureLifestyle(/** @type {RealmState} */ s, /** @type {string} */ charId) {
  const map = (s.lifestyles ??= {});
  if (!map[charId]) {
    map[charId] = {
      focus: 'stewardship',
      xp: { diplomacy: 0, martial: 0, stewardship: 0, intrigue: 0, learning: 0 },
      perks: [],
    };
  }
  return map[charId];
}

/** Sets the active Lifestyle focus track for `charId`. */
export function chooseLifestyle(/** @type {RealmState} */ s, /** @type {string} */ charId, /** @type {string} */ trackId, /** @type {Event[]|null} */ out = null) {
  if (!lifestyleTrackOf(trackId)) return false;
  const lf = ensureLifestyle(s, charId);
  lf.focus = trackId;
  if (out) out.push({ t: 'lifestyleChosen', day: s.day, charId, trackId });
  return true;
}

/** Checks whether `charId` has unlocked `perkId`. */
export function hasPerk(/** @type {RealmState} */ s, /** @type {string} */ charId, /** @type {string} */ perkId) {
  return Boolean(s.lifestyles?.[charId]?.perks?.includes(perkId));
}

/** Computes aggregate passive modifiers from `charId`'s focus and unlocked perks. */
export function lifestyleModifiers(/** @type {RealmState} */ s, /** @type {string} */ charId) {
  const lf = s.lifestyles?.[charId];
  const mods = {
    opinionBonus: 0,
    giftOpinionMult: 1,
    renownMult: 1,
    levyMult: 1,
    maaDamageMult: 1,
    knightProwess: 0,
    taxMult: 1,
    schemePower: 0,
    dreadGain: 0,
    stressGainMult: 1,
    xpMult: 1,
    innovationMult: 1,
    canCashHooks: false,
    canClaimLiege: false,
    canFabricateHooks: false,
  };
  if (!lf) return mods;
  const apply = (/** @type {Record<string, any>|undefined} */ m) => {
    if (!m) return;
    if (m.opinionBonus) mods.opinionBonus += m.opinionBonus;
    if (m.giftOpinionMult) mods.giftOpinionMult *= m.giftOpinionMult;
    if (m.renownMult) mods.renownMult *= m.renownMult;
    if (m.levyMult) mods.levyMult *= m.levyMult;
    if (m.maaDamageMult) mods.maaDamageMult *= m.maaDamageMult;
    if (m.knightProwess) mods.knightProwess += m.knightProwess;
    if (m.taxMult) mods.taxMult *= m.taxMult;
    if (m.schemePower) mods.schemePower += m.schemePower;
    if (m.dreadGain) mods.dreadGain += m.dreadGain;
    if (m.stressGainMult) mods.stressGainMult *= m.stressGainMult;
    if (m.xpMult) mods.xpMult *= m.xpMult;
    if (m.innovationMult) mods.innovationMult *= m.innovationMult;
    if (m.canCashHooks) mods.canCashHooks = true;
    if (m.canClaimLiege) mods.canClaimLiege = true;
    if (m.canFabricateHooks) mods.canFabricateHooks = true;
  };
  apply(lifestyleTrackOf(lf.focus)?.focusBonus);
  for (const pid of lf.perks) apply(perkDefOf(pid)?.perk.mods);
  return mods;
}

/** Unlocks a perk if `charId` has enough XP in that track and owns any lower-tier prerequisite. */
export function unlockPerk(/** @type {RealmState} */ s, /** @type {string} */ charId, /** @type {string} */ perkId, /** @type {Event[]|null} */ out = null) {
  const found = perkDefOf(perkId);
  if (!found) return { ok: false, reason: 'Unknown perk.' };
  const lf = ensureLifestyle(s, charId);
  if (lf.perks.includes(perkId)) return { ok: false, reason: 'Perk already unlocked.' };
  const prevTier = found.track.perks.find((p) => p.tier === found.perk.tier - 1);
  if (prevTier && !lf.perks.includes(prevTier.id)) {
    return { ok: false, reason: `Requires ${prevTier.name} first.` };
  }
  const curXp = lf.xp[found.track.id] ?? 0;
  if (curXp < PERK_COST_XP) return { ok: false, reason: `Need ${PERK_COST_XP} ${found.track.name} XP (have ${Math.floor(curXp)}).` };
  lf.xp[found.track.id] = curXp - PERK_COST_XP;
  lf.perks.push(perkId);
  if (out) out.push({ t: 'perkUnlocked', day: s.day, charId, trackId: found.track.id, perkId, perkName: found.perk.name });
  return { ok: true, perk: found.perk };
}

/** Monthly Lifestyle XP tick for tracked rulers (player + active AI rulers with records). */
export function monthlyLifestyles(/** @type {RealmState} */ s, /** @type {Event[]|null} */ out = null) {
  if (!s.lifestyles) return;
  for (const [charId, lf] of Object.entries(s.lifestyles)) {
    const ch = !isPlayer(charId) ? s.chars[charId] : null;
    if (ch && !alive(ch)) continue;
    const tr = lifestyleTrackOf(lf.focus);
    if (!tr) continue;
    const mods = lifestyleModifiers(s, charId);
    const skillVal = ch ? (/** @type {any} */ (ch.skills)?.[lf.focus] ?? 10) : 12;
    const gain = Math.round(BASE_MONTHLY_XP * (1 + skillVal * 0.02) * mods.xpMult);
    lf.xp[lf.focus] = Math.min(1000, (lf.xp[lf.focus] ?? 0) + gain);
    if (out && lf.xp[lf.focus] >= PERK_COST_XP) {
      out.push({ t: 'lifestylePerkReady', day: s.day, charId, trackId: lf.focus, xp: lf.xp[lf.focus] });
    }
  }
}

/**
 * Stewardship Perk Action — Golden Obligations:
 * Consume a Hook held by `actorId` on `targetId` to demand an immediate Gold payment.
 */
export function useGoldenObligations(/** @type {RealmState} */ s, /** @type {string} */ actorId, /** @type {string} */ targetId, /** @type {Event[]|null} */ out = null, /** @type {{ giveGold?: (n: number) => void }|null} */ goldPort = null) {
  if (!hasPerk(s, actorId, 'golden_obligations')) return { ok: false, gold: 0, reason: 'Requires Golden Obligations perk.' };
  const idx = (s.hooks ?? []).findIndex((h) => h.by === actorId && h.on === targetId);
  if (idx < 0) return { ok: false, gold: 0, reason: 'No active Hook on this noble.' };
  const hook = s.hooks[idx];
  const target = !isPlayer(targetId) ? s.chars[targetId] : null;
  const base = hook.strong ? 220 : 120;
  const paid = target ? Math.max(40, Math.min(base, Math.round(target.gold * 0.6) || base)) : base;
  if (target) target.gold = Math.max(0, target.gold - paid);
  const actor = !isPlayer(actorId) ? s.chars[actorId] : null;
  if (isPlayer(actorId) && goldPort?.giveGold) goldPort.giveGold(paid);
  else if (actor) actor.gold += paid;
  s.hooks.splice(idx, 1);
  if (target) remember(s, targetId, actorId, 'extorted', -15);
  if (out) out.push({ t: 'goldenObligations', day: s.day, actorId, targetId, gold: paid, strong: !!hook.strong });
  return { ok: true, gold: paid };
}

/**
 * Stewardship Perk Action — Meritocracy:
 * Press a forged claim on your current liege's primary title.
 */
export function claimLiegeTitle(/** @type {RealmState} */ s, /** @type {string} */ actorId, /** @type {Event[]|null} */ out = null) {
  if (!hasPerk(s, actorId, 'meritocracy')) return { ok: false, titleId: null, reason: 'Requires Meritocracy perk.' };
  const liegeId = liegeOf(s, actorId);
  if (!liegeId) return { ok: false, titleId: null, reason: 'You have no liege whose title can be claimed.' };
  const liegeTitle = primary(s, liegeId);
  if (!liegeTitle) return { ok: false, titleId: null, reason: 'Liege holds no primary title.' };
  claim(liegeTitle, actorId, 'forged', s.day);
  if (!isPlayer(liegeId) && s.chars[liegeId]) remember(s, liegeId, actorId, 'claimed_throne', -30);
  if (out) out.push({ t: 'meritocracyClaim', day: s.day, actorId, liegeId, titleId: liegeTitle.id, region: liegeTitle.region });
  return { ok: true, titleId: liegeTitle.id };
}

/**
 * Intrigue Perk Action — Truth is Relative:
 * Fabricate a Hook on any living noble in the realm.
 */
export function fabricateHook(/** @type {RealmState} */ s, /** @type {string} */ actorId, /** @type {string} */ targetId, /** @type {Event[]|null} */ out = null) {
  if (!hasPerk(s, actorId, 'truth_is_relative')) return { ok: false, reason: 'Requires Truth is Relative perk.' };
  if (actorId === targetId) return { ok: false, reason: 'Cannot fabricate a hook on yourself.' };
  if (!isPlayer(targetId) && !alive(s.chars[targetId])) return { ok: false, reason: 'Target noble is not alive.' };
  const exists = (s.hooks ?? []).some((h) => h.by === actorId && h.on === targetId);
  if (exists) return { ok: false, reason: 'You already hold a Hook on this noble.' };
  const strong = hasPerk(s, actorId, 'schemer');
  s.hooks.push({ by: actorId, on: targetId, strong, since: s.day });
  if (out) out.push({ t: 'hookFabricated', day: s.day, actorId, targetId, strong });
  return { ok: true, strong };
}
