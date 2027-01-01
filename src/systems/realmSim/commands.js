// @ts-check
// THE REALM SIMULATION, WHAT THE GAME TELLS IT (Daggerfall Ultimate): each word is plain data. Pure.
import { alive, isPlayer } from './characters.js';
import { applyFirstPersonBattleResult, disbandArmy, hireMercenaries, marchArmy, raiseLevy, ransomPrisoner } from './armies.js';
import { shiftControl } from './control.js';
import { appoint } from './council.js';
import { resolveDilemma, triggerDilemma } from './dilemmas.js';
import { beginStealArtifactScheme, startBuilding } from './domain.js';
import { shiftEstate } from './estates.js';
import { processCrossSystemCascades } from './eventBus.js';
import { claimMantella, claimTotem, ensureNumidium, startNumidiumCrisis } from './numidium.js';
import { remember } from './opinions.js';
import { grant } from './schemes.js';
import { blackmailSecret, exposeSecret } from './secrets.js';
import { die } from './succession.js';
import { cId, dId } from './titles.js';
import { imposeEmbargo, liftEmbargo } from './trade.js';
import { settle } from './wars.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Command} Command @typedef {import('./types.d.ts').Event} Event */
/** A person by id, or by the seed the towns know them by. */
export const find = (/** @type {RealmState} */ s, /** @type {string|number} */ who) => (typeof who === 'string' ? s.chars[who] ?? null : Object.values(s.chars).find((c) => c.seed === who && alive(c)) ?? null);

export function apply(/** @type {RealmState} */ s, /** @type {Command} */ c, /** @type {Event[]} */ out) {
  if (c.t === 'opinion') { const x = find(s, c.on); if (x) remember(s, x.id, c.of, c.why, c.value, c.days); }
  else if (c.t === 'region') {
    const h = s.titles[dId(c.region)]?.holder; if (h && !isPlayer(h)) remember(s, h, c.of, c.why, c.value, c.days);
    if (c.lords) for (const t of Object.values(s.titles)) if (t.tier === 'county' && t.region === c.region && t.holder && t.holder !== h && !isPlayer(t.holder)) remember(s, t.holder, c.of, c.why, c.value / 2, c.days);
  } else if (c.t === 'hook') { const x = find(s, c.on); if (x) grant(s, c.by, x.id, !!c.strong); }
  else if (c.t === 'died') { const x = find(s, c.seed); if (x) die(s, x, c.cause, undefined, out); }
  else if (c.t === 'warBegan') {
    const a = s.titles[dId(c.a)], b = s.titles[dId(c.b)];
    if (a && b && !s.wars.some((w) => [w.a, w.b].includes(a.id) || [w.a, w.b].includes(b.id))) {
      s.wars.push({ a: a.id, b: b.id, cause: /** @type {any} */ (c.cause), since: s.day, by: a.holder ?? '', score: 0, exhaustionA: 0, exhaustionB: 0, battles: 0, sieges: 0, ticking: 0, lastTick: s.day });
      if (a.holder && b.holder) remember(s, b.holder, a.holder, 'war', -35);
    }
  } else if (c.t === 'warOver') {
    const w = s.wars.find((y) => (y.a === dId(c.a) && y.b === dId(c.b)) || (y.a === dId(c.b) && y.b === dId(c.a)));
    if (w) settle(s, w, c.won == null ? null : (w.a === dId(c.a)) === (c.won === 'a') ? 'a' : 'b', out);
  } else if (c.t === 'appoint') {
    const liege = isPlayer(String(c.liege)) ? String(c.liege) : find(s, c.liege)?.id;
    const who = c.who === null ? null : (isPlayer(String(c.who)) ? String(c.who) : find(s, c.who)?.id ?? null);
    if (liege) appoint(s, liege, c.role, who, out);
  } else if (c.t === 'blackmail') {
    const by = isPlayer(String(c.by)) ? String(c.by) : find(s, c.by)?.id;
    if (by) blackmailSecret(s, by, c.secretId, out);
  } else if (c.t === 'expose') {
    const by = isPlayer(String(c.by)) ? String(c.by) : find(s, c.by)?.id;
    if (by) exposeSecret(s, by, c.secretId, out);
  } else if (c.t === 'estate') {
    shiftEstate(s, c.region, c.estate, c.loyalty ?? 0, c.influence ?? 0, out);
  } else if (c.t === 'embargo') {
    if (c.lift) liftEmbargo(s, c.by, c.target, out);
    else imposeEmbargo(s, c.by, c.target, c.days ?? 360, out);
  } else if (c.t === 'control') {
    shiftControl(s, c.region, c.delta, out);
  } else if (c.t === 'numidium') {
    if (c.action === 'start') startNumidiumCrisis(s, out);
    else if (c.action === 'claimTotem' && c.region != null) claimTotem(s, c.region, out);
    else if (c.action === 'claimMantella' && c.region != null) claimMantella(s, c.region, out);
    else if (c.action === 'advance' && c.region != null) {
      const n = ensureNumidium(s);
      if (n.phase === 'dormant') startNumidiumCrisis(s, out);
      n.progress[c.region] = Math.min(100, (n.progress[c.region] ?? 0) + (c.amount ?? 15));
    }
  } else if (c.t === 'triggerDilemma') {
    triggerDilemma(s, c.kind, c.region, out, c.playerId ?? 'P:0');
  } else if (c.t === 'resolveDilemma') {
    resolveDilemma(s, c.id, c.choice, out, c.playerId ?? 'P:0');
  } else if (c.t === 'raiseLevy') {
    const owner = isPlayer(String(c.owner)) ? String(c.owner) : find(s, c.owner)?.id;
    if (owner) raiseLevy(s, owner, c.region, c.men ?? 260, out);
  } else if (c.t === 'hireMercs') {
    const owner = isPlayer(String(c.owner)) ? String(c.owner) : find(s, c.owner)?.id;
    if (owner) hireMercenaries(s, owner, c.region, /** @type {any} */ (c.company ?? 'iron_band'), out);
  } else if (c.t === 'marchArmy') {
    marchArmy(s, c.armyId, c.targetRegion, c.beside ?? {}, out);
  } else if (c.t === 'disbandArmy') {
    disbandArmy(s, c.armyId, out);
  } else if (c.t === 'ransomPrisoner') {
    ransomPrisoner(s, c.prisonerId, out);
  } else if (c.t === 'skirmishResult') {
    applyFirstPersonBattleResult(s, c.region, { victory: c.victory, kills: c.kills, side: c.side, playerId: c.playerId }, out);
  } else if (c.t === 'build') {
    const owner = isPlayer(String(c.owner)) ? String(c.owner) : find(s, c.owner)?.id;
    if (owner) startBuilding(s, owner, c.region, /** @type {any} */ (c.buildingId), out);
  } else if (c.t === 'stealArtifact') {
    const thief = isPlayer(String(c.thief)) ? String(c.thief) : find(s, c.thief)?.id;
    const target = isPlayer(String(c.target)) ? String(c.target) : find(s, c.target)?.id;
    if (thief && target) beginStealArtifactScheme(s, thief, target, c.artifactId, out);
  }
  processCrossSystemCascades(s, out);
}
export { cId, dId };
