// @ts-check
// THE REALM IN DANGER (Daggerfall Ultimate): a realm that is won must be held. What the five parts share, the questions they ask the player, and their pages:
//   realmRule.js   the right to rule, charters, the temples, honour and dread, what is never forgiven, blood feuds
//   realmLords.js  what each lord and captain wants, how loyal they are, the small council and who abuses it
//   realmWar.js    factions, civil war and who waits it out, the succession and its laws, crowns in dispute
//   realmPeace.js  the peace table, coalitions, hostages, murder under guest right
//   longWinter.js  seasons nobody can count, grain, armies in the snow
// townPolitics.js lends the settlements and the wars. S().rs is kept, each player their own; crowns in dispute are one history among friends.
import { t } from '../textManager.js';
import * as R from './strifeLaw.js';
import { createRule } from './realmRule.js';
import { createLords } from './realmLords.js';
import { createCivil } from './realmWar.js';
import { createPeace } from './realmPeace.js';
import { createWinter } from './longWinter.js';

/** @param {any} c what townPolitics.js lends */
export function createStrife(c) {
  const { o, S } = c;
  const X = () => (S().rs ??= R.freshStrife());
  const on = () => o.strife?.() === true;
  /** A question with answers, asked in the street: every one of them is an answer. */
  const pick = (/** @type {string[]} */ lines, /** @type {[string, () => void][]} */ rows) => o.choose(lines, rows.slice(0, 9).map(([label, action], i) => ({ code: `Digit${i + 1}`, label: `${i + 1} - ${label}`, action })));
  const queue = (/** @type {any} */ q) => { const l = X().q; if (l.some((/** @type {any} */ x) => x.t === q.t && x.k === q.k && x.a === q.a && x.s === q.s)) return; l.push(q); if (l.length > 6) l.shift(); };
  const parts = /** @type {any} */ ({});
  const z = { ...c, X, pick, queue, rule: () => parts.rule, lords: () => parts.lords, war: () => parts.war, peace: () => parts.peace, winter: () => parts.winter,
    lordPage: (/** @type {string} */ k) => c.list([c.lordName(c.lord(k), c.place(k).region)], c.house().rowsFor(k)), whoAt: (/** @type {string} */ k) => (k && c.place(k) ? c.lordName(c.lord(k), c.place(k).region) : '?') };
  parts.rule = createRule(z); parts.lords = createLords(z); parts.war = createCivil(z); parts.peace = createPeace(z); parts.winter = createWinter(z);
  const { rule, lords, war, peace, winter } = parts;

  function day(/** @type {number} */ d) { if (on()) { rule.day(d); lords.day(d); war.day(d); peace.day(d); } if (o.strife) winter.day(d); }
  const waiting = () => on() && X().q.length > 0;
  function ask() {
    while (waiting()) {
      const q = X().q.shift();
      if (q.t === 'ultimatum' ? war.askUltimatum(q) : q.t === 'won' ? war.askWon(q) : q.t === 'oath' ? peace.askOath(q) : q.t === 'minister' ? (lords.treason(q.s) ? (lords.caught(q.s), true) : false) : false) return;
    }
  }
  const tabs = () => [...(on() ? [{ id: 'rule', label: t('dff.rs.tabRule', 'Right to rule') }, { id: 'lords', label: t('dff.rs.tabLords', 'Lords and council'), dot: !!X().cw || X().f.some((/** @type {any} */ f) => f.u != null) || Object.values(X().co).some((/** @type {any} */ x) => x.war) }] : []), ...(o.strife && winter.on() ? [{ id: 'seasons', label: t('dff.rs.tabSeasons', 'Seasons'), dot: winter.now().s === 'winter' && c.myTowns().some((/** @type {string} */ k) => winter.grain(k) < 1) }] : [])];
  function view(/** @type {string} */ tab) {
    if (tab === 'rule') return rule.view();
    if (tab === 'lords') return [...war.view().filter((/** @type {any} */ b) => b.wide), ...lords.view(), ...war.view().filter((/** @type {any} */ b) => !b.wide), ...peace.view()];
    return winter.view();
  }
  /** Why a lord thinks what they do, from all of this: [[why, points]]. */
  function reasons(/** @type {string} */ k) {
    if (!on()) return [];
    const p = c.house().person(k), x = X(), out = /** @type {[string, number][]} */ ([]);
    if (p == null) return out;
    out.push([t('dff.rs.whyName', 'Your honour and your dread'), R.nameThinks(p, x.h, x.dr)]);
    if (x.br.length) out.push([t('dff.rs.whyBrand', 'What is never forgiven'), -12 * x.br.length]);
    if (rule.feud(k)) out.push([t('dff.rs.whyFeud', 'A blood feud'), -60]);
    return out;
  }
  const rowsFor = (/** @type {string} */ k) => (on() ? [...rule.rowsFor(k), ...peace.feastRow(k)] : []);
  /** What a line before a war should say. */
  const warnings = (/** @type {string} */ k) => (!on() ? [] : [
    ...(X().hg.some((/** @type {any} */ h) => h.k === k || c.crown().root(h.k) === c.crown().root(k)) ? [t('dff.rs.wnKin', 'One of your own family is in their hands. They will die for this.')] : []),
    ...(peace.sworn(k) && !peace.sworn(k).war ? [t('dff.rs.wnCoal', 'It is sworn with {n} others against you. Touch it, and you fight them all.', { n: peace.sworn(k).k.length - 1 })] : [])]);
  return { on, X, day, waiting, ask, tabs, view, reasons, rowsFor, warnings, ...parts, queue };
}
