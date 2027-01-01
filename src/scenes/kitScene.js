// @ts-check
// THE CREATION KIT, ITS DOOR (Daggerfall Ultimate): the main menu's own editor of mods, over the page's canvas. The editor opens at once;
// the player's game files are read beside it. Answers what the front door does next: 'test:kit' plays the mod, null goes back.
import { createKitEditor } from '../ui/kit/kitEditor.js';
import { el } from '../ui/kit/kitForms.js';
import { setTest } from '../systems/kit/kitStore.js';
import { enemyList, createKitData } from './kitData.js';
import { faceOf } from './kitHost.js';
import { t } from '../systems/textManager.js';

/** @param {any} canvas @param {any} renderer @param {(s: string|null) => void} status */
export async function bootKit(canvas, renderer, status) {
  status('creation kit');
  setTest(null);
  const root = el('div', { id: 'kit' }), over = el('canvas', { class: 'k-over' });
  root.append(over); document.body.append(root);
  let view = /** @type {any} */ (null), data = /** @type {any} */ (null), blocks = /** @type {any} */ (null), word = t('dff.kit.reading', 'Reading your game files...'), done = (/** @type {string|null} */ _v) => {};
  const foes = enemyList(), answer = new Promise((ok) => { done = ok; });
  const editor = createKitEditor({
    root, view: () => view, data: () => data, status: () => word, foes: () => foes, faceOf, block: (/** @type {number} */ i) => blocks?.readClassicBlock?.(i) ?? blocks?.getBlock(i),
    leave: () => done(null), test: (/** @type {any} */ cfg) => { setTest(cfg); done('test:kit'); }, share: shareText,
  });
  if (import.meta.env?.DEV || globalThis.__kitProbe) /** @type {any} */ (globalThis).__kit = { editor, get view() { return view; }, get data() { return data; } };
  let aborted = false;
  (async () => {
    const [{ fetchBytes }, { DFPalette }, { BlocksFile }, { Arch3dFile }, { MapsFile }, { createDataPipeline }, { createKitView }, { createCatalogue }, { decorScanDeps }] = await Promise.all([import('./shared.js'), import('../formats/dfPalette.js'), import('../formats/blocksFile.js'), import('../formats/arch3dFile.js'), import('../formats/mapsFile.js'), import('./dataPipeline.js'), import('./kitView.js'), import('../systems/creator/creatorCatalogue.js'), import('../systems/decor/decorScan.js')]);
    if (aborted) return;
    const [pal, blk, arc, map, clim, pol] = await Promise.all(['ART_PAL.COL', 'BLOCKS.BSA', 'ARCH3D.BSA', 'MAPS.BSA', 'CLIMATE.PAK', 'POLITIC.PAK'].map((n) => fetchBytes(n)));
    if (aborted) return;
    const palette = new DFPalette(); palette.load(pal, 'ART_PAL.COL');
    blocks = new BlocksFile(); blocks.load(blk);
    const arch = new Arch3dFile(); arch.load(arc);
    const maps = new MapsFile(); maps.load(map, clim, pol);
    const pipeline = createDataPipeline({ renderer, arch, palette });
    await pipeline.loadFlats();
    if (aborted) return;
    const scan = decorScanDeps({ blocks, arch, getTexture: pipeline.getTexture });
    data = createKitData({ blocks, maps, radius: scan.modelRadius, catalogue: createCatalogue({ blocks, radius: scan.modelRadius, caption: (/** @type {number} */ a, /** @type {number} */ r) => { const c = pipeline.flatCaption(a, r); return c ? c.charAt(0).toUpperCase() + c.slice(1) : null; } }) });
    renderer.setClearColor([0.09, 0.1, 0.12, 1]);
    view = createKitView({ renderer, canvas, pipeline, over, room: editor.room });
    view.hooks = editor.hooks;
    word = ''; let was = -1;
    data.start(() => { if (aborted) return; const n = Math.round(data.share() * 100); word = data.parts() ? '' : t('dff.kit.readingN', 'Reading the pieces in your game files: {n}%', { n }); if (data.parts() || n >= was + 10) { was = n; editor.parts(); } });
    editor.draw();
  })().catch((e) => { if (aborted) return; console.error('[kit]', e); word = t('dff.kit.noFiles', 'Your game files could not be read, so dungeons cannot be drawn.'); editor.draw(); });
  const back = await answer;
  aborted = true;
  editor.end(); view?.end();
  if (back === null) { status(null); try { globalThis.location.reload(); } catch { /* no page to go back to */ } return new Promise(() => {}); }
  return back;
}

/** One file out: the phone's own share sheet, a download, or the clipboard. Answers 'saved' or 'copied'. */
async function shareText(/** @type {string} */ name, /** @type {string} */ text) {
  const app = /** @type {any} */ (globalThis).DffAndroid;
  if (app?.saveText) { if (app.saveText(name, text)) return 'saved'; }
  const nav = /** @type {any} */ (globalThis.navigator);
  if (!app && typeof Blob === 'function') {
    const a = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: name });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
    return 'saved';
  }
  try { const file = new File([text], name, { type: 'application/json' }); if (nav?.canShare?.({ files: [file] })) { await nav.share({ files: [file] }); return 'saved'; } } catch { /* turned away: the clipboard */ }
  await nav.clipboard.writeText(text);
  return 'copied';
}
