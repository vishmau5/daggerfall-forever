// @ts-check
// PERK TREES (Daggerfall Ultimate), THE PAGE: what the window shows of the trees (ui/enhanced/enhancedTownHall.js draws it), and the
// taking of a perk. perkTrees.js holds the rules, perkPowers.js the doing.
import { t } from '../textManager.js';
import { permanentSkillValue, skillName } from '../skills.js';
import { alchemyProgressionMode, getAlchemySkillContext } from '../alchemy/alchemyEngine.js';
import { TREES, asksFor, perkById, perkName, pointsLeft, ranksOf, says, spentOf, stateOf, treeById, treeName, treeSkill, PERK } from './perkTrees.js';

export const RESET_GOLD = 50;   // by level
/** The colour of a tree's sky: arms, stealth and trade, magic, armour, and a leader's and a wanderer's. */
const INK = /** @type {Record<string, string>} */ ({ long: '#8a3a34', short: '#8a3a34', axe: '#8a3a34', blunt: '#8a3a34', fist: '#8a3a34', bow: '#8a3a34', crit: '#8a3a34', great: '#8a3a34', fire: '#3a5f9c', heal: '#3a5f9c', mask: '#3a5f9c', ward: '#3a5f9c', soul: '#3a5f9c', thaum: '#3a5f9c',
  shadow: '#2f7a57', thief: '#2f7a57', trade: '#2f7a57', venom: '#2f7a57', alchemy: '#2f7a57', light: '#2f7a57', guard: '#8a6a2c', block: '#8a6a2c', plate: '#8a6a2c', smith: '#8a6a2c', body: '#5d6f35', med: '#5d6f35', wild: '#5d6f35', ride: '#5d6f35', lead: '#6d4590', tongue: '#6d4590', blood: '#8c1f3f' });
export const treeInk = (/** @type {string} */ id) => INK[id] ?? '#35507a';
/** `me()` the character, `on()` whether the trees work here, `pay(n)`, `say(text)`, `changed(entity)`, `window(ctrl)` (null: none), `choose(lines, options)`. @param {any} o */
export function createPerkDesk(o) {
  let win = /** @type {any} */ (null);
  // ALCHEMY: where the professions carry the craft, its rank there is the skill
  const skill = (/** @type {number} */ id) => Math.floor(Number(typeof id === 'string' && alchemyProgressionMode() === 'professions' ? getAlchemySkillContext(o.me()).brewRank : permanentSkillValue(o.me(), id)) || 0);
  const about = (/** @type {any} */ p, ranks = ranksOf(o.me())) => stateOf(p, ranks, treeSkill(/** @type {any} */ (treeById(p.tree)), skill), pointsLeft(o.me()));
  /** Take the next rank of a perk; answers whether it was. */
  function take(/** @type {string} */ id) {
    const p = perkById(id), me = o.me();
    if (!p || !me || !o.on() || about(p) !== 'open') return false;
    me.unlockedPerks = [...(Array.isArray(me.unlockedPerks) ? me.unlockedPerks : []), id];
    o.changed(me);
    o.say(t('dff.perk.took', '{name}: {what}', { name: perkName(p), what: says(p, ranksOf(me)[id]).join(' ') }));
    return true;
  }
  /** Every point back, for gold. */
  function reset() {
    const me = o.me(), gold = RESET_GOLD * Math.max(1, me.level ?? 1);
    if (!spentOf(me)) { o.say(t('dff.perk.noneTaken', 'You have taken no perks yet.')); return false; }
    if (!o.pay(gold)) { o.say(t('dff.town.poor', 'You do not have the gold.')); return false; }
    me.unlockedPerks = me.unlockedPerks.filter((/** @type {string} */ x) => !String(x).startsWith(PERK));
    o.changed(me);
    o.say(t('dff.perk.reset', 'Every perk point is yours to spend again.'));
    return true;
  }
  const STATE = (/** @type {string} */ s, /** @type {any} */ p, /** @type {number} */ have) => /** @type {any} */ ({
    full: t('dff.perk.sFull', 'You have all of it.'), path: t('dff.perk.sPath', 'Take {what} first.', { what: p.needs.map((/** @type {string} */ x) => perkName(/** @type {any} */ (perkById(x)))).join(` ${t('dff.perk.or', 'or')} `) }),
    skill: t('dff.perk.sSkill', 'Needs {skill} {n}.', { skill: skillsWord(p.tree), n: asksFor(p, have) }), points: t('dff.perk.sPoints', 'You have no perk points left. Each level gives 2.') })[s] ?? '';
  const skillsWord = (/** @type {string} */ id) => /** @type {any} */ (treeById(id)).skills.map((/** @type {number} */ x) => skillName(x)).join(` ${t('dff.perk.or', 'or')} `);
  function view(/** @type {string} */ tab, /** @type {string|null} */ picked) {
    const me = o.me(), ranks = ranksOf(me), left = pointsLeft(me), title = left === 1 ? t('dff.perk.one', '1 perk point') : t('dff.perk.left', '{n} perk points', { n: left });
    if (tab === 'reset') {
      const gold = RESET_GOLD * Math.max(1, me.level ?? 1);
      return { title, sub: t('dff.perk.start', 'Start over'), picked: null, blocks: [{ type: 'text', wide: true, lines: [t('dff.perk.spent', 'You have spent {n} points. For {g} gold you get them all back and choose again.', { n: spentOf(me), g: gold }), t('dff.perk.how', 'You get 2 points at every level, and 1 to begin with. A perk also needs skill, and the perk below it.')] },
        { type: 'acts', wide: true, items: [{ label: t('dff.perk.doReset', 'Take back all points ({g} gold)', { g: gold }), kind: 'danger', act: () => reset() }] }] };
    }
    if (tab === 'sky') {
      const items = [...TREES].map((x) => ({ x, at: treeSkill(x, skill) })).sort((a, b) => b.at - a.at).map(({ x, at }) => { const n = x.perks.reduce((a, p) => a + (ranks[p.id] ?? 0), 0), open = left > 0 && x.perks.some((p) => about(p, ranks) === 'open');
        return { key: x.id, name: treeName(x), ink: treeInk(x.id), meta: `${t('dff.perk.skillNow', 'skill {n}', { n: at })}${n ? `, \u2605 ${n}` : ''}${open ? ' \u25c6' : ''}`, act: () => win?.go(x.id), stars: x.perks.map((p) => ({ key: p.id, col: p.col, row: p.row, needs: p.needs, have: ranks[p.id] ?? 0 })) }; });
      return { title, sub: t('dff.perk.skySub', '{n} trees, best skill first', { n: TREES.length }), picked: null, blocks: [{ type: 'sky', wide: true, items }] };
    }
    const tree = treeById(tab) ?? TREES[0], at = treeSkill(tree, skill), sel = tree.perks.find((p) => p.id === picked) ?? tree.perks.find((p) => about(p, ranks) === 'open') ?? tree.perks[0], have = ranks[sel.id] ?? 0, s = about(sel, ranks);
    const lines = have ? [t('dff.perk.now', 'Now: {what}', { what: says(sel, have).join(' ') })] : [];
    if (have < sel.ranks) lines.push(have ? t('dff.perk.next', 'Next rank: {what}', { what: says(sel, have + 1).join(' ') }) : says(sel, 1).join(' '));
    return { title, sub: `${treeName(tree)}, ${t('dff.perk.skillNow', 'skill {n}', { n: at })}`, picked: sel.id, blocks: [
      { type: 'tree', ink: treeInk(tree.id), items: tree.perks.map((p) => ({ key: p.id, on: p === sel, col: p.col, row: p.row, needs: p.needs, name: perkName(p), have: ranks[p.id] ?? 0, ranks: p.ranks, state: about(p, ranks), asks: asksFor(p, Math.min(ranks[p.id] ?? 0, p.ranks - 1)) })) },
      { type: 'stick', items: [{ type: 'text', h: `${perkName(sel)} (${have}/${sel.ranks})`, lines: [...lines, ...(s === 'open' ? [] : [STATE(s, sel, have)])] },
        ...(s === 'open' ? [{ type: 'acts', items: [{ label: have ? t('dff.perk.raise', 'Raise it (1 point)') : t('dff.perk.take', 'Take it (1 point)'), kind: 'main', act: () => { take(sel.id); } }] }] : [])] }] };
  }
  const tabs = () => { const ranks = ranksOf(o.me()); return [{ id: 'sky', label: t('dff.perk.sky', 'All trees') }, ...TREES.map((x) => { const n = x.perks.reduce((a, p) => a + (ranks[p.id] ?? 0), 0); return { id: x.id, label: n ? `${treeName(x)} ${n}` : treeName(x) }; }), { id: 'reset', label: t('dff.perk.start', 'Start over') }]; };
  return {
    take, reset, view, tabs, about,
    open() {
      if (!o.me()) return;
      if (!o.on()) { o.tell(t('dff.perk.off', 'Perk trees work in your own game and in private co-op, when they are switched on.')); return; }
      win = o.window({ name: t('dff.perk.title', 'Perks'), tab: 'sky', tabs, view, closed() { win = null; } });
      if (!win) o.tell(t('dff.perk.skin', 'The perk trees need the enhanced interface.'));
    },
    say(/** @type {string} */ x) { if (win) win.say(x); else o.tell(x); },
  };
}
