// @ts-check
// THE REALM SIMULATION — INTERACTIVE CK3 DILEMMAS (Daggerfall Ultimate):
// Pure headless generator and resolver for interactive political dilemma events:
//   1) `council_demand`   — an excluded Powerful Vassal demands a council seat;
//   2) `spymaster_secret` — your Spymaster uncovers a rival or vassal's dark secret;
//   3) `guild_ultimatum`  — an influential, disgruntled Guild Estate issues an ultimatum.
// Pending dilemmas pause the scheduler clock until answered. Zero DOM, zero Math.random.
import dilemmasJson from '../../../data/grand-strategy/dilemmas.json' with { type: 'json' };
import { alive, dice, isPlayer } from './characters.js';
import { shiftControl } from './control.js';
import { COUNCIL_ROLES, appoint, powerfulVassals } from './council.js';
import { ESTATE_KINDS, ensureEstates, shiftEstate } from './estates.js';
import { addHouseRenown } from './legacies.js';
import { remember } from './opinions.js';
import { addSecret, blackmailSecret, exposeSecret } from './secrets.js';
import { addStress } from './stress.js';
import { dId, vassalsOf } from './titles.js';

export const DILEMMA_CATALOG = Object.freeze(dilemmasJson.dilemmas);

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Snapshot} Snapshot @typedef {import('./types.d.ts').Event} Event @typedef {import('./types.d.ts').Dilemma} Dilemma @typedef {import('./types.d.ts').DilemmaKind} DilemmaKind @typedef {import('./types.d.ts').CouncilRole} CouncilRole @typedef {import('./types.d.ts').EstateKind} EstateKind */

export const DILEMMA_COOLDOWN_DAYS = 90;
export const MAX_PENDING_DILEMMAS = 3;

const BEST_ROLE_FOR = (/** @type {any} */ c) => {
  const skills = c?.skills ?? {};
  const pairs = /** @type {[CouncilRole, number][]} */ ([
    ['chancellor', skills.diplomacy ?? 5],
    ['marshal', skills.martial ?? 5],
    ['steward', skills.stewardship ?? 5],
    ['spymaster', skills.intrigue ?? 5],
    ['courtMage', skills.learning ?? 5],
  ]);
  pairs.sort((a, b) => b[1] - a[1]);
  return pairs[0][0];
};

/** Ensures `s.pendingDilemmas` exists. */
export function ensureDilemmas(/** @type {RealmState} */ s) {
  if (!Array.isArray(s.pendingDilemmas)) s.pendingDilemmas = [];
  return s.pendingDilemmas;
}

/** Whether any dilemma is currently awaiting an answer (pauses the sim clock). */
export function hasPendingDilemma(/** @type {RealmState|null|undefined} */ s) {
  return !!s && Array.isArray(s.pendingDilemmas) && s.pendingDilemmas.length > 0;
}

/** Builds a `council_demand` dilemma if an excluded powerful vassal or regional noble is available. */
function buildCouncilDemand(/** @type {RealmState} */ s, /** @type {Snapshot|null} */ snap, /** @type {number} */ region, force = false) {
  const title = s.titles[dId(region)];
  const liegeId = title?.holder;
  if (!liegeId) return null;
  const cn = s.councils?.[liegeId] ?? {};
  const seated = new Set(Object.values(cn).filter(Boolean));
  const pvs = powerfulVassals(s, snap, liegeId);
  let claimantId = pvs.find((id) => !seated.has(id) && !isPlayer(id) && alive(s.chars[id])) ?? null;
  if (!claimantId && force) {
    claimantId = vassalsOf(s, liegeId).find((id) => !isPlayer(id) && alive(s.chars[id]))
      ?? Object.values(s.chars).find((c) => alive(c) && c.region === region && c.id !== liegeId)?.id
      ?? null;
  }
  if (!claimantId) return null;
  const claimant = s.chars[claimantId];
  const role = COUNCIL_ROLES.find((r) => !cn[r]) ?? BEST_ROLE_FOR(claimant);
  return /** @type {Dilemma} */ ({
    id: s.next++,
    kind: 'council_demand',
    day: s.day,
    region,
    actorId: claimantId,
    liegeId,
    role,
    options: ['grant', 'refuse', 'bribe'],
  });
}

/** Builds a `spymaster_secret` dilemma from an unexposed secret (seeding one if `force`). */
function buildSpymasterSecret(/** @type {RealmState} */ s, /** @type {number} */ region, /** @type {string} */ playerId, force = false) {
  const title = s.titles[dId(region)];
  const liegeId = title?.holder ?? null;
  let sec = (s.secrets ?? []).find((x) => !x.exposed && alive(s.chars[x.owner]) && s.chars[x.owner].region === region);
  if (!sec) sec = (s.secrets ?? []).find((x) => !x.exposed && alive(s.chars[x.owner]));
  if (!sec && force) {
    const target = Object.values(s.chars).find((c) => alive(c) && c.region === region && c.id !== liegeId)
      ?? Object.values(s.chars).find((c) => alive(c));
    if (target) sec = addSecret(s, 'daedric_pact', target.id);
  }
  if (!sec) return null;
  if (!sec.knownBy.includes(playerId)) sec.knownBy.push(playerId);
  return /** @type {Dilemma} */ ({
    id: s.next++,
    kind: 'spymaster_secret',
    day: s.day,
    region: s.chars[sec.owner]?.region ?? region,
    actorId: sec.owner,
    liegeId: playerId,
    secretId: sec.id,
    secretKind: sec.kind,
    options: ['blackmail', 'expose', 'bury'],
  });
}

/** Builds a `guild_ultimatum` dilemma for a high-influence, disgruntled Guild Estate. */
function buildGuildUltimatum(/** @type {RealmState} */ s, /** @type {number} */ region, force = false) {
  const est = ensureEstates(s, region);
  let picked = /** @type {EstateKind|null} */ (null);
  let worstScore = Infinity;
  for (const kind of ESTATE_KINDS) {
    const row = est[kind];
    if (!force && (row.loyalty > 45 || row.influence < 50)) continue;
    const score = row.loyalty - row.influence * 0.5;
    if (score < worstScore) { worstScore = score; picked = kind; }
  }
  if (!picked && force) picked = 'mages';
  if (!picked) return null;
  return /** @type {Dilemma} */ ({
    id: s.next++,
    kind: 'guild_ultimatum',
    day: s.day,
    region,
    estate: picked,
    options: ['concede', 'crackdown', 'negotiate'],
  });
}

/**
 * Triggers a specific CK3 dilemma immediately (used by console commands and tests).
 * Pushes onto `s.pendingDilemmas`, pausing the scheduler until resolved.
 */
export function triggerDilemma(/** @type {RealmState} */ s, /** @type {DilemmaKind} */ kind, /** @type {number} */ region, /** @type {Event[]|null} */ out = null, /** @type {string} */ playerId = 'P:0', /** @type {Snapshot|null} */ snap = null) {
  const list = ensureDilemmas(s);
  if (list.length >= MAX_PENDING_DILEMMAS) return null;
  let d = /** @type {Dilemma|null} */ (null);
  if (kind === 'council_demand') d = buildCouncilDemand(s, snap, region, true);
  else if (kind === 'spymaster_secret') d = buildSpymasterSecret(s, region, playerId, true);
  else if (kind === 'guild_ultimatum') d = buildGuildUltimatum(s, region, true);
  else {
    const spec = DILEMMA_CATALOG.find((x) => x.id === kind);
    if (spec) {
      d = /** @type {any} */ ({
        id: s.next++,
        kind: spec.id,
        day: s.day,
        region,
        liegeId: s.titles[dId(region)]?.holder ?? playerId,
        options: spec.options.map((o) => o.id),
      });
    }
  }
  if (!d) return null;
  list.push(d);
  s.dilemmaCooldown = s.day + DILEMMA_COOLDOWN_DAYS;
  if (out) out.push({ t: 'dilemma', day: s.day, region: d.region, id: d.id, kind: d.kind });
  return d;
}

/**
 * Monthly deterministic dilemma check for the player's current region.
 * Respects `s.dilemmaCooldown` and never queues more than one organic dilemma at a time.
 */
export function checkDilemmas(/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {Event[]} */ out) {
  if (!snap.interactiveDilemmas) return null;
  const list = ensureDilemmas(s);
  if (list.length > 0) return null;
  if (s.dilemmaCooldown != null && s.day < s.dilemmaCooldown) return null;
  const region = snap.near?.[0];
  if (!Number.isInteger(region) || region < 0 || !s.titles[dId(region)]) return null;
  const roll = dice(s, region + 1, 0xd11e, 100);
  if (roll >= 18) return null; // ~18% monthly chance when conditions are met
  const playerId = snap.player?.id ?? 'P:0';
  // Weighted data-driven selection across all eligible dilemmas (legacy 3 + 30 catalog dilemmas)
  const holderId = s.titles[dId(region)]?.holder ?? playerId;
  const holder = !isPlayer(holderId) ? s.chars[holderId] : null;
  const atWar = (s.wars ?? []).some((w) => w.a === dId(region) || w.b === dId(region));
  const hasPrisoners = (s.prisoners ?? []).some((p) => p.captorId === holderId || p.captorId === playerId);
  const eligible = DILEMMA_CATALOG.filter((spec) => {
    const tr = /** @type {any} */ (spec.trigger ?? {});
    if (tr.atWar && !atWar) return false;
    if (tr.hasPrisoners && !hasPrisoners) return false;
    if (tr.minStress && (holder?.stress ?? 0) < tr.minStress) return false;
    return true;
  });
  let d = /** @type {Dilemma|null} */ (null);
  if (eligible.length) {
    const totalW = eligible.reduce((sum, x) => sum + Math.max(1, Number(x.weight ?? 10)), 0);
    let pick = dice(s, region * 31 + s.day, 0xd11f, totalW);
    let chosen = eligible[0];
    for (const spec of eligible) {
      pick -= Math.max(1, Number(spec.weight ?? 10));
      if (pick < 0) { chosen = spec; break; }
    }
    if (chosen.id === 'guild_ultimatum') d = buildGuildUltimatum(s, region, false);
    else if (chosen.id === 'council_demand') d = buildCouncilDemand(s, snap, region, false);
    else if (chosen.id === 'spymaster_secret') d = buildSpymasterSecret(s, region, playerId, false);
    else d = /** @type {any} */ ({ id: s.next++, kind: chosen.id, day: s.day, region, liegeId: holderId, options: chosen.options.map((o) => o.id) });
  }
  if (!d) d = buildGuildUltimatum(s, region, false);
  if (!d) d = buildCouncilDemand(s, snap, region, false);
  if (!d) d = buildSpymasterSecret(s, region, playerId, false);
  if (!d) return null;
  list.push(d);
  s.dilemmaCooldown = s.day + DILEMMA_COOLDOWN_DAYS;
  out.push({ t: 'dilemma', day: s.day, region: d.region, id: d.id, kind: d.kind });
  return d;
}

/**
 * Shared effect applier for both immediate dilemma choices and delayed follow-ups.
 * Handles AI rulers (`liege`), player-ruler gold (`goldPort`), control, estates, prestige, and renown.
 */
function applyDilemmaEffects(
  /** @type {RealmState} */ s,
  /** @type {number} */ region,
  /** @type {string|null|undefined} */ liegeId,
  /** @type {any} */ fx,
  /** @type {Event[]} */ evOut,
  /** @type {{ payGold?: (n: number) => boolean, giveGold?: (n: number) => void }|null} */ goldPort = null,
) {
  if (!fx) return;
  const liege = liegeId && !isPlayer(liegeId) ? s.chars[liegeId] : null;
  const goldDelta = Number(fx.gold ?? 0);
  if (goldDelta) {
    if (liege) {
      liege.gold = Math.max(0, Math.min(20000, liege.gold + goldDelta));
    } else if (liegeId && isPlayer(liegeId) && goldPort) {
      if (goldDelta > 0) goldPort.giveGold?.(goldDelta);
      else goldPort.payGold?.(-goldDelta);
    }
  }
  const stressDelta = Number(fx.stress ?? 0);
  if (stressDelta && liege) {
    if (stressDelta > 0) addStress(s, liege, stressDelta, evOut);
    else liege.stress = Math.max(0, (liege.stress ?? 0) + stressDelta);
  }
  if (fx.dread && liege) liege.dread = Math.max(0, Math.min(100, liege.dread + Number(fx.dread)));
  if (fx.control && region >= 0) shiftControl(s, region, Number(fx.control), evOut);
  if (fx.estate && (fx.estateLoyalty || fx.estateInfluence)) {
    shiftEstate(s, region, fx.estate, Number(fx.estateLoyalty ?? 0), Number(fx.estateInfluence ?? 0), evOut);
  }
  const house = Object.values(s.houses ?? {}).find((h) => h.region === region);
  if (house && fx.prestige) house.prestige += Number(fx.prestige);
  if (house && fx.renown) addHouseRenown(s, house.id, Number(fx.renown), evOut);
}

/**
 * Resolves a pending dilemma by `dilemmaId` and `choiceId`, mutating `RealmState` and unpausing the clock.
 * Returns `{ ok, summary, dilemma }` or `{ ok: false }` if not found.
 */
export function resolveDilemma(
  /** @type {RealmState} */ s,
  /** @type {number} */ dilemmaId,
  /** @type {string} */ choiceId,
  /** @type {Event[]|null} */ out = null,
  /** @type {string} */ playerId = 'P:0',
  /** @type {{ goldPort?: { payGold?: (n: number) => boolean, giveGold?: (n: number) => void }|null, catalog?: readonly any[]|null }} */ opts = {},
) {
  const list = ensureDilemmas(s);
  const idx = list.findIndex((x) => x.id === dilemmaId);
  if (idx < 0) return { ok: false, summary: '' };
  const d = list[idx];
  const choice = d.options.includes(choiceId) ? choiceId : d.options[0];
  list.splice(idx, 1);

  const actor = d.actorId ? s.chars[d.actorId] : null;
  const liege = d.liegeId && !isPlayer(d.liegeId) ? s.chars[d.liegeId] : null;
  const evOut = out ?? [];
  const goldPort = opts.goldPort ?? null;
  let summary = '';

  if (d.kind === 'council_demand') {
    const role = /** @type {CouncilRole} */ (d.role ?? 'chancellor');
    if (choice === 'grant') {
      if (d.liegeId && d.actorId) appoint(s, d.liegeId, role, d.actorId, evOut);
      if (actor) remember(s, actor.id, playerId, 'council_grant', 15, 720);
      if (liege) liege.dread = Math.max(0, liege.dread - 5);
      summary = `Granted the ${role} seat.`;
    } else if (choice === 'refuse') {
      if (actor) remember(s, actor.id, playerId, 'council_refused', -25, 720);
      if (liege) {
        liege.dread = Math.min(100, liege.dread + 10);
        addStress(s, liege, 12, evOut);
      }
      summary = 'Refused the demand for a council seat.';
    } else {
      if (actor) {
        remember(s, actor.id, playerId, 'gift', 8, 360);
        actor.gold = Math.min(20000, actor.gold + 200);
      }
      if (liege) liege.gold = Math.max(0, liege.gold - 200);
      else if (d.liegeId && isPlayer(d.liegeId)) goldPort?.payGold?.(200);
      summary = 'Pacified the vassal with a purse of gold.';
    }
  } else if (d.kind === 'spymaster_secret') {
    const sid = d.secretId ?? -1;
    if (choice === 'blackmail') {
      blackmailSecret(s, playerId, sid, evOut);
      if (liege) liege.dread = Math.min(100, liege.dread + 8);
      summary = 'Blackmailed the culprit for leverage.';
    } else if (choice === 'expose') {
      exposeSecret(s, playerId, sid, evOut);
      summary = 'Exposed the scandal to the entire court.';
    } else {
      if (actor) remember(s, actor.id, playerId, 'secret_spared', 20, 720);
      if (liege) liege.stress = Math.max(0, (liege.stress ?? 0) - 10);
      summary = 'Buried the evidence in exchange for gratitude.';
    }
  } else if (d.kind === 'guild_ultimatum') {
    const estate = /** @type {EstateKind} */ (d.estate ?? 'mages');
    if (choice === 'concede') {
      shiftEstate(s, d.region, estate, 18, 8, evOut);
      summary = `Granted concessions to the ${estate} estate.`;
    } else if (choice === 'crackdown') {
      shiftEstate(s, d.region, estate, -18, -15, evOut);
      shiftControl(s, d.region, -6, evOut);
      if (liege) liege.dread = Math.min(100, liege.dread + 12);
      summary = `Cracked down on the ${estate} estate.`;
    } else {
      shiftEstate(s, d.region, estate, 8, -4, evOut);
      shiftControl(s, d.region, 3, evOut);
      summary = `Brokered a compromise charter with the ${estate} estate.`;
    }
  } else {
    // Data-driven dilemma resolution (30 catalog dilemmas + custom mod dilemmas)
    const catalog = Array.isArray(opts.catalog) && opts.catalog.length ? opts.catalog : DILEMMA_CATALOG;
    const spec = catalog.find((x) => x.id === d.kind) ?? DILEMMA_CATALOG.find((x) => x.id === d.kind);
    const opt = spec?.options?.find((o) => o.id === choice) ?? spec?.options?.[0];
    if (opt) {
      applyDilemmaEffects(s, d.region, d.liegeId, /** @type {any} */ (opt).effects, evOut, goldPort);
      const fu = /** @type {any} */ (opt).followUp;
      if (fu && Number(fu.delayDays) > 0) {
        const q = (s.dilemmaFollowUps ??= []);
        q.push({ day: s.day + Math.round(Number(fu.delayDays)), region: d.region, liegeId: d.liegeId ?? playerId, text: String(fu.text ?? ''), effects: fu.effects ?? {} });
      }
      summary = opt.label;
    }
  }

  if (out) out.push({ t: 'dilemmaResolved', day: s.day, region: d.region, id: d.id, kind: d.kind, choice, summary });
  return { ok: true, summary, dilemma: d };
}

/** Daily tick processing any scheduled delayed dilemma follow-ups. */
export function dailyDilemmaFollowUps(/** @type {RealmState} */ s, /** @type {Event[]} */ out) {
  const list = s.dilemmaFollowUps;
  if (!Array.isArray(list) || !list.length) return;
  const keep = [];
  for (const fu of list) {
    if (s.day < fu.day) { keep.push(fu); continue; }
    applyDilemmaEffects(s, fu.region, fu.liegeId, fu.effects, out, null);
    out.push({ t: 'dilemmaFollowUp', day: s.day, region: fu.region, text: fu.text });
  }
  s.dilemmaFollowUps = keep;
}
