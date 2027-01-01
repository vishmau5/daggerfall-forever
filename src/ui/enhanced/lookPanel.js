// @ts-check
// YOUR LOOK: the head, hair, height and build of the player's body (characters/bodyLook.js), with a picture of the face. The Face step of a new
// character shows it under the ten portraits; the `appearance` console command opens it over the game with the portraits.
import { t } from '../../systems/textManager.js';
import { FACES_PER_RACE } from '../../systems/races.js';
import { LOOK_RANGE, PLAIN_LOOK, cleanLook, lookFace } from '../../characters/bodyLook.js';
import { headCanvas, playerHeadImage } from '../../characters/headPortraits.js';

const el = (/** @type {string} */ tag, /** @type {string} */ cls = '', /** @type {string|null} */ text = null) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

/** How many heads and hairs this race and sex may choose among: noughts without Morrowind's files. @param {string} race @param {string} gender */
async function choicesOf(race, gender) {
  const [{ facePoolSizes }, { mwRaceId }] = await Promise.all([import('../../combat/fpArm.js'), import('../../formats/morrowind/mwNpc.js')]);
  return facePoolSizes({ race: mwRaceId(race), female: gender === 'female' });
}
/** @type {Map<string, Promise<{ heads: number, hairs: number }>>} */
const known = new Map();

/**
 * The controls, as one element. `who` the race, sex and portrait they are for; `look` what stands; `onChange` each new look (null: none).
 * @param {{ who: { race: string, gender: string, faceIndex: number }, look: any, onChange: (look: any) => void }} o
 */
export function lookControls({ who, look, onChange }) {
  const wrap = el('div', 'look-body');
  const now = { ...PLAIN_LOOK, ...cleanLook(look) };
  const picture = el('div', 'look-picture');
  picture.hidden = true;
  const rows = el('div', 'look-rows');
  wrap.append(picture, rows);
  let asked = 0;
  const draw = async () => {
    const mine = ++asked, img = await playerHeadImage({ ...who, bodyLook: now }, { px: 256, ph: 256 }).catch(() => null), art = mine === asked && img ? headCanvas(img, { w: 192, h: 192 }) : null;
    if (mine !== asked) return;
    picture.hidden = !art;
    if (art) picture.replaceChildren(art);
  };
  const changed = () => onChange(cleanLook(now));
  const stepper = (/** @type {'head'|'hair'} */ key, /** @type {string} */ name, /** @type {number} */ n) => {
    const row = el('div', 'look-row'), word = el('span', 'look-value');
    const say = () => { word.textContent = now[key] < 0 ? t('look.portrait', 'As the portrait') : `${(now[key] % n) + 1} / ${n}`; };
    const go = (/** @type {number} */ d) => { now[key] = ((((now[key] < 0 ? -1 : now[key] % n) + 1 + d) % (n + 1)) + n + 1) % (n + 1) - 1; say(); changed(); draw(); };
    const arrow = (/** @type {string} */ mark, /** @type {number} */ d) => { const b = /** @type {HTMLButtonElement} */ (el('button', 'act', mark)); b.type = 'button'; b.setAttribute('aria-label', `${name} ${d > 0 ? '+' : '-'}`); b.onclick = () => go(d); return b; };
    say();
    row.append(el('span', 'look-name', name), arrow('‹', -1), word, arrow('›', 1));
    return row;
  };
  const slider = (/** @type {'height'|'build'} */ key, /** @type {string} */ name) => {
    const row = el('label', 'look-row'), pull = /** @type {HTMLInputElement} */ (el('input')), word = el('span', 'look-value');
    const say = () => { word.textContent = `${Math.round(now[key] * 100)}%`; };
    pull.type = 'range'; pull.min = String(LOOK_RANGE[key][0]); pull.max = String(LOOK_RANGE[key][1]); pull.step = '0.01'; pull.value = String(now[key]);
    pull.oninput = () => { now[key] = Number(pull.value); say(); changed(); };
    say();
    row.append(el('span', 'look-name', name), pull, word);
    return row;
  };
  const sizes = [slider('height', t('look.height', 'Height')), slider('build', t('look.build', 'Build'))];
  rows.append(...sizes);
  const id = `${who.race}|${who.gender}`;
  if (!known.has(id)) known.set(id, choicesOf(who.race, who.gender).catch(() => ({ heads: 0, hairs: 0 })));
  known.get(id)?.then(({ heads, hairs }) => {
    if (!heads) { known.delete(id); rows.append(el('p', 'look-note', t('look.needs', "With Morrowind's files added in Options, you can choose a head and hair for your 3D body too."))); return; }
    rows.prepend(stepper('head', t('look.head', 'Head'), heads), ...(hairs ? [stepper('hair', t('look.hair', 'Hair'), hairs)] : []));
    draw();
  });
  return wrap;
}

/**
 * The whole look over the game: the ten portraits and the controls. Answers the overlay the hosts hold a window by.
 * @param {{ who: { race: string, gender: string, faceIndex: number, bodyLook?: any }, onDone: (got: { faceIndex: number, bodyLook: any }) => void, relock?: () => void }} o
 */
export function createLookWindow({ who, onDone, relock }) {
  const got = { faceIndex: who.faceIndex | 0, bodyLook: cleanLook(who.bodyLook) };
  const host = el('div'), panel = el('section', 'look-panel px-win');
  let done = false;
  host.id = 'enhanced-look';
  const shut = (/** @type {boolean} */ keep) => { if (done) return; done = true; host.remove(); if (keep) onDone(got); relock?.(); };
  /** @type {(HTMLCanvasElement|null)[]} */
  let faces = [];
  const paint = () => {
    const grid = el('div', 'facegrid');
    for (let i = 0; i < FACES_PER_RACE; i++) {
      const b = /** @type {HTMLButtonElement} */ (el('button', `facecell${i === got.faceIndex ? ' on' : ''}`));
      b.type = 'button';
      b.setAttribute('aria-pressed', String(i === got.faceIndex));
      if (faces[i]) b.append(/** @type {HTMLCanvasElement} */ (faces[i])); else b.append(el('span', 'facenum', String(i + 1)));
      b.onclick = () => { got.faceIndex = i; paint(); };
      grid.append(b);
    }
    const ok = /** @type {HTMLButtonElement} */ (el('button', 'act primary', t('look.done', 'Done')));
    ok.type = 'button';
    ok.onclick = () => shut(true);
    const acts = el('div', 'acts');
    acts.append(ok);
    panel.replaceChildren(el('h2', '', t('look.title', 'Your look')), grid, lookControls({ who: { race: who.race, gender: who.gender, faceIndex: got.faceIndex }, look: got.bodyLook, onChange: (l) => { got.bodyLook = l; } }), acts);
  };
  paint();
  host.append(panel);
  document.body.append(host);
  import('../facePortrait.js').then((m) => m.loadFaceCanvases(who.race, who.gender, { scale: 2 })).then((set) => { if (!done) { faces = set ?? []; paint(); } }).catch(() => {});
  return {
    isChoiceWindow: true,
    get done() { return done; },
    input(/** @type {string} */ code) { if (code === 'Escape' || code === 'back') shut(false); else if (code === 'Enter' || code === 'confirm') shut(true); },
    click: () => true, wheel() {}, hover() {}, tick() {}, draw() {},
    close: () => shut(false), dispose: () => shut(false), destroy: () => shut(false),
  };
}
