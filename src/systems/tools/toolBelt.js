// @ts-check
// THE TOOL BELT (Daggerfall Ultimate): the tools the left and right arrows bring up while held (ui/toolStrip.js draws the row): the Dwemer
// devices, the grappling hook and the glider. Letting go uses the one chosen; a tap uses it again.
import { t } from '../textManager.js';
import { appStorage } from '../appStorage.js';
import * as L from '../dwemer/dwemerLaw.js';

export const TOOLS = Object.freeze(['grapple', 'glider', 'explosive-leap', 'crow-wings', 'celestial-seize', 'ultrahand', 'ascend', 'recall', 'fuse', 'autobuild', 'parts']);
const NAMES = /** @type {Record<string, () => string>} */ ({
  'explosive-leap': () => t('dff.tool.leap', 'Explosive Leap'), 'crow-wings': () => t('dff.tool.wings', 'Crow Wings'), 'celestial-seize': () => t('dff.tool.seize', 'Celestial Seize'),
  grapple: () => t('dff.tool.grapple', 'Grappling Hook'), glider: () => t('dff.tool.glider', 'Dwarven Glider'), parts: () => t('dff.tool.parts', 'Parts Bag'),
});
const SAYS = /** @type {Record<string, () => string>} */ ({
  'explosive-leap': () => t('dff.tool.say.leap', 'Blast the ground and fly up.'), 'crow-wings': () => t('dff.tool.say.wings', 'Glide where you look. Use it again to fold them.'), 'celestial-seize': () => t('dff.tool.say.seize', 'Look at a foe or loot to seize it.'),
  grapple: () => t('dff.tool.say.grapple', 'Aim at a wall or a ledge.'), glider: () => t('dff.tool.say.glider', 'Open it in the air. Use it again to fold it.'),
  ultrahand: () => t('dff.tool.say.ultrahand', 'Lift what you look at.'), ascend: () => t('dff.tool.say.ascend', 'Rise through the ceiling.'), recall: () => t('dff.tool.say.recall', 'Send a machine or shots back.'),
  fuse: () => t('dff.tool.say.fuse', 'Add a part to your gear.'), autobuild: () => t('dff.tool.say.autobuild', 'Build a saved machine.'), parts: () => t('dff.tool.say.parts', 'Take parts out.'),
});
/** The Akaviri Arts among them: the art's own cost, reach and recharge. */
const ARTS = Object.freeze(['explosive-leap', 'crow-wings', 'celestial-seize']);
const KEY = 'dff.tool';
/** `desk()` the Dwemer desk or null, `grapple()` thrown, `grappleWait()` s, `glide()` the glider opened or folded (a line), `gliding()`, `art(id)` an art used, `artWait(id)` s, `arts()` whether they are on, `wings()` Crow Wings up. @param {any} o */
export function createToolBelt(o) {
  let at = 0;
  try { at = Math.max(0, TOOLS.indexOf(appStorage()?.getItem(KEY) ?? '')); } catch { /* the first */ }
  const dwemer = (/** @type {string} */ id) => id !== 'grapple' && id !== 'glider' && !ARTS.includes(id);
  const has = (/** @type {string} */ id) => ARTS.includes(id) ? o.arts() : !dwemer(id) || (!!o.desk() && (id === 'parts' ? L.owns('ultrahand') || L.dwemer().scrap > 0 : L.owns(id)));
  const locked = (/** @type {string} */ id) => (ARTS.includes(id) ? t('dff.tool.artsOff', 'Akaviri Arts are switched off in Settings.') : t('dff.tool.locked', 'Not yours yet. Beat Dwemer machines to take it.'));
  const badge = (/** @type {string} */ id) => {
    const wait = ARTS.includes(id) ? o.artWait(id) : id === 'grapple' ? o.grappleWait() : id === 'ascend' || id === 'recall' ? o.desk()?.wait(id) ?? 0 : 0;
    if (wait > 0.05) return { text: `${Math.ceil(wait)}s`, wait: true };
    if (id === 'parts') return { text: String(Object.values(L.dwemer().parts).reduce((a, b) => a + b, 0)) };
    if (id === 'autobuild') return { text: String(L.dwemer().plans.length) };
    if (id === 'fuse') return { text: String(o.desk()?.fusable() ?? 0) };
    return { text: '' };
  };
  const belt = {
    get at() { return at; },
    pick(/** @type {number} */ i) { at = Math.max(0, Math.min(TOOLS.length - 1, i)); try { appStorage()?.setItem(KEY, TOOLS[at]); } catch { /* not kept */ } },
    step(/** @type {number} */ by) { belt.pick((at + by + TOOLS.length * 8) % TOOLS.length); },
    /** What the row draws. */
    view: () => ({ at, name: NAMES[TOOLS[at]]?.() ?? L.deviceName(TOOLS[at]), says: has(TOOLS[at]) ? SAYS[TOOLS[at]]() : locked(TOOLS[at]), tools: TOOLS.map((id) => ({ id, own: has(id), ...badge(id), lit: (id === 'glider' && !!o.gliding()) || (id === 'crow-wings' && !!o.wings()) })) }),
    /** The chosen tool used: a line to say, or null. */
    use() {
      const id = TOOLS[at], d = o.desk();
      if (!has(id)) return locked(id);
      if (ARTS.includes(id)) { o.art(id); return null; }
      if (id === 'grapple') { o.grapple(); return null; }
      if (id === 'glider') return o.glide();
      if (id === 'ascend' || id === 'recall') { d.press(id); return null; }
      if (!d.open) { d.open = true; if (id !== 'ultrahand') d.press(`page:${id === 'autobuild' ? 'plans' : id}`); else d.press('grab'); } else if (id === 'ultrahand') d.press(d.holding() ? 'release' : 'grab'); else d.press(`page:${id === 'autobuild' ? 'plans' : id}`);
      return null;
    },
  };
  return belt;
}
