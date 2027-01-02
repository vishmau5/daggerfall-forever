// @ts-check
// THE REALM SIMULATION, A DAY (Daggerfall Ultimate): schemes move every day; each person has one day of the month on which they age, marry and decide, so no day
// of the month is heavier than another. A generator: it stops after every few people, and whoever runs it says how long it may go on. Pure.
import { dailyActivities, startActivity } from './activities.js';
import { formMarriageAlliance, pruneAlliances } from './alliances.js';
import { dailyArmiesAndSieges, monthlyArmies } from './armies.js';
import { ADULT, MONTH, YEAR, ageOf, alive, bear, childrenOf, deathOdds, dice, forget, isPlayer, KIDS_MOST, make, seedOfSex, wed } from './characters.js';
import { derivePersonality } from './ck3Ai.js';
import { decayAE, updateCoalitions } from './coalitions.js';
import { recordChronicleFrame } from './chronicle.js';
import { monthlyControl } from './control.js';
import { CROWN_AUTHORITY_LEVELS, crownAuthorityOf, setCrownAuthority } from './contracts.js';
import { councilBonuses, manageCouncil } from './council.js';
import { checkDilemmas, dailyDilemmaFollowUps } from './dilemmas.js';
import { dailyDomainTick, monthlyDomainAndTech } from './domain.js';
import { yearlyTick } from './dynasties.js';
import { estateModifiers, monthlyEstates } from './estates.js';
import { processCrossSystemCascades } from './eventBus.js';
import { LEGACY_TRACKS, dynastyLegacyBonuses, ensureDynastyLegacy, monthlyDynastyRenown, unlockDynastyLegacy } from './legacies.js';
import { LIFESTYLE_TRACKS, PERK_COST_XP, chooseLifestyle, ensureLifestyle, lifestyleModifiers, monthlyLifestyles, unlockPerk } from './lifestyles.js';
import { ensureMaa, recruitMaa } from './maaKnights.js';
import { monthlyOutlawTick } from './outlaw.js';
import { monthlyNumidium } from './numidium.js';
import { opinion, remember, wear } from './opinions.js';
import { addSecret, maybeSeedSecret, spymasterSweep } from './secrets.js';
import { align } from './state.js';
import * as Schemes from './schemes.js';
import * as Factions from './factions.js';
import { applyActionStress, monthlyStressRelief } from './stress.js';
import { die } from './succession.js';
import { dId, heldBy, index, liegeOf, primary, vassalsOf } from './titles.js';
import { monthlyTrade } from './trade.js';
import { checkVictory } from './victory.js';
import * as Wars from './wars.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Snapshot} Snapshot @typedef {import('./types.d.ts').Event} Event @typedef {import('./types.d.ts').Character} Character */
const EACH = 4;

/** One person's month. */
function month(/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {Character} */ c, /** @type {Event[]} */ out) {
  const age = ageOf(s, c);
  const mortRate = Number(s.rules?.mortalityRate ?? 1);
  if (!c.kept && dice(s, c.seed, 0xdea, 10000) < deathOdds(age, !!c.infirm) * 10 * mortRate) { die(s, c, 'age', undefined, out); return; }
  const top = primary(s, c.id);
  if (c.dread > 0) c.dread = Math.max(0, c.dread - 0.5);
  monthlyStressRelief(s, c);
  life(s, c, age, top?.tier !== undefined && top.tier !== 'county', out);
  if (!top || age < ADULT) return;
  const cnBonus = councilBonuses(s, c.id);
  const lfTax = lifestyleModifiers(s, c.id).taxMult;
  const legTax = c.houseId ? dynastyLegacyBonuses(s, c.houseId).taxMult : 1;
  const taxMult = (top.region >= 0 ? estateModifiers(s, top.region).taxYieldMult * (0.25 + 0.75 * ((s.control?.[top.region] ?? 80) / 100)) : 1) * lfTax * legTax;
  const gross = Math.round((top.tier === 'county' ? 12 : 60) * (0.6 + c.skills.stewardship / 20) * cnBonus.stewardGoldMult * taxMult);
  let net = gross;
  // Feudal contract.tax transfer from vassal to liege (floored by liege's Crown Authority minTax)
  const liegeTitle = top.liege ? s.titles[top.liege] : null;
  const liegeHolder = liegeTitle?.holder;
  if (liegeHolder && liegeHolder !== c.id && gross > 0) {
    const caMin = /** @type {any} */ (CROWN_AUTHORITY_LEVELS)[crownAuthorityOf(s, liegeHolder)]?.minTax ?? 0.1;
    const rate = Math.max(caMin, top.contract?.tax ?? 0.1);
    const tribute = Math.max(0, Math.min(gross, Math.round(gross * rate)));
    net = gross - tribute;
    if (!isPlayer(liegeHolder) && s.chars[liegeHolder] && alive(s.chars[liegeHolder])) {
      s.chars[liegeHolder].gold = Math.min(20000, s.chars[liegeHolder].gold + tribute);
    }
  }
  c.gold = Math.min(20000, c.gold + net);
  if (top.tier !== 'county') {
    manageCouncil(s, snap, c.id, out);
    maybeSeedSecret(s, c.id);
    spymasterSweep(s, c.id, out);
    Factions.weigh(s, snap, c.id, out);
    aiCk3Month(s, snap, c, top, out);
    if (Wars.consider(s, snap, c.id, out)) return;
  }
  decide(s, snap, c, top.tier !== 'county', out);
}

/** Deterministic AI ruler adoption of Lifestyles, Perks, Men-at-Arms, Activities, Crown Authority & Dynasty Legacies. */
function aiCk3Month(/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {Character} */ c, /** @type {import('./types.d.ts').Title} */ top, /** @type {Event[]} */ out) {
  const p = derivePersonality(c);
  // 1) Choose Lifestyle focus & unlock perks when XP >= PERK_COST_XP
  if (!s.lifestyles?.[c.id]) {
    const focus = p.archetype === 'conqueror' ? 'martial'
      : p.archetype === 'schemer' ? 'intrigue'
      : p.archetype === 'vulture' ? 'stewardship'
      : p.archetype === 'honorable' ? 'diplomacy'
      : 'learning';
    chooseLifestyle(s, c.id, focus, out);
  }
  const lf = ensureLifestyle(s, c.id);
  const tr = LIFESTYLE_TRACKS.find((x) => x.id === lf.focus);
  if (tr && (lf.xp[lf.focus] ?? 0) >= PERK_COST_XP) {
    const nextPerk = tr.perks.find((pk) => !lf.perks.includes(pk.id));
    if (nextPerk) unlockPerk(s, c.id, nextPerk.id, out);
  }
  // 2) Hire Men-at-Arms regiments when wealthy
  const regs = ensureMaa(s, c.id);
  if (regs.length < 3 && c.gold >= 380 && dice(s, c.seed, 0xc31, 100) < (p.boldness >= 15 ? 25 : 12)) {
    const kind = p.boldness >= 25 ? 'heavy_cav' : p.rationality >= 15 ? 'pikemen' : regs.length === 2 ? 'siege' : 'archers';
    recruitMaa(s, c.id, kind, out);
  }
  // 3) Host Activities (Feast / Hunt / Tournament) when stressed or wealthy
  const busyAct = (s.activities ?? []).some((a) => a.hostId === c.id && a.phase !== 'done');
  if (!busyAct && ((c.stress ?? 0) >= 35 || c.gold >= 480) && dice(s, c.seed, 0xc32, 100) < ((c.stress ?? 0) >= 35 ? 30 : 10)) {
    const kind = p.boldness >= 25 && c.gold >= 240 ? 'tournament' : p.archetype === 'honorable' ? 'feast' : 'hunt';
    startActivity(s, c.id, kind, top.region, { originRegion: top.region, beside: snap.beside }, out);
  }
  // 4) Adjust Crown Authority periodically based on personality
  if (dice(s, c.seed, 0xc33, 100) < 6) {
    const ca = crownAuthorityOf(s, c.id);
    if ((p.boldness >= 20 || p.greed >= 20) && ca < 4) setCrownAuthority(s, c.id, ca + 1, out);
    else if (p.honor >= 30 && ca > 2) setCrownAuthority(s, c.id, ca - 1, out);
  }
  // 5) Unlock Dynasty Legacies when House Renown suffices
  if (c.houseId) {
    const dl = ensureDynastyLegacy(s, c.houseId);
    const prefTrack = p.archetype === 'conqueror' ? 'warfare'
      : p.archetype === 'schemer' || p.archetype === 'vulture' ? 'guile'
      : p.archetype === 'honorable' ? 'law'
      : 'blood';
    const spec = LEGACY_TRACKS.find((t) => t.id === prefTrack) ?? LEGACY_TRACKS[0];
    const nextTier = spec.tiers.find((t) => t.tier === (dl.tracks[spec.id] ?? 0) + 1);
    if (nextTier && dl.renown >= nextTier.cost) unlockDynastyLegacy(s, c.houseId, spec.id, out);
  }
}

/** Marriages (forming automatic defensive alliances) and children, in the houses that rule a region. */
function life(/** @type {RealmState} */ s, /** @type {Character} */ c, /** @type {number} */ age, /** @type {boolean} */ rules, /** @type {Event[]} */ out) {
  const noble = rules || [c.father, c.mother].some((p) => p && heldBy(s, p).some((t) => t.tier !== 'county'));
  if (!noble || c.kept || age < 18) return;
  if (!c.spouse && age < 50 && dice(s, c.seed, 0x3ed, 100) < 4) {
    // Another ruling house first, forging an automatic defensive alliance; else a local noble
    const pool = Object.values(s.chars).filter((x) => x !== c && alive(x) && !x.spouse && !x.kept && x.sex !== c.sex && x.region !== c.region && ageOf(s, x) >= 18 && ageOf(s, x) < 45 && [x.father, x.mother].some((p) => p && heldBy(s, p).length));
    const q = pool[dice(s, c.seed, 0x3ee, Math.max(1, pool.length))] ?? make(s, seedOfSex(dice(s, c.seed, 0x3ef, 0x7fffffff), c.sex === 'm' ? 'f' : 'm'), 18 + dice(s, c.seed, 0x3f0, 12), { region: c.region });
    wed(c, q);
    const headA = rules ? c.id : (c.father ?? c.mother ?? c.id);
    const headB = heldBy(s, q.id).some((t) => t.tier !== 'county') ? q.id : (q.father ?? q.mother ?? null);
    if (headA && headB && headA !== headB && s.chars[headA] && s.chars[headB]) {
      remember(s, headA, headB, 'wed', 20);
      remember(s, headB, headA, 'wed', 20);
      formMarriageAlliance(s, headA, headB, [c.id, q.id], out);
    }
  }
  const mate = c.spouse ? s.chars[c.spouse] : null;
  if (rules && alive(mate) && mate && ageOf(s, c.sex === 'f' ? c : mate) < 44 && dice(s, c.seed, 0xb1b, 100) < 3 && childrenOf(s, c.id).length < KIDS_MOST) {
    const child = bear(s, c, mate);
    // Small chance a deceitful/arbitrary ruler conceals an illegitimate heir secret
    if ((c.traits.includes(5) || c.traits.includes(7)) && dice(s, child.seed, 0x11e, 20) === 0) {
      addSecret(s, 'illegitimate_heir', c.id, child.id);
    }
  }
}

/** What a holder does with the month: weighs those they have to do with, and sets one thing going. */
function decide(/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {Character} */ c, /** @type {boolean} */ great, /** @type {Event[]} */ out) {
  const roll = (/** @type {number} */ i, /** @type {number} */ n) => dice(s, c.seed, 0x900 + i, n), has = (/** @type {number} */ t) => c.traits.includes(t), think = (/** @type {string} */ id) => opinion(s, c.id, id, snap.player), of = (/** @type {string} */ id) => opinion(s, id, c.id);
  const liege = liegeOf(s, c.id), serve = vassalsOf(s, c.id), near = great ? (snap.beside[c.region] ?? []).map((r) => s.titles[dId(r)]?.holder).filter((x) => !!x && x !== c.id) : [];
  // A gift to whoever of theirs is nearest to rising
  if (great && c.gold > 400 && (has(2) || roll(0, 4) === 0)) {
    const v = serve.filter((x) => !isPlayer(x)).map((x) => ({ x, n: of(/** @type {string} */ (x)) })).sort((a, b) => a.n - b.n)[0];
    if (v && v.n < -15) {
      c.gold -= 250;
      remember(s, /** @type {string} */ (v.x), c.id, 'gift', 14);
      applyActionStress(s, c, 'gift', out);
    }
  }
  if (!great && roll(1, 4)) return; // a lesser lord plots a few times a year
  if (s.schemes.some((x) => x.by === c.id)) return;
  const all = [...new Set([...(liege ? [liege] : []), ...serve, ...near])].filter((x) => x && (isPlayer(x) || alive(s.chars[/** @type {string} */ (x)]))).slice(0, 30).map((id) => ({ id: /** @type {string} */ (id), n: think(/** @type {string} */ (id)) })).sort((a, b) => a.n - b.n);
  if (!all.length) return;
  const worst = all[0], pick = roll(2, 100);
  const dark = (has(15) ? 14 : 0) + (has(5) ? 9 : 0) + (has(9) ? 5 : 0) + (has(13) ? 4 : 0) - (has(4) ? 20 : 0) - (has(14) ? 20 : 0);
  if (isPlayer(worst.id)) { if (worst.n <= -25 && pick < 20 + dark) out.push({ t: 'plotPlayer', day: s.day, region: c.region, by: c.seed, k: primary(s, c.id)?.place, who: worst.id }); return; }
  if (worst.n <= -50 && pick < 3 + dark / 2) { Schemes.begin(s, 'murder', c.id, worst.id, undefined, out); return; }
  if (worst.n <= -15 && pick < 12 + dark) { Schemes.begin(s, 'hook', c.id, worst.id, undefined, out); return; }
  if (great && (has(10) || pick > 92)) { const t = near.map((x) => primary(s, /** @type {string} */ (x))).find((x) => x && x.tier !== 'county' && !isPlayer(x.holder) && !x.claims.some((q) => q.by === c.id) && think(/** @type {string} */ (x.holder)) < 20); if (t) { Schemes.begin(s, 'claim', c.id, /** @type {string} */ (t.holder), dId(t.region), out); return; } }
  const win = [...(liege && !isPlayer(liege) ? [liege] : []), ...serve.filter((x) => !isPlayer(x))].map((x) => ({ x: /** @type {string} */ (x), n: of(/** @type {string} */ (x)) })).filter((x) => x.n < 30).sort((a, b) => a.n - b.n)[0];
  if (win && pick < 55 + c.skills.diplomacy) Schemes.begin(s, 'sway', c.id, win.x, undefined, out);
}

/** @param {RealmState} s @param {Snapshot} snap @param {Event[]} out */
export function* dayOf(s, snap, out) {
  s.day = snap.day;
  align(s, snap); index(s);
  yield;
  const turn = ((s.day % MONTH) + MONTH) % MONTH; let n = 0;
  for (const c of Object.values(s.chars)) { if (!alive(c) || c.seed % MONTH !== turn) continue; month(s, snap, c, out); if (++n % EACH === 0) yield; }
  Schemes.day(s, out); yield;
  Factions.day(s, out); Wars.day(s, snap, out); dailyArmiesAndSieges(s, snap, out); dailyDomainTick(s, out); dailyActivities(s, out); dailyDilemmaFollowUps(s, out); yield;
  if (turn === 0) {
    wear(s);
    pruneAlliances(s);
    monthlyEstates(s, out);
    monthlyTrade(s, out);
    monthlyControl(s, out);
    updateCoalitions(s, snap, out);
    monthlyArmies(s, snap, out);
    monthlyDomainAndTech(s, out);
    monthlyLifestyles(s, out);
    monthlyDynastyRenown(s, out);
    monthlyOutlawTick(s, out);
    monthlyNumidium(s, out);
    checkDilemmas(s, snap, out);
    checkVictory(s, out);
    yield;
  }
  if (s.day % YEAR === 0) {
    yearlyTick(s, out);
    decayAE(s);
    forget(s);
    index(s);
    recordChronicleFrame(s);
  }
  processCrossSystemCascades(s, out);
}
