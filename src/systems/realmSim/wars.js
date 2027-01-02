// @ts-check
// THE REALM SIMULATION, WARS BETWEEN REGIONS (Daggerfall Ultimate): who marches, defensive marriage alliances, War Score (battles, sieges, ticking),
// War Exhaustion, and resolution into Enforced Demands, White Peace, or Surrender. Pure.
import { alliesOf, areAllied } from './alliances.js';
import { alive, dice, isPlayer } from './characters.js';
import { chooseEnemyStrategy, evaluateCallToArms, recordAllyCall, recordAllyContribution, shouldOfferWhitePeace } from './ck3Ai.js';
import { CROWN_AUTHORITY_LEVELS, contractClausesOf, crownAuthorityOf } from './contracts.js';
import { councilBonuses } from './council.js';
import { dynastyLegacyBonuses } from './legacies.js';
import { lifestyleModifiers } from './lifestyles.js';
import { MAA_DEFS } from './maaKnights.js';
import { opinion, remember } from './opinions.js';
import * as Schemes from './schemes.js';
import { pass } from './state.js';
import { applyActionStress } from './stress.js';
import { causeFor, dId, heldBy, index, levyOf, over, primary } from './titles.js';
import { imposeEmbargo, isEmbargoed } from './trade.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Snapshot} Snapshot @typedef {import('./types.d.ts').Event} Event @typedef {import('./types.d.ts').War} War @typedef {import('./types.d.ts').WarOutcome} WarOutcome */
export const WARS_MOST = 6, FAR_DAYS = 60, LOST_DAYS = 150, TRUCE_DAYS = 360 * 4, WAR_TICK_DAYS = 20, MAX_WAR_DAYS = 240;

export const truce = (/** @type {RealmState} */ s, /** @type {number} */ a, /** @type {number} */ b) => (s.truces?.[`${Math.min(a, b)}-${Math.max(a, b)}`] ?? -1) > s.day;
const regionsOf = (/** @type {RealmState} */ s, /** @type {string} */ id) => heldBy(s, id).filter((t) => t.tier === 'duchy').map((t) => t.region);
const busy = (/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {number} */ r) => snap.busy.includes(r) || s.wars.some((w) => w.a === dId(r) || w.b === dId(r));

/** Combined levy + Men-at-Arms strength of a title plus any allied rulers on its side, scaled by Marshal bonus and per-ally commitment. */
export function warStrength(/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {string} */ titleId, /** @type {string[]} */ allies = [], /** @type {Record<string, number>|null} */ commitments = null) {
  const holder = s.titles[titleId]?.holder;
  let total = levyOf(s, snap.men, titleId) * (holder ? councilBonuses(s, holder).marshalLevyMult : 1);
  if (holder && Array.isArray(s.maa?.[holder]) && s.maa[holder].length) {
    const lf = lifestyleModifiers(s, holder);
    const houseId = (!isPlayer(holder) ? s.chars[holder]?.houseId : null) ?? Object.values(s.houses ?? {}).find((h) => h.region === s.titles[titleId]?.region)?.id ?? null;
    const leg = houseId ? dynastyLegacyBonuses(s, houseId) : { maaDamageMult: 1 };
    let maaPower = 0;
    for (const reg of s.maa[holder]) {
      const def = /** @type {any} */ (MAA_DEFS)[reg.kind];
      if (def && reg.size > 0) maaPower += (reg.size * def.damage) / 12;
    }
    total += maaPower * lf.maaDamageMult * leg.maaDamageMult;
  }
  for (const alId of allies) {
    if (!alive(s.chars[alId])) continue;
    const pt = primary(s, alId);
    const mult = commitments && Number.isFinite(commitments[alId]) ? commitments[alId] : 0.7;
    if (pt) total += levyOf(s, snap.men, pt.id) * mult;
  }
  return Math.max(1, total);
}

/** A ruler looks over the border using CK3 Personality & Strategic AI. Answers whether they march. */
export function consider(/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {string} */ id, /** @type {Event[]} */ out) {
  const c = s.chars[id], rs = regionsOf(s, id);
  if (!c || !rs.length || s.wars.length >= WARS_MOST) return false;
  const aggr = Math.max(0.25, Math.min(2.5, Number(s.rules?.aiAggression ?? 1)));
  // Anti-snowball balance: high AE or large realms pause expansion so no kingdom sweeps the Bay in year 2
  const aeNow = s.ae?.[id] ?? 0;
  const snowballPenalty = (rs.length >= 3 ? (rs.length - 2) * 14 : 0) + (aeNow >= 30 ? Math.round((aeNow - 25) * 0.6) : 0);
  for (const r of rs) {
    if (busy(s, snap, r)) continue;
    const mine = warStrength(s, snap, dId(r));
    for (const q of snap.beside[r] ?? []) {
      const d = s.titles[dId(q)], foe = d?.holder;
      if (!d || !foe || foe === id || isPlayer(foe) || truce(s, r, q) || busy(s, snap, q) || over(s, dId(r), d.id) || over(s, d.id, dId(r)) || snap.bound.includes(`${Math.min(r, q)}-${Math.max(r, q)}`) || areAllied(s, id, foe)) continue;
      let cause = causeFor(s, id, foe)?.[0] ?? null;
      const k = s.titles[dId(r)].liege;
      // Enforce Crown Authority banVassalWars between vassals of the same liege unless warDeclaration clause granted
      if (k && d.liege === k) {
        const liegeHolder = s.titles[k]?.holder;
        const ca = liegeHolder ? /** @type {any} */ (CROWN_AUTHORITY_LEVELS)[crownAuthorityOf(s, liegeHolder)] : null;
        if (ca?.banVassalWars && !contractClausesOf(s.titles[dId(r)]).warDeclaration) continue;
      }
      if (!cause && k && s.titles[k]?.holder === foe && opinion(s, id, foe) < -35) cause = /** @type {any} */ ('free');
      if (!cause) continue;
      // CK3 Call-to-Arms acceptance check (pure evaluation; refusals applied only if war is declared)
      const cta = collectDefensiveAlliesDetailed(s, id, foe, snap);
      const defAllies = cta.joined;
      const theirPower = warStrength(s, snap, d.id, defAllies, cta.commitments);
      const ratio = mine / theirPower;
      const foeWar = s.wars.find((w) => w.a === d.id || w.b === d.id);
      const targetExhaustion = foeWar ? Math.max(foeWar.exhaustionA ?? 0, foeWar.exhaustionB ?? 0) : 0;
      const strat = chooseEnemyStrategy({ attacker: c, ratio, targetExhaustion, opinionScore: opinion(s, id, foe) });
      if (strat.action === 'scheme') {
        if (dice(s, c.seed, q + 17, 100) < 22 * aggr) {
          let started = false;
          if (strat.schemeKind === 'murder' || strat.schemeKind === 'hook') {
            started = Boolean(Schemes.begin(s, strat.schemeKind, id, foe, undefined, out));
          } else if (strat.schemeKind === 'embargo' && !isEmbargoed(s, r, q)) {
            started = imposeEmbargo(s, r, q, 360, out);
          }
          if (started) {
            out.push({ t: 'aiScheme', day: s.day, region: q, by: c.seed, on: s.chars[foe]?.seed, kind: strat.schemeKind });
          }
        }
        continue;
      }
      const want = (6 + strat.desireBonus - snowballPenalty + (ratio - 1) * 22 - opinion(s, id, foe) * 0.22) * aggr;
      if (ratio < strat.minRatio || dice(s, c.seed, q, 100) >= want) continue;
      const w = /** @type {War} */ ({
        a: dId(r), b: d.id, cause, since: s.day, by: id,
        score: 0, exhaustionA: 0, exhaustionB: 0, battles: 0, sieges: 0, ticking: 0,
        ...(defAllies.length ? { alliesB: defAllies, allyCommitments: cta.commitments, allyStances: cta.stances } : {}),
        lastTick: s.day,
      });
      s.wars.push(w);
      applyCallToArmsRefusals(s, foe, cta, out);
      remember(s, foe, id, 'war', -35);
      applyActionStress(s, c, 'declareWar', out);
      for (const alId of defAllies) {
        recordAllyCall(s, alId, foe);
        out.push({ t: 'allyCalled', day: s.day, region: q, warA: r, warB: q, ally: s.chars[alId]?.seed, defender: s.chars[foe]?.seed, stance: cta.stances[alId] });
      }
      out.push({ t: 'war', day: s.day, region: r, a: r, b: q, cause, by: c.seed, allies: defAllies.length, archetype: strat.personality.archetype, near: snap.near.includes(r) || snap.near.includes(q) });
      return true;
    }
  }
  return false;
}

/** Purely evaluates defensive allies & coalition members with CK3 Call-to-Arms acceptance, commitment, and stances. */
export function collectDefensiveAlliesDetailed(/** @type {RealmState} */ s, /** @type {string} */ attackerId, /** @type {string} */ defenderId, /** @type {Snapshot|null} */ snap = null) {
  const candidates = new Set(alliesOf(s, defenderId).filter((x) => x !== attackerId && alive(s.chars[x])));
  const coalitionMembers = new Set();
  for (const co of s.coalitions ?? []) {
    if (co.target === attackerId && co.members.includes(defenderId)) {
      for (const m of co.members) if (m !== defenderId && m !== attackerId && alive(s.chars[m])) { candidates.add(m); coalitionMembers.add(m); }
    }
  }
  const joined = /** @type {string[]} */ ([]);
  const refused = /** @type {string[]} */ ([]);
  const refusalDetails = /** @type {Array<{ id: string, reason: string, breakAlliance: boolean }>} */ ([]);
  const commitments = /** @type {Record<string, number>} */ ({});
  const stances = /** @type {Record<string, 'attach'|'siege'|'defend'>} */ ({});
  for (const alId of candidates) {
    if (coalitionMembers.has(alId)) {
      joined.push(alId); commitments[alId] = 0.7; stances[alId] = 'attach';
      continue;
    }
    const res = evaluateCallToArms(s, alId, defenderId, attackerId, snap);
    if (res.accept) {
      joined.push(alId);
      commitments[alId] = res.commitment;
      stances[alId] = res.stance;
    } else {
      refused.push(alId);
      refusalDetails.push({ id: alId, reason: res.reason, breakAlliance: res.breakAlliance });
    }
  }
  return { joined, refused, refusalDetails, commitments, stances };
}

/** Applies Call-to-Arms refusal penalties and alliance breaks after a war is actually declared. */
export function applyCallToArmsRefusals(/** @type {RealmState} */ s, /** @type {string} */ defenderId, /** @type {ReturnType<typeof collectDefensiveAlliesDetailed>} */ cta, /** @type {Event[]|null} */ out = null) {
  for (const ref of cta.refusalDetails ?? []) {
    remember(s, defenderId, ref.id, 'refused_cta', -25);
    if (ref.breakAlliance && s.alliances) {
      s.alliances = s.alliances.filter((al) => !((al.a === ref.id && al.b === defenderId) || (al.a === defenderId && al.b === ref.id)));
    }
    out?.push({ t: 'allyRefused', day: s.day, ally: s.chars[ref.id]?.seed, defender: s.chars[defenderId]?.seed, reason: ref.reason });
  }
}

/** Collects defensive marriage allies and any active coalition members defending `defenderId` against `attackerId`. */
export function collectDefensiveAllies(/** @type {RealmState} */ s, /** @type {string} */ attackerId, /** @type {string} */ defenderId) {
  return collectDefensiveAlliesDetailed(s, attackerId, defenderId).joined;
}

/** A war is over. What was fought for changes hands (`outcome`: 'enforced' | 'white_peace' | 'surrender'). */
export function settle(/** @type {RealmState} */ s, /** @type {War} */ w, /** @type {'a'|'b'|null} */ won, /** @type {Event[]} */ out, /** @type {WarOutcome|undefined} */ outcome = undefined) {
  s.wars = s.wars.filter((x) => x !== w);
  const a = s.titles[w.a], b = s.titles[w.b], A = a?.holder, B = b?.holder;
  if (!a || !b || !A || !B) return;
  const resolvedOutcome = /** @type {WarOutcome} */ (outcome ?? (won === 'a' ? 'enforced' : won === 'b' ? 'surrender' : 'white_peace'));
  (s.truces ??= {})[`${Math.min(a.region, b.region)}-${Math.max(a.region, b.region)}`] = s.day + TRUCE_DAYS;
  for (const k of Object.keys(s.truces)) if (s.truces[k] <= s.day) delete s.truces[k];
  const seed = (/** @type {string} */ id) => s.chars[id]?.seed;

  if (won === 'a' && !isPlayer(A) && !isPlayer(B)) {
    if (w.cause === 'dejure') {
      const k = heldBy(s, A).find((t) => t.id === b.deJure);
      if (k) { b.liege = k.id; remember(s, B, A, 'war', -10); }
    } else if (w.cause === 'free') {
      a.liege = null;
    } else if (!s.chars[B].kept) {
      pass(s, b, A, out);
      b.liege = primary(s, A)?.tier === 'kingdom' ? /** @type {any} */ (primary(s, A)).id : b.liege;
      b.claims.push({ by: B, kind: 'taken', since: s.day });
      remember(s, B, A, 'seized', -70);
      applyActionStress(s, s.chars[B], 'lostTitle', out);
    } else {
      const paid = Math.round(s.chars[B].gold / 2);
      s.chars[B].gold -= paid;
      s.chars[A].gold += paid;
      for (const t of Object.values(s.titles)) if (t.region === b.region) t.claims = t.claims.filter((c) => c.by !== A);
      b.liege = heldBy(s, A).find((t) => t.tier === 'kingdom')?.id ?? b.liege;
    }
    s.chars[A].dread = Math.min(100, s.chars[A].dread + 8);
    // Aggressive expansion gain for territorial conquest (Phase 3 hook, stored on s.ae)
    if (w.cause === 'claim' || w.cause === 'dejure') {
      const ae = (s.ae ??= {});
      ae[A] = Math.min(100, (ae[A] ?? 0) + (w.cause === 'claim' ? 28 : 18));
    }
    // Control drop in conquered region
    if (s.control && b.region >= 0) s.control[b.region] = Math.max(0, (s.control[b.region] ?? 80) - 25);
    index(s);
  } else if (won === 'b' && !isPlayer(A)) {
    for (const t of Object.values(s.titles)) if (t.region === b.region) t.claims = t.claims.filter((c) => c.by !== A);
    if (!isPlayer(B) && s.chars[A] && s.chars[B]) {
      const rep = Math.round(s.chars[A].gold * 0.25);
      s.chars[A].gold -= rep;
      s.chars[B].gold += rep;
    }
  }
  out.push({
    t: 'warSettled',
    day: s.day,
    region: b.region,
    a: a.region,
    b: b.region,
    cause: w.cause,
    won,
    outcome: resolvedOutcome,
    score: Math.round(w.score ?? 0),
    exhaustionA: Math.round(w.exhaustionA ?? 0),
    exhaustionB: Math.round(w.exhaustionB ?? 0),
    by: seed(A),
    on: seed(B),
    ...(won === 'a' && w.cause !== 'dejure' && w.cause !== 'free' && s.chars[B]?.kept ? { paid: true } : {}),
  });
}

/** Advances War Score (battles, sieges, ticking objective) and War Exhaustion for a war, resolving when thresholds hit. */
export function advanceWar(/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {War} */ w, /** @type {Event[]} */ out) {
  const ta = s.titles[w.a], tb = s.titles[w.b];
  const A = ta?.holder ? s.chars[ta.holder] : null, B = tb?.holder ? s.chars[tb.holder] : null;
  if (!ta || !tb || !A || !B || !alive(A) || !alive(B)) { settle(s, w, null, out, 'white_peace'); return true; }

  w.score ??= 0;
  w.exhaustionA ??= 0;
  w.exhaustionB ??= 0;
  w.battles ??= 0;
  w.sieges ??= 0;
  w.ticking ??= 0;

  const strA = warStrength(s, snap, w.a, w.alliesA ?? [], /** @type {any} */ (w).allyCommitments ?? null);
  const strB = warStrength(s, snap, w.b, w.alliesB ?? [], /** @type {any} */ (w).allyCommitments ?? null);
  for (const alId of w.alliesB ?? []) recordAllyContribution(s, alId, B.id, 10);
  for (const alId of w.alliesA ?? []) recordAllyContribution(s, alId, A.id, 10);
  const skillEdge = ((A.skills.martial ?? 8) - (B.skills.martial ?? 8)) * 2 + (councilBonuses(s, A.id).courtMageArcaneEdge - councilBonuses(s, B.id).courtMageArcaneEdge);
  const winOdds = Math.max(15, Math.min(85, 50 * (strA / Math.max(1, strB)) + skillEdge));

  // 1. Battle roll
  const battleRoll = dice(s, ta.region * 97 + tb.region + w.battles * 13, 0x3b1, 100);
  const aWonBattle = battleRoll < winOdds;
  const battleSwing = 14 + (dice(s, ta.region + w.battles, 0x3b2, 12));
  w.score = Math.max(-100, Math.min(100, w.score + (aWonBattle ? battleSwing : -battleSwing)));
  w.battles++;
  w.exhaustionA = Math.min(100, w.exhaustionA + (aWonBattle ? 6 : 16));
  w.exhaustionB = Math.min(100, w.exhaustionB + (aWonBattle ? 16 : 6));

  // 2. Siege progress if one side holds battlefield momentum
  if (Math.abs(w.score) >= 15) {
    const siegeDir = w.score > 0 ? 1 : -1;
    const siegeSwing = 12 + dice(s, tb.region + w.sieges, 0x3b3, 10);
    w.score = Math.max(-100, Math.min(100, w.score + siegeDir * siegeSwing));
    w.sieges++;
    if (siegeDir > 0) w.exhaustionB = Math.min(100, w.exhaustionB + 10);
    else w.exhaustionA = Math.min(100, w.exhaustionA + 10);
    if (s.control) {
      const hitReg = siegeDir > 0 ? tb.region : ta.region;
      if (hitReg >= 0) s.control[hitReg] = Math.max(0, (s.control[hitReg] ?? 80) - 8);
    }
  }

  // 3. Ticking warscore + base exhaustion
  const tickDir = w.score > 0 ? 5 : w.score < 0 ? -5 : 0;
  w.ticking += tickDir;
  w.score = Math.max(-100, Math.min(100, w.score + tickDir));
  w.exhaustionA = Math.min(100, w.exhaustionA + 4);
  w.exhaustionB = Math.min(100, w.exhaustionB + 4);
  w.lastTick = s.day;

  // Resolution checks: decisive score first, then mutual exhaustion White Peace, then one-sided exhaustion collapse
  const age = s.day - w.since;
  if (w.score >= 100) {
    settle(s, w, 'a', out, 'enforced');
    return true;
  }
  if (w.score <= -100) {
    settle(s, w, 'b', out, 'surrender');
    return true;
  }
  if (
    (w.exhaustionA >= 75 && w.exhaustionB >= 75 && Math.abs(w.score) < 60)
    || (shouldOfferWhitePeace(A, w.exhaustionA, w.score, A.gold) && shouldOfferWhitePeace(B, w.exhaustionB, -w.score, B.gold))
    || (age >= MAX_WAR_DAYS && Math.abs(w.score) < 35)
  ) {
    settle(s, w, null, out, 'white_peace');
    return true;
  }
  if (w.exhaustionB >= 100 && w.score >= 35) {
    settle(s, w, 'a', out, 'enforced');
    return true;
  }
  if (w.exhaustionA >= 100 && w.score <= -35) {
    settle(s, w, 'b', out, 'surrender');
    return true;
  }
  if (age >= MAX_WAR_DAYS) {
    settle(s, w, w.score >= 0 ? 'a' : 'b', out, w.score >= 0 ? 'enforced' : 'surrender');
    return true;
  }
  return false;
}

export function day(/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {Event[]} */ out) {
  for (const w of [...s.wars]) {
    const ra = s.titles[w.a]?.region, rb = s.titles[w.b]?.region, age = s.day - w.since;
    const played = snap.near.includes(ra) || snap.near.includes(rb);
    if (played) {
      if (age >= LOST_DAYS) s.wars = s.wars.filter((x) => x !== w);
      continue;
    }
    const last = w.lastTick ?? w.since;
    if (age >= FAR_DAYS && w.score === undefined) {
      // Legacy Phase 1 war without score tracking: run one immediate resolution pass
      advanceWar(s, snap, w, out);
      if (s.wars.includes(w)) {
        const won = (w.score ?? 0) > 10 ? 'a' : (w.score ?? 0) < -10 ? 'b' : null;
        settle(s, w, won, out, won === 'a' ? 'enforced' : won === 'b' ? 'surrender' : 'white_peace');
      }
      continue;
    }
    if (s.day - last >= WAR_TICK_DAYS) {
      advanceWar(s, snap, w, out);
    }
  }
}
