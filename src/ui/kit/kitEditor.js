// @ts-check
// THE CREATION KIT, THE EDITOR (Daggerfall Ultimate): objects on the left, the render window or a form in the middle, properties on the
// right, the console at the foot. It edits one mod's record and nothing else; the game's own parts come through `o.data` and are drawn
// by `o.view`, both of which may still be loading.
import { KIT_CSS } from './kitStyle.js';
import { createForms, el, btn } from './kitForms.js';
import { KINDS, MOST, PIECES_MAX, emptyMod, newThing, newId, cleanMod, find, usersOf, checkMod, sizeOf, GOALS, WHENS, cleanPlace, cleanFoe, DOOR_MODELS } from '../../systems/kit/kitLaw.js';
import { shelf, saveMod, loadMod, dropMod, turnMod, setOpen, lastOpen, fileName, toText, fromText, copyOf } from '../../systems/kit/kitStore.js';
import { KIND_WORD, ONE_WORD, KIND_HELP, GOAL_WORD, WHEN_WORD, FAULT_WORD, ELEMENT, RANGE } from '../../systems/kit/kitWords.js';
import { itemBases, WEAPON_METALS, ARMOR_METALS, powerList, powerName, effectList, effectOf } from '../../systems/kit/kitMake.js';
import { PACKAGES, USES, PACKAGE_WORD, USE_WORD, AGGRESSION_WORD, CONFIDENCE_WORD, moralWord, energyWord } from '../../systems/radiant/radiantLaw.js';
import { roomFrom, USE, TRIGGER } from '../../systems/kit/kitDungeon.js';
import { templateByIndex } from '../../systems/item/itemTemplates.js';
import { TEST_PRESETS } from '../../systems/testRoom.js';
import { t } from '../../systems/textManager.js';
import { createNodeGraph, openDialogueSimulator, openUseInfo } from './kitGraph.js';
import { runQuestWizard, generateProceduralDungeon, listPrefabs, savePrefab, stampPrefab, checkModConflicts, buildModBundle } from './kitWizards.js';

const TINTS = [null, [1.5, 0.55, 0.5], [0.6, 1.3, 0.6], [0.6, 0.75, 1.5], [1.4, 1.15, 0.5], [1.2, 0.6, 1.4], [0.45, 0.45, 0.5], [1.5, 1.5, 1.5]];
const GRIDS = [0, 0.1, 0.4, 0.8, 1.6, 3.2, 6.4];

/** `o`: { root, view(), data(), status(), leave(), test(cfg), block(i), foes(), faceOf(p), share(name, text) }. @param {any} o */
export function createKitEditor(o) {
  const root = o.root;
  root.append(el('style', { textContent: KIT_CSS }));
  const top = el('div', { class: 'k-top' }), left = el('div', { class: 'k-left' }), main = el('div', { class: 'k-main' }), right = el('div', { class: 'k-right' }), foot = el('div', { class: 'k-foot' }), tools = el('div', { class: 'k-tools' }), step = el('div', { class: 'k-step' }), hint = el('div', { class: 'k-hint' });
  root.append(main, hint, tools, step, left, right, top, foot);
  let mod = /** @type {any} */ (null), sel = /** @type {any} */ (null), tab = 'mod', filter = '', group = /** @type {string|null} */ (null), leftOn = true, rightOn = true, footOn = false, graphMode = false, faults = /** @type {any[]} */ ([]), past = /** @type {string[]} */ ([]), ahead = /** @type {string[]} */ ([]), last = '', saveIn = 0, kept = true, clip = /** @type {any[]} */ ([]), hero = '', lastPart = /** @type {any} */ (null), wiring = 0;
  const chosen = /** @type {Set<number>} */ (new Set()), openKinds = new Set(['quests', 'people', 'dungeons']);
  const fill = (/** @type {any} */ at, /** @type {any[]} */ ...kids) => at.replaceChildren(...kids.flat(3).filter((x) => x != null && x !== false && x !== ''));
  const small = () => root.clientWidth < 1000;
  const view = () => o.view();
  const now = () => (sel ? find(mod, sel.kind, sel.id) : null), dungeon = () => (sel?.kind === 'dungeons' ? now() : null);

  // ---- what changed: kept, undone
  function changed(shape = false) {
    clearTimeout(saveIn);
    kept = false;
    saveIn = /** @type {any} */ (setTimeout(settle, 700));
    if (shape) drawStage();
  }
  /** The change made one step of undo, kept on the device, and looked over. */
  function settle() {
    clearTimeout(saveIn);
    if (!mod) return;
    const text = JSON.stringify(mod);
    if (text !== last) { if (last) { past.push(last); if (past.length > 40) past.shift(); ahead = []; } last = text; }
    kept = saveMod(mod);
    faults = checkMod(mod);
    drawTop(); drawFoot(); if (tab === 'mod') drawLeft();
  }
  function step2(/** @type {string[]} */ from, /** @type {string[]} */ to) { if (!kept) settle(); const text = from.pop(); if (!text) return; to.push(last); mod = JSON.parse(text); last = text; saveMod(mod); faults = checkMod(mod); if (sel && !now()) sel = null; for (const i of [...chosen]) if (!dungeon()?.objs.some((/** @type {any} */ x) => x.i === i)) chosen.delete(i); draw(); }
  const F = createForms({ root, mod: () => mod, changed, draw: () => draw(), open: (/** @type {string} */ kind, /** @type {string} */ id) => open(kind, id), add: (/** @type {string} */ kind) => add(kind, {}, true), foes: o.foes, places: () => o.data()?.places() ?? [], goalWord: (/** @type {any} */ g) => GOAL_WORD[g.k]() });

  function add(/** @type {string} */ kind, from = {}, quiet = false) {
    if (mod[kind].length >= MOST[/** @type {keyof typeof MOST} */ (kind)]) { tell(t('dff.kit.full', 'This mod holds as many as it can: {n}.', { n: MOST[/** @type {keyof typeof MOST} */ (kind)] })); return null; }
    const one = ONE_WORD[kind](), x = newThing(kind, `${one.charAt(0).toUpperCase()}${one.slice(1)} ${mod[kind].length + 1}`, START[kind]?.(from) ?? from);
    mod[kind].push(x); changed(); if (!quiet) open(kind, x.id);
    return x;
  }
  const START = /** @type {Record<string, (x: any) => any>} */ ({
    people: () => ({ f: o.data()?.people()[0]?.f ?? [182, 0], p: Math.floor(Math.random() * 1e6) }), quests: () => ({ gold: 100, stages: [{ id: newId(), log: '', goal: { k: 'talk', who: mod.people[0]?.id } }] }), items: () => ({ sort: 'weapon', t: itemBases('weapon')[3]?.t, mat: 1, value: 200, kg: 3 }),
    spells: () => ({ el: 0, range: 2, fx: [{ t: 4, s: 0, lo: 5, hi: 15, up: 1 }] }), creatures: () => ({ b: o.foes()[0]?.b ?? 0 }), chatter: () => ({ lines: ['', ''] }), talks: () => ({ nodes: [{ id: newId(), say: '', opts: [] }] }), events: () => ({ when: { k: 'begin' } }),
  });
  function open(/** @type {string} */ kind, /** @type {string} */ id) { F.shut(); if (!kept) settle(); sel = { kind, id }; chosen.clear(); wiring = 0; openKinds.add(kind); tab = kind === 'dungeons' ? 'parts' : 'mod'; group = null; filter = ''; if (small() && kind !== 'dungeons') leftOn = true; draw(); main.scrollTop = 0; }
  const tell = (/** @type {string} */ s) => { hint.textContent = s; clearTimeout(tell.at); tell.at = /** @type {any} */ (setTimeout(() => { hint.textContent = ''; stageHint(); }, 3500)); };
  tell.at = 0;

  // ---- THE SHELF: which mod
  function drawShelf() {
    const l = shelf();
    fill(main, el('h3', { textContent: t('dff.kit.title', 'Creation Kit') }), el('p', { textContent: t('dff.kit.intro', 'Make quests, people, items, spells, creatures and dungeons. A mod that is on plays in your offline games and in games you host.') }),
      el('div', { class: 'k-two', style: 'margin-bottom:10px' }, btn(t('dff.kit.newMod', 'New mod'), () => { take(emptyMod(t('dff.kit.myMod', 'My mod'))); settle(); }, 'main'), btn(t('dff.kit.addMod', 'Add a mod file'), bringFile), btn(t('dff.kit.sample', 'Start from an example'), () => { take(sampleMod(o)); settle(); }), btn(t('dff.make.title', 'Creator'), () => o.test({ id: null, creator: true })), btn('Check Conflicts', () => { const loaded = l.filter((m) => m.on).map((m) => loadMod(m.id)).filter(Boolean); const hits = checkModConflicts(loaded); F.sheet('Mod Conflicts', hits.length ? hits.map((h) => el('p', { class: 'k-bad', textContent: `${h.kind.toUpperCase()} overlap at ${h.where}: ${h.modA} vs ${h.modB}` })) : [el('p', { class: 'k-ok', textContent: `No overlaps found across ${loaded.length} enabled mod(s).` })], [btn('Close', F.shut)]); })),
      l.length ? el('h4', { textContent: t('dff.kit.mine', 'Your mods') }) : null,
      l.map((m) => el('div', { class: 'k-card' }, el('header', {}, el('b', { textContent: m.name }), el('i', { textContent: `v${m.ver}` })), el('div', { class: 'k-two' }, btn(t('dff.kit.open', 'Open'), () => { const x = loadMod(m.id); if (x) take(x); else tell(t('dff.kit.broken', 'This mod could not be read.')); }, 'main'),
        btn(m.on ? t('dff.kit.on', 'On') : t('dff.kit.off', 'Off'), () => { turnMod(m.id, !m.on); drawShelf(); }, m.on ? 'on' : ''), btn(t('dff.kit.share', 'Share'), () => share(loadMod(m.id))),
        btn(t('dff.make.copy', 'Copy'), () => { const x = loadMod(m.id); if (x) { saveMod(copyOf(x, `${x.name} 2`.slice(0, 60))); drawShelf(); } }), btn(t('dff.kit.delete', 'Delete'), () => F.sheet(t('dff.kit.delete1', 'Delete {name}?', { name: m.name }), [el('p', { class: 'k-body', textContent: t('dff.kit.delete2', 'This removes the mod from this device. Share it first if you want to keep a copy.') })], [btn(t('dff.kit.delete', 'Delete'), () => { dropMod(m.id); F.shut(); drawShelf(); }, 'bad'), btn(t('dff.kit.keep', 'Keep it'), F.shut)]), 'bad')))));
  }
  function take(/** @type {any} */ m) { mod = m; last = JSON.stringify(m); past = []; ahead = []; sel = null; tab = 'mod'; chosen.clear(); setOpen(m.id); faults = checkMod(m); draw(); }
  function share(/** @type {any} */ m) { if (!m) return; const text = toText(m), name = fileName(m); o.share(name, text).then((/** @type {string} */ how) => tell(how === 'copied' ? t('dff.kit.copied', 'The mod was copied. Paste it into a message or a file named {name}.', { name }) : t('dff.kit.shared', 'Saved in Downloads as {name}. Send that file to a friend.', { name }))).catch(() => F.sheet(t('dff.kit.share', 'Share'), [el('div', { class: 'k-body' }, el('p', { textContent: t('dff.kit.shareCopy', 'Copy all of this text and send it. Your friend adds it with Add a mod file.') }), el('textarea', { value: text, readOnly: true, rows: 6, on: { focus: (/** @type {any} */ e) => e.target.select() } }))])); }
  function bringFile() {
    const words = el('textarea', { rows: 4, placeholder: t('dff.kit.pasteHere', 'Or paste a mod here') }), fault = el('p', { class: 'k-bad' });
    const read = (/** @type {string} */ text) => { const r = fromText(text); if (!r.mod) { fault.textContent = r.why === 'size' ? t('dff.kit.tooBig', 'This file is too large to be a mod.') : t('dff.kit.notMod', 'This is not a Creation Kit mod.'); return; } F.shut(); const had = shelf().some((m) => m.id === r.mod.id); if (!saveMod(r.mod)) { tell(t('dff.kit.noRoom', 'There is no room left on this device for the mod.')); return; } drawShelf(); tell(had ? t('dff.kit.updated', '{name} was updated.', { name: r.mod.name }) : t('dff.kit.added', '{name} was added and is on.', { name: r.mod.name })); };
    F.sheet(t('dff.kit.addMod', 'Add a mod file'), [el('div', { class: 'k-body' }, el('input', { type: 'file', accept: '.json,application/json,text/plain,*/*', on: { change: (/** @type {any} */ e) => e.target.files?.[0]?.text().then(read) } }), words, fault)], [btn(t('dff.kit.addThis', 'Add it'), () => read(words.value), 'main')]);
  }

  // ---- THE BARS
  function drawTop() {
    const d = dungeon();
    top.replaceChildren(btn(mod ? '\u2190' : t('dff.kit.leave', 'Main menu'), () => { if (!mod) { o.leave(); return; } if (sel && !small()) { /* straight to the shelf */ } settle(); mod = null; sel = null; setOpen(null); draw(); }, '', { 'aria-label': mod ? t('dff.kit.back', 'Back to your mods') : t('dff.kit.leave', 'Main menu') }),
      el('div', { class: 'k-name', textContent: mod ? `${mod.name}${kept ? '' : ' *'}` : t('dff.kit.title', 'Creation Kit') }),
      ...(mod ? [btn('\u21b6', () => step2(past, ahead), '', { disabled: !past.length, 'aria-label': t('dff.make.undo', 'Undo') }), btn('\u21b7', () => step2(ahead, past), '', { disabled: !ahead.length, 'aria-label': t('dff.kit.redo', 'Redo') }),
        btn(t('dff.kit.objects', 'Objects'), () => { leftOn = !leftOn; draw(); }, leftOn ? 'on' : ''), ...(d ? [btn(t('dff.kit.props', 'Properties'), () => { rightOn = !rightOn; draw(); }, rightOn ? 'on' : '')] : []), btn(t('dff.make.title', 'Creator'), () => { settle(); o.test({ id: mod.id, creator: true }); }), btn('Bundle', () => { settle(); const text = buildModBundle(mod, { thumbnail: view()?.captureThumb?.() ?? null, changelog: mod.about }); o.share(fileName(mod).replace(/\.json$/i, '.bundle.json'), text).then(() => tell('Exported mod bundle with thumbnail.')).catch(() => share(mod)); }), btn(t('dff.kit.share', 'Share'), () => { settle(); share(mod); }), btn(t('dff.kit.test', '\u25b6 Test'), askTest, 'main')] : []));
  }
  function askTest() {
    settle();
    const d = dungeon(), bad = faults.filter((f) => f.bad).length;
    const go = (/** @type {any} */ x) => { F.shut(); o.test({ id: mod.id, hero, ...x }); };
    F.sheet(t('dff.kit.testTitle', 'Test {name}', { name: mod.name }), [el('div', { class: 'k-body' }, bad ? el('p', { class: 'k-bad', textContent: t('dff.kit.testBad', '{n} problems are listed in the console. Those parts may not work.', { n: bad }) }) : null,
      F.row(t('dff.kit.hero', 'Play as'), F.pick(t('dff.kit.hero', 'Play as'), hero || TEST_PRESETS[0].id, () => TEST_PRESETS.map((p) => ({ v: p.id, name: p.label })), (v) => { hero = v; setTimeout(askTest, 0); })),
      el('p', { textContent: t('dff.kit.testHelp', 'Only this mod plays. Quit to the main menu to come back here.') }))],
    [...(d ? [btn(t('dff.kit.testIn', 'Start in this dungeon'), () => go({ dungeon: d.id }), 'main')] : []), btn(t('dff.kit.testTown', 'Start in Daggerfall'), () => go({}), d ? '' : 'main'), btn(t('dff.kit.testPick', 'Start in another town'), () => F.choose(t('dff.kit.where', 'Where'), (o.data()?.places() ?? []).filter((/** @type {any} */ x) => x.town).map((/** @type {any} */ x) => ({ name: x.name, note: x.region, pick: () => go({ start: { region: x.region, loc: x.name } }) }))))]);
  }
  function drawFoot() {
    foot.classList.toggle('open', footOn);
    const bad = faults.filter((f) => f.bad).length, room = o.status();
    if (!mod) { foot.replaceChildren(el('span', { textContent: room || t('dff.kit.ready', 'Ready.') })); return; }
    const head = el('span', { class: bad ? 'k-bad' : faults.length ? 'k-warn' : 'k-ok', textContent: faults.length ? t('dff.kit.consoleN', 'Console: {bad} problems, {warn} notes', { bad, warn: faults.length - bad }) : t('dff.kit.consoleOk', 'Console: no problems') });
    foot.replaceChildren(footOn ? el('div', { class: 'k-two' }, head, btn(t('dff.kit.close', 'Close'), () => { footOn = false; drawFoot(); })) : head, ...(footOn ? [el('div', {}, faults.slice(0, 60).map((f) => el('button', { type: 'button', class: `k-msg ${f.bad ? 'k-bad' : 'k-warn'}`, textContent: `${KIND_WORD[f.kind]()}: ${f.p.name || '-'} ${FAULT_WORD[f.k](f.p)}.`, on: { click: () => { footOn = false; open(f.kind, f.id); } } })))] : [el('span', { textContent: room }), el('span', { style: 'margin-left:auto;opacity:.6', textContent: dungeon() ? t('dff.kit.pieces', '{n} of {most} pieces', { n: dungeon().objs.length, most: PIECES_MAX }) : t('dff.kit.holds', '{n} things', { n: sizeOf(mod) }) })]));
  }
  foot.addEventListener('click', (e) => { if (mod && !footOn && !(/** @type {any} */ (e.target).closest?.('.k-b'))) { footOn = true; drawFoot(); } });

  // ---- THE OBJECT WINDOW
  function drawLeft() {
    if (!mod || !leftOn) return;
    const d = dungeon(), keep = left.querySelector('.k-list')?.scrollTop ?? 0, list = el('div', { class: 'k-list' });
    const tabs = d ? el('div', { class: 'k-tabs' }, [['mod', t('dff.kit.tabMod', 'Mod')], ['parts', t('dff.kit.tabParts', 'Parts')], ['placed', t('dff.kit.tabPlaced', 'Placed')]].map(([id, w]) => el('button', { type: 'button', class: tab === id ? 'on' : '', textContent: w, on: { click: () => { tab = id; filter = ''; group = null; drawLeft(); } } }))) : null;
    const rows = () => { list.replaceChildren(...(tab === 'parts' && d ? partRows(d) : tab === 'placed' && d ? placedRows(d) : modRows())); };
    const search = el('input', { class: 'k-find', type: 'search', value: filter, placeholder: t('dff.kit.search', 'Search'), 'aria-label': t('dff.kit.search', 'Search'), on: { input: (/** @type {any} */ e) => { filter = e.target.value.toLowerCase(); rows(); } } });
    rows(); left.replaceChildren(...[tabs, search, list].filter(Boolean)); list.scrollTop = keep;
  }
  const row = (/** @type {string} */ name, /** @type {() => void} */ fn, cls = '', note = '') => el('button', { type: 'button', class: `k-row ${cls}`, on: { click: fn } }, el('span', { textContent: name }), note ? el('i', { textContent: note }) : null);
  function modRows() {
    const out = [row(t('dff.kit.about', 'About this mod'), () => { sel = null; draw(); }, sel ? '' : 'on')];
    for (const k of KINDS) {
      const l = mod[k].filter((/** @type {any} */ x) => !filter || x.name.toLowerCase().includes(filter)), up = filter ? l.length : openKinds.has(k);
      if (filter && !l.length) continue;
      out.push(row(`${up ? '\u25be' : '\u25b8'} ${KIND_WORD[k]()}`, () => { if (openKinds.has(k)) openKinds.delete(k); else openKinds.add(k); drawLeft(); }, 'head', String(mod[k].length)));
      if (up) { for (const x of l) out.push(row(x.name || '-', () => open(k, x.id), `in ${sel?.id === x.id ? 'on' : ''}`)); if (!filter && k !== 'builds') out.push(row(t('dff.kit.plusNew', '+ New {what}', { what: ONE_WORD[k]() }), () => add(k), 'in')); if (k === 'builds' && !l.length) out.push(el('p', { class: 'k-body', style: 'font-size:13px', textContent: KIND_HELP.builds() })); }
    }
    return out;
  }
  function partRows(/** @type {any} */ d) {
    const parts = o.data()?.parts(), out = [];
    const own = [
      { name: t('dff.kit.wayIn', 'Way in'), make: () => ({ k: 's' }), one: 's' }, { name: t('dff.kit.wayOut', 'Way out'), make: () => ({ k: 'x' }) }, { name: t('dff.kit.light', 'Light'), make: () => ({ k: 'l', rad: 9 }), up: 2.2 }, { name: t('dff.kit.enemy', 'Enemy'), make: () => ({ k: 'e', foe: mod.creatures[0] ? { c: mod.creatures[0].id } : { b: o.foes()[0]?.b ?? 0 } }), up: 1 },
      { name: t('dff.kit.treasure', 'Treasure'), make: () => ({ k: 't' }) }, { name: t('dff.kit.personHere', 'Person'), make: () => { const p = mod.people[0] ?? add('people', {}, true); return p ? { k: 'p', who: p.id } : null; } }, { name: t('dff.kit.spot', 'Event spot'), make: () => { const e = add('events', { when: { k: 'touch' } }, true); return e ? { k: 'z', rad: 2, v: e.id } : null; }, up: 1 },
    ];
    if (!group && !filter) {
      out.push(row(t('dff.kit.addRoom', 'Copy in an original block'), pickRoom, 'head'));
      for (const p of own) out.push(row(`+ ${p.name}`, () => put(p), 'in'));
      if (!parts) out.push(el('p', { class: 'k-body', textContent: o.status() || t('dff.kit.reading', 'Reading your game files...') }));
      else for (const g of parts) out.push(row(`\u25b8 ${g.name}`, () => { group = g.id; drawLeft(); }, 'head', String(g.items.length)));
      return out;
    }
    const g = parts?.find((/** @type {any} */ x) => x.id === group), from = g ? g.items : (parts ?? []).flatMap((/** @type {any} */ x) => x.items);
    if (g) out.push(row(`\u2190 ${g.name}`, () => { group = null; filter = ''; drawLeft(); }, 'head'));
    for (const x of from.filter((/** @type {any} */ y) => !filter || `${y.name} ${y.m ?? y.f}`.toLowerCase().includes(filter)).slice(0, 300)) out.push(row(x.name, () => put({ name: x.name, make: () => (x.m ? { k: 'm', m: x.m, ...(x.d ? { d: x.d } : {}) } : { k: 'f', f: [...x.f] }), up: x.f ? 0.6 : 0 }), lastPart === x ? 'on' : '', x.m ? `#${x.m}` : ''));
    return out;
  }
  const KW = /** @type {Record<string, () => string>} */ ({ m: () => t('dff.kit.kModel', 'Piece'), f: () => t('dff.kit.picture1', 'Picture'), l: () => t('dff.kit.light', 'Light'), e: () => t('dff.kit.enemy', 'Enemy'), t: () => t('dff.kit.treasure', 'Treasure'), s: () => t('dff.kit.wayIn', 'Way in'), x: () => t('dff.kit.wayOut', 'Way out'), z: () => t('dff.kit.spot', 'Event spot'), p: () => t('dff.kit.personHere', 'Person') });
  const partName = (/** @type {any} */ x) => { if (x.k === 'e') return x.foe.c ? find(mod, 'creatures', x.foe.c)?.name ?? '?' : o.foes().find((/** @type {any} */ f) => f.b === x.foe.b)?.name ?? KW.e(); if (x.k === 'p') return find(mod, 'people', x.who)?.name ?? '?'; if (x.k === 'z') return find(mod, 'events', x.v)?.name ?? KW.z(); if (x.k === 'm' || x.k === 'f') { const hit = (o.data()?.parts() ?? []).flatMap((/** @type {any} */ g) => g.items).find((/** @type {any} */ y) => (x.m ? y.m === x.m : y.f && y.f[0] === x.f[0] && y.f[1] === x.f[1])); return hit?.name ?? `${KW[x.k]()} ${x.m ?? x.f.join('.')}`; } return KW[x.k](); };
  let names = new Map();
  const nameOf = (/** @type {any} */ x) => { const k = `${x.k}${x.m ?? ''}${x.f ?? ''}${JSON.stringify(x.foe ?? x.who ?? x.v ?? '')}`; if (!names.has(k)) { names.set(k, partName(x)); if (names.size > 3000) names = new Map(); } return names.get(k); };
  function placedRows(/** @type {any} */ d) {
    names = new Map();
    const order = 'sxepztlmf', l = [...d.objs].sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k) || a.i - b.i).filter((x) => !filter || nameOf(x).toLowerCase().includes(filter));
    return [...l.slice(0, 500).map((x) => row(nameOf(x), () => { chosen.clear(); chosen.add(x.i); view()?.choose(chosen); view()?.focus(); drawLeft(); drawRight(); drawStep(); }, chosen.has(x.i) ? 'on' : '', KW[x.k]())), ...(l.length > 500 ? [el('p', { class: 'k-body', textContent: t('dff.kit.more', '{n} more. Type to narrow the list.', { n: l.length - 500 }) })] : []), ...(l.length ? [] : [el('p', { class: 'k-body', textContent: t('dff.kit.nothingPlaced', 'Nothing is placed yet. Choose a part under Parts.') })])];
  }

  // ---- building
  const nextId = (/** @type {any} */ d) => d.objs.reduce((/** @type {number} */ n, /** @type {any} */ x) => Math.max(n, x.i), 0) + 1;
  function put(/** @type {any} */ part) {
    const d = dungeon(); if (!d) return;
    if (d.objs.length >= PIECES_MAX) { tell(t('dff.kit.fullDungeon', 'This dungeon has all the pieces it can hold: {n}.', { n: PIECES_MAX })); return; }
    const made = part.make(); if (!made) return;
    const at = view()?.at() ?? [0, 0, 0], had = part.one ? d.objs.find((/** @type {any} */ x) => x.k === part.one) : null;
    if (had) { had.at = at; chosen.clear(); chosen.add(had.i); } else { const x = { i: nextId(d), at: [at[0], Math.round((at[1] + (part.up ?? 0)) * 1000) / 1000, at[2]], ...made }; d.objs.push(x); chosen.clear(); chosen.add(x.i); }
    view()?.choose(chosen); if (view()) view().tool = 'move';
    changed(true); drawRight();
  }
  function pickRoom() {
    const d = dungeon(), rooms = o.data()?.rooms() ?? [], words = /** @type {any} */ ({ N: t('dff.kit.bN', 'Inner block'), W: t('dff.kit.bW', 'Flooded block'), S: t('dff.kit.bS', 'Entrance block'), B: t('dff.kit.bB', 'Edge block'), M: t('dff.kit.bM', 'Crypt block') });
    if (!rooms.length) { tell(o.status() || t('dff.kit.reading', 'Reading your game files...')); return; }
    F.choose(t('dff.kit.addRoom', 'Copy in an original block'), rooms.map((/** @type {any} */ r) => ({ name: r.name.replace('.RDB', ''), note: words[r.sort], pick: () => {
      const at = d.objs.length ? view()?.at() ?? [0, 0, 0] : [0, 0, 0], grid = d.objs.length ? at.map((/** @type {number} */ v, /** @type {number} */ i) => (i === 1 ? 0 : Math.round(v / 51.2) * 51.2)) : [0, 0, 0];
      let all = roomFrom(o.block(r.i), grid, nextId(d));
      if (d.objs.some((/** @type {any} */ x) => x.k === 's')) all = all.filter((x) => x.k !== 's');
      if (d.objs.length + all.length > PIECES_MAX) { tell(t('dff.kit.noFit', 'That block has {n} pieces, more than this dungeon has room for.', { n: all.length })); return; }
      d.objs.push(...all); chosen.clear(); view()?.choose(chosen); changed(); draw(); view()?.home();
      tell(t('dff.kit.roomIn', '{n} pieces were copied in. Change them as you like.', { n: all.length }));
    } })));
  }
  const picked = () => dungeon()?.objs.filter((/** @type {any} */ x) => chosen.has(x.i)) ?? [];
  function nudge(/** @type {number} */ i, /** @type {number} */ by) { const g = (view()?.grid || 0.1) * by; for (const x of picked()) x.at[i] = Math.round((x.at[i] + g) * 1000) / 1000; changed(); drawRight(); }
  function spin(/** @type {number} */ a) { for (const x of picked()) { const r = x.r ?? [0, 0, 0]; x.r = [r[0], (((r[1] + a) % 360) + 360) % 360, r[2]]; } changed(); drawRight(); }
  function remove() { const d = dungeon(); if (!d || !chosen.size) return; d.objs = d.objs.filter((/** @type {any} */ x) => !chosen.has(x.i)); for (const x of d.objs) if (x.u?.nx && chosen.has(x.u.nx)) x.u.nx = 0; chosen.clear(); changed(); view()?.dungeon(d); view()?.choose(chosen); drawRight(); drawStep(); if (tab === 'placed') drawLeft(); }
  function copy() { clip = structuredClone(picked()); paste(true); }
  function paste(beside = false) {
    const d = dungeon(); if (!d || !clip.length || d.objs.length + clip.length > PIECES_MAX) return;
    let n = nextId(d); const as = new Map(clip.map((x) => [x.i, n++])), by = beside ? [view()?.grid || 0.8, 0, view()?.grid || 0.8] : [0, 0, 0];
    chosen.clear();
    for (const x of structuredClone(clip)) { x.i = as.get(x.i); x.at = x.at.map((/** @type {number} */ v, /** @type {number} */ i) => v + by[i]); if (x.u?.nx) x.u.nx = as.get(x.u.nx) ?? 0; d.objs.push(x); chosen.add(x.i); }
    view()?.choose(chosen); changed(); drawRight(); drawStep();
  }
  /** What the render window tells: something touched, pulled, let go. */
  const hooks = {
    pick(/** @type {number} */ i, /** @type {boolean} */ more) {
      if (wiring && i) { const x = dungeon()?.objs.find((/** @type {any} */ y) => y.i === wiring); if (x?.u && i !== wiring) { x.u.nx = i; changed(); } chosen.clear(); chosen.add(wiring); wiring = 0; stageHint(); }
      else if (!i) { if (!more) chosen.clear(); } else if (more || many) { if (chosen.has(i)) chosen.delete(i); else chosen.add(i); } else { chosen.clear(); chosen.add(i); }
      view()?.choose(chosen); drawRight(); drawStep(); if (tab === 'placed') drawLeft();
    },
    moved() { kept = false; }, done() { changed(); drawRight(); }, missing() {},
    baseOf: (/** @type {any} */ foe) => (foe.c ? find(mod, 'creatures', foe.c)?.b ?? 0 : foe.b), faceOf: (/** @type {string} */ id) => { const p = find(mod, 'people', id); return p ? o.faceOf(p) : null; },
  };
  let many = false;
  function drawTools() {
    const v = view(), d = dungeon();
    tools.style.display = d && v ? '' : 'none'; step.style.display = d && v && chosen.size ? '' : 'none';
    if (!d || !v) return;
    const tool = (/** @type {string} */ id, /** @type {string} */ w) => btn(w, () => { v.tool = id; drawTools(); }, v.tool === id ? 'on' : '');
    tools.replaceChildren(tool('look', t('dff.kit.tLook', 'Look')), tool('move', t('dff.kit.tMove', 'Move')), tool('turn', t('dff.kit.tTurn', 'Turn')),
      btn(v.grid ? t('dff.kit.grid', 'Grid {n}', { n: v.grid }) : t('dff.kit.gridOff', 'Grid off'), () => F.choose(t('dff.kit.gridTitle', 'Grid, in metres'), GRIDS.map((g) => ({ name: g ? String(g) : t('dff.kit.off', 'Off'), on: g === v.grid, pick: () => { v.grid = g; drawTools(); } })))), btn(t('dff.kit.magnet', 'Snap'), () => { v.pull = !v.pull; drawTools(); }, v.pull ? 'on' : '', { title: t('dff.kit.magnetHelp', 'Pieces join edge to edge') }),
      btn(t('dff.kit.many', 'Many'), () => { many = !many; drawTools(); }, many ? 'on' : '', { title: t('dff.kit.manyHelp', 'Touch adds to the choice') }), btn(t('dff.kit.fit', 'See all'), () => v.home()), btn('+', () => v.zoom(1 / 1.25), '', { 'aria-label': t('dff.kit.zoomIn', 'Zoom in') }), btn('\u2212', () => v.zoom(1.25), '', { 'aria-label': t('dff.kit.zoomOut', 'Zoom out') }),
      btn(v.cut < 1e8 ? t('dff.kit.cutAt', 'Roof cut') : t('dff.kit.cut', 'Cut roof'), () => { const b = d.objs.map((/** @type {any} */ x) => x.at[1]); const hi = Math.max(...b, 2), lo = Math.min(...b, 0); if (v.cut < 1e8) { v.cut = v.cut - 2.4 < lo ? 1e9 : v.cut - 2.4; } else v.cut = hi + 1.2; drawTools(); }, v.cut < 1e8 ? 'on' : ''),
      btn('Lit', () => { v.lit = !v.lit; drawTools(); }, v.lit ? 'on' : '', { title: 'Preview dungeon lighting and fog' }),
      btn('Drop', () => { const n = v.dropToFloor?.(chosen) ?? 0; if (n) { changed(); drawRight(); tell(`Dropped ${n} piece(s) to floor.`); } else tell('Select pieces above a floor first.'); }),
      btn('Layers', () => F.choose('Layer Visibility', [
        { name: `Architecture: ${v.layers.arch ? 'ON' : 'OFF'}`, pick: () => { v.layers.arch = !v.layers.arch; } },
        { name: `Lights: ${v.layers.lights ? 'ON' : 'OFF'}`, pick: () => { v.layers.lights = !v.layers.lights; } },
        { name: `Enemies: ${v.layers.foes ? 'ON' : 'OFF'}`, pick: () => { v.layers.foes = !v.layers.foes; } },
        { name: `Triggers: ${v.layers.triggers ? 'ON' : 'OFF'}`, pick: () => { v.layers.triggers = !v.layers.triggers; } },
      ])),
      btn('Stamps', () => F.choose('Room Prefabs / Stamps', [
        ...(chosen.size ? [{ name: `+ Save ${chosen.size} selected as Stamp`, pick: () => { const saved = savePrefab(`Stamp ${listPrefabs().length + 1}`, picked()); if (saved) tell(`Saved stamp "${saved.name}".`); } }] : []),
        ...listPrefabs().map((pf) => ({ name: `Place: ${pf.name} (${pf.objs.length} pcs)`, pick: () => { const placed = stampPrefab(pf, d, v.at()); chosen.clear(); for (const p of placed) chosen.add(p.i); v.choose(chosen); changed(true); drawRight(); tell(`Stamped ${placed.length} pieces.`); } })),
      ])));
    drawStep();
  }
  function drawStep() {
    step.style.display = dungeon() && view() && chosen.size ? '' : 'none';
    step.replaceChildren(btn('\u2191', () => nudge(1, 1), '', { 'aria-label': t('dff.kit.raise', 'Raise') }), btn('\u2193', () => nudge(1, -1), '', { 'aria-label': t('dff.kit.lower', 'Lower') }), btn('\u21ba', () => spin(-(view()?.grid ? 90 : 15)), '', { 'aria-label': t('dff.kit.turnL', 'Turn left') }), btn('\u21bb', () => spin(view()?.grid ? 90 : 15), '', { 'aria-label': t('dff.kit.turnR', 'Turn right') }), btn(t('dff.kit.focus', 'Focus'), () => view()?.focus()), btn(t('dff.make.copy', 'Copy'), copy), btn(t('dff.make.remove', 'Remove'), remove, 'bad'));
  }
  function stageHint() {
    const d = dungeon();
    if (!mod || !sel) { hint.textContent = ''; return; }
    if (wiring) hint.textContent = t('dff.kit.wireHint', 'Touch the piece it sets going.');
    else if (d && !view()) hint.textContent = o.status() || t('dff.kit.reading', 'Reading your game files...');
    else if (d && !d.objs.length) hint.textContent = t('dff.kit.emptyHint', 'Copy in an original block, or add pieces from Parts.');
    else hint.textContent = '';
  }

  // ---- PROPERTIES of what is chosen in the render window
  function drawRight() {
    const d = dungeon();
    if (!d || !rightOn) return;
    const body = el('div', { class: 'k-body' }), l = picked(), again = () => { changed(); drawRight(); };
    if (!l.length) body.append(el('h3', { textContent: d.name || '-' }), ...dungeonForm(d));
    else if (l.length > 1) body.append(el('h3', { textContent: t('dff.kit.nChosen', '{n} chosen', { n: l.length }) }), el('p', { textContent: t('dff.kit.nHelp', 'Move, turn, copy or remove them together.') }));
    else {
      const x = l[0], r = { x: x.r?.[0] ?? 0, y: x.r?.[1] ?? 0, z: x.r?.[2] ?? 0 };
      body.append(el('h3', { textContent: nameOf(x) }), el('h4', { textContent: t('dff.kit.transform', 'Position and turn') }), el('div', { class: 'k-two' }, [0, 1, 2].map((i) => F.num(x.at, i, -4000, 4000, 0.1, 'XYZ'[i]))));
      if (x.k === 'm' || x.k === 'x') body.append(el('div', { class: 'k-two', style: 'margin-top:6px' }, ['x', 'y', 'z'].map((k) => { const n = F.num(r, k, 0, 360, 1, k); n.addEventListener('change', () => { x.r = [r.x, r.y, r.z]; changed(); }); return n; })));
      if (x.k === 'e') body.append(F.row(t('dff.kit.enemy', 'Enemy'), F.foe(x, 'foe')), F.tick(x, 'calm', t('dff.kit.calm', 'Does not attack first')));
      if (x.k === 'l' || x.k === 'z') body.append(F.row(t('dff.kit.reach', 'Reach, metres'), F.num(x, 'rad', 0.5, 24, 0.5)));
      if (x.k === 'z') body.append(F.row(t('dff.kit.event1', 'event'), F.thing(x, 'v', 'events')), x.v ? btn(t('dff.kit.editEvent', 'Edit the event'), () => open('events', x.v)) : '');
      if (x.k === 'p') body.append(F.row(t('dff.kit.person1', 'person'), F.thing(x, 'who', 'people')), x.who ? btn(t('dff.kit.editPerson', 'Edit this person'), () => open('people', x.who)) : '');
      if (x.k === 't') { const g = x.g ??= []; body.append(el('h4', { textContent: t('dff.kit.inside', 'Holds, besides the usual find') }), ...g.map((/** @type {string} */ _, /** @type {number} */ i) => el('div', { class: 'k-two', style: 'margin:4px 0' }, F.thing(g, /** @type {any} */ (i), 'items'), btn('\u2715', () => { g.splice(i, 1); again(); }, 'bad', { 'aria-label': t('dff.make.remove', 'Remove') }))), g.length < 8 ? btn(t('dff.kit.plusItem', '+ Item'), () => { g.push(mod.items[0]?.id ?? ''); again(); }) : ''); }
      if (x.k === 'm') body.append(...doorForm(x, again), ...useForm(d, x, again));
      if (x.k === 's') body.append(el('p', { textContent: t('dff.kit.inHelp', 'The player arrives here. Keep it just above a floor.') }));
      if (x.k === 'x') body.append(el('p', { textContent: t('dff.kit.outHelp', 'This door leads back outside.') }));
    }
    const keep = right.querySelector('.k-body')?.scrollTop ?? 0;
    right.replaceChildren(body); body.scrollTop = keep;
  }
  const LOCKS = () => [[0, t('dff.kit.lk0', 'Not locked')], [3, t('dff.kit.lk1', 'Easy lock')], [7, t('dff.kit.lk2', 'Hard lock')], [12, t('dff.kit.lk3', 'Very hard lock')], [15, t('dff.kit.lk4', 'Magic: only a lever opens it')]];
  const doorForm = (/** @type {any} */ x, /** @type {() => void} */ again) => [F.tick({ get d() { return x.d ? 1 : 0; }, set d(v) { if (v) x.d = 'DOR'; else { delete x.d; delete x.lk; } setTimeout(again, 0); } }, 'd', t('dff.kit.isDoor', 'Opens as a door')), ...(x.d ? [F.row(t('dff.kit.lock', 'Lock'), F.pick(t('dff.kit.lock', 'Lock'), LOCKS().reduce((a, b) => (Math.abs(/** @type {number} */ (b[0]) - (x.lk ?? 0)) < Math.abs(/** @type {number} */ (a[0]) - (x.lk ?? 0)) ? b : a))[0], () => LOCKS().map(([v, name]) => ({ v, name })), (v) => { if (v) x.lk = v; else delete x.lk; }))] : [])];
  const WORKS = () => [['', t('dff.kit.uNone', 'Nothing')], ['up', t('dff.kit.uUp', 'Moves up')], ['down', t('dff.kit.uDown', 'Moves down')], ['east', t('dff.kit.uEast', 'Moves along red')], ['west', t('dff.kit.uWest', 'Moves back along red')], ['north', t('dff.kit.uNorth', 'Moves along blue')], ['south', t('dff.kit.uSouth', 'Moves back along blue')], ['turn', t('dff.kit.uTurn', 'Turns')], ['go', t('dff.kit.uGo', 'Sends the player to the linked piece')],
    ['chain', t('dff.kit.uChain', 'Only sets the linked piece going')], ['unlock', t('dff.kit.uUnlock', 'Unlocks (a door)')], ['lock', t('dff.kit.uLock', 'Locks (a door)')], ['open', t('dff.kit.uOpen', 'Opens (a door)')], ['close', t('dff.kit.uClose', 'Closes (a door)')], ['hurt', t('dff.kit.uHurt', 'Hurts the player')], ['poison', t('dff.kit.uPoison', 'Poisons the player')], ['drain', t('dff.kit.uDrain', 'Drains magicka')]];
  function useForm(/** @type {any} */ d, /** @type {any} */ x, /** @type {() => void} */ again) {
    const u = x.u, now2 = u ? Object.entries(USE).find(([, v]) => v === u.f)?.[0] ?? 'own' : '', way = ['up', 'down', 'east', 'west', 'north', 'south'].includes(now2), to = u?.nx ? d.objs.find((/** @type {any} */ y) => y.i === u.nx) : null;
    const set = (/** @type {string} */ k) => { if (!k) { delete x.u; return; } const f = /** @type {any} */ (USE)[k]; x.u = { f, ax: k === 'turn' ? 4 : f, du: u?.du || 32, mg: k === 'turn' ? 512 : way || u?.mg > 400 ? u?.mg || 128 : ['up', 'down', 'east', 'west', 'north', 'south'].includes(k) ? 128 : u?.mg || 10, tr: u?.tr ?? TRIGGER.press, sn: u?.sn ?? 0, nx: u?.nx ?? 0 }; };
    const metres = u ? { get m() { return Math.round((u.mg / 40) * 100) / 100; }, set m(v) { u.mg = Math.round(v * 40); }, get s() { return Math.round((u.du / 16) * 10) / 10; }, set s(v) { u.du = Math.round(v * 16); }, get a() { return Math.round((u.mg / 2048) * 360); }, set a(v) { u.mg = Math.round((v / 360) * 2048); } } : null;
    return [el('h4', { textContent: t('dff.kit.whenUsed', 'When it is set going') }), F.row(t('dff.kit.it', 'It'), F.pick(t('dff.kit.whenUsed', 'When it is set going'), now2, () => [...WORKS().map(([v, name]) => ({ v, name })), ...(now2 === 'own' ? [{ v: 'own', name: t('dff.kit.uOwn', 'As in the original') }] : [])], (v) => { if (v !== 'own') set(v); })),
      ...(u ? [...(way ? [F.row(t('dff.kit.far', 'How far, metres'), F.num(metres, 'm', 0, 100, 0.1))] : []), ...(now2 === 'turn' ? [F.row(t('dff.kit.degrees', 'How far, degrees'), F.num(metres, 'a', 0, 360, 5))] : []), ...(way || now2 === 'turn' ? [F.row(t('dff.kit.seconds', 'Seconds it takes'), F.num(metres, 's', 0.1, 60, 0.1))] : []), ...(['hurt', 'drain'].includes(now2) ? [F.row(t('dff.kit.power', 'Strength'), F.num(u, 'mg', 1, 200))] : []),
        F.row(t('dff.kit.by', 'Set going by'), F.pick(t('dff.kit.by', 'Set going by'), u.tr, () => [{ v: TRIGGER.press, name: t('dff.kit.byPress', 'The player uses it') }, { v: TRIGGER.step, name: t('dff.kit.byStep', 'The player touches it') }, { v: TRIGGER.hit, name: t('dff.kit.byHit', 'The player strikes it') }, { v: TRIGGER.linked, name: t('dff.kit.byLink', 'Only another piece') }, ...([0, 1, 2, 5].includes(u.tr) ? [] : [{ v: u.tr, name: t('dff.kit.uOwn', 'As in the original') }])], (v) => { u.tr = v; })),
        el('h4', { textContent: t('dff.kit.then', 'Then it sets going') }), el('div', { class: 'k-two' }, el('span', { textContent: to ? nameOf(to) : t('dff.kit.nothingElse', 'Nothing else') }), btn(t('dff.kit.link', 'Link'), () => { wiring = x.i; stageHint(); }, wiring === x.i ? 'on' : ''), to ? btn(t('dff.kit.unlink', 'Unlink'), () => { u.nx = 0; again(); }) : '')] : [])];
  }
  const dungeonForm = (/** @type {any} */ d) => [F.row(t('dff.make.name', 'Name'), F.text(d, 'name')), F.row(t('dff.kit.wayDown', 'Its door stands in'), F.place(d, 'door', false)), F.row(t('dff.kit.doorLook', 'Its door is'), F.pick(t('dff.kit.doorLook', 'Its door is'), d.dm, () => DOOR_MODELS.map((v, i) => ({ v, name: [t('dff.kit.dm0', 'Grey mausoleum'), t('dff.kit.dm1', 'Dark mausoleum'), t('dff.kit.dm2', 'Red mausoleum'), t('dff.kit.dm3', 'White mausoleum'), t('dff.kit.dm4', 'Mausoleum gate'), t('dff.kit.dm5', 'Stair down'), t('dff.kit.dm6', 'Laboratory door')][i] })), (v) => { d.dm = v; })), F.row(t('dff.kit.walls', 'Walls'), btn('\u2190', () => { d.look = (d.look + 9999) % 10000; changed(); drawRight(); }, '', { 'aria-label': t('dff.kit.prev', 'Previous') }), F.num(d, 'look', 0, 9999), btn('\u2192', () => { d.look = (d.look + 1) % 10000; changed(); drawRight(); }, '', { 'aria-label': t('dff.kit.next', 'Next') })),
    F.row(t('dff.kit.land', 'Land'), F.pick(t('dff.kit.land', 'Land'), d.clime, () => [t('dff.kit.desert', 'Desert'), t('dff.kit.mountain', 'Mountain'), t('dff.kit.woods', 'Woodland'), t('dff.kit.swamp', 'Swamp')].map((name, v) => ({ v, name })), (v) => { d.clime = v; })), F.tick({ get w() { return d.water != null ? 1 : 0; }, set w(v) { d.water = v ? -2 : null; setTimeout(drawRight, 0); } }, 'w', t('dff.kit.water', 'Water')), ...(d.water != null ? [F.row(t('dff.kit.waterAt', 'Water height'), F.num(d, 'water', -60, 60, 0.2))] : []),
    el('p', { textContent: t('dff.kit.dungeonHelp', 'Touch a piece to change it. Drag an empty part of the view to look round, two fingers to slide and zoom.') }), removeBtn('dungeons', d)];
  const removeBtn = (/** @type {string} */ kind, /** @type {any} */ x) => el('div', { class: 'k-two', style: 'margin-top:18px' }, btn('Use Info', () => openUseInfo({ mod, record: x, open, sheet: F.sheet, close: F.shut })), btn(t('dff.make.copy', 'Copy'), () => { const c = { ...structuredClone(x), id: newId(), name: `${x.name} 2`.slice(0, 60) }; if (mod[kind].length < MOST[/** @type {keyof typeof MOST} */ (kind)]) { mod[kind].push(c); changed(); open(kind, c.id); } }), btn(t('dff.make.remove', 'Remove'), () => { const by = usersOf(mod, x.id); const go = () => { F.shut(); mod[kind] = mod[kind].filter((/** @type {any} */ y) => y.id !== x.id); sel = null; settle(); draw(); }; if (!by.length) { go(); return; } F.sheet(t('dff.kit.remove1', 'Remove {name}?', { name: x.name }), [el('p', { class: 'k-body', textContent: t('dff.kit.remove2', 'It is used by {names}.', { names: by.slice(0, 6).map((b) => b.name).join(', ') }) })], [btn(t('dff.make.remove', 'Remove'), go, 'bad'), btn(t('dff.kit.keep', 'Keep it'), F.shut)]); }, 'bad'));

  // ---- THE FORMS
  const again = () => { changed(); draw(); };
  const FORM = /** @type {Record<string, (x: any) => any[]>} */ ({
    vars: (x) => [F.row(t('dff.kit.startsAt', 'Starts at'), F.num(x, 'n', -1e6, 1e6))],
    people: (x) => [
      F.row(t('dff.make.look', 'Look'), F.pick(t('dff.make.look', 'Look'), x.look, () => [{ v: 'folk', name: t('dff.make.lookFolk', 'Townsperson') }, { v: 'walker', name: t('dff.kit.walker', 'Walking townsperson') }, { v: 'class', name: t('dff.make.lookClass', 'Fighter or creature') }], (v) => { x.look = v; })),
      ...(x.look === 'folk' ? [folkRow(x)] : x.look === 'walker' ? [walkRow(x)] : [F.row(t('dff.make.class', 'Kind'), F.pick(t('dff.make.class', 'Kind'), x.c, () => o.foes().map((/** @type {any} */ f) => ({ v: f.b, name: f.name })), (v) => { x.c = v; })), F.row(t('dff.make.sex', 'Man or woman'), F.part(x, 'g', 'sex')), F.row(t('dff.make.does', 'What they do'), F.pick(t('dff.make.does', 'What they do'), x.act, () => [{ v: 'stand', name: t('dff.kit.stand', 'Stands') }, { v: 'walk', name: t('dff.kit.walk', 'Walks about') }, { v: 'guard', name: t('dff.kit.guard', 'Guards the place') }], (v) => { x.act = v; }))]),
      F.row(t('dff.kit.where', 'Where'), F.place(x, 'at')), ...(x.at.k === 'dun' ? [el('p', { textContent: t('dff.kit.inDungeon', 'Place them in the dungeon with Parts, Person.') })] : []),
      F.row(t('dff.kit.dialogue', 'Dialogue'), F.thing(x, 'talk', 'talks', true)), ...(x.talk ? [btn(t('dff.kit.editTalk', 'Edit the dialogue'), () => open('talks', x.talk))] : [el('div', { class: 'k-f wide' }, el('label', { textContent: t('dff.make.words1', 'Says') }), F.area(x, 'say', 300))]), F.tick(x, 'hide', t('dff.kit.hidden', 'Hidden until they follow the player')),
      ...mindForm(x), ...dayForm(x),
    ],
    chatter: (x) => [el('p', { textContent: t('dff.kit.chatHow', 'The first says a line, the second answers, and so on by turns. Townspeople use it as well as your own people.') }), ...x.lines.map((/** @type {string} */ _, /** @type {number} */ i) => el('div', { class: 'k-f' }, el('label', { textContent: i % 2 ? t('dff.kit.second', 'Second') : t('dff.kit.first', 'First') }), el('div', { class: 'k-two', style: 'flex-wrap:nowrap' }, F.text(x.lines, /** @type {any} */ (i), 200, t('dff.kit.theySay', 'What they say')), btn('\u2715', () => { x.lines.splice(i, 1); again(); }, 'bad', { 'aria-label': t('dff.make.remove', 'Remove') })))), x.lines.length < 8 ? btn(t('dff.kit.plusLine', '+ Line'), () => { x.lines.push(''); again(); }) : '', el('h4', { textContent: t('dff.kit.onlyIf', 'Only if') }), F.words(x.if, 'if')],
    talks: talkForm, quests: questForm,
    items: (x) => {
      const bases = itemBases(x.sort), metals = x.sort === 'weapon' ? WEAPON_METALS : x.sort === 'armor' ? ARMOR_METALS : null;
      return [F.row(t('dff.kit.sort', 'Sort'), F.pick(t('dff.kit.sort', 'Sort'), x.sort, () => [{ v: 'weapon', name: t('dff.kit.weapon', 'Weapon') }, { v: 'armor', name: t('dff.kit.armor', 'Armor') }, { v: 'thing', name: t('dff.kit.thing', 'Thing') }], (v) => { x.sort = v; const b = itemBases(v)[0]; x.t = b.t; x.g = b.g; x.mat = v === 'armor' ? 0x200 : 1; })),
        F.row(t('dff.kit.base', 'Made from'), F.pick(t('dff.kit.base', 'Made from'), x.t, () => bases.map((b) => ({ v: b.t, name: b.name })), (v) => { x.t = v; x.g = bases.find((b) => b.t === v)?.g ?? ''; })), ...(metals ? [F.row(t('dff.kit.metal', 'Material'), F.pick(t('dff.kit.metal', 'Material'), x.mat, () => metals.map((m) => ({ v: m.n, name: m.name })), (v) => { x.mat = v; }))] : []),
        ...(x.sort === 'weapon' ? [F.row(t('dff.kit.damage', 'Damage'), F.num(x, 'lo', 0, 200, 1, t('dff.kit.least', 'Least')), F.num(x, 'hi', 0, 400, 1, t('dff.kit.most', 'Most'))), el('p', { textContent: t('dff.kit.damageHelp', 'Leave both at 0 for its usual damage.') })] : []), F.row(t('dff.kit.value', 'Value, gold'), F.num(x, 'value', 0, 1e6)), F.row(t('dff.kit.weight', 'Weight, kg'), F.num(x, 'kg', 0, 200, 0.1)),
        F.tick(x, 'sold', t('dff.kit.sold', 'Sold in shops')),
        el('h4', { textContent: t('dff.kit.powers', 'Magic') }), ...x.pow.map((/** @type {number[]} */ p, /** @type {number} */ i) => el('div', { class: 'k-word' }, el('span', { class: 'k-say', textContent: powerName(p) }), btn('\u2715', () => { x.pow.splice(i, 1); again(); }, 'k-x bad', { 'aria-label': t('dff.make.remove', 'Remove') }))),
        x.pow.length < 8 ? btn(t('dff.kit.plusPower', '+ Magic'), () => F.choose(t('dff.kit.powers', 'Magic'), powerList().flatMap((p) => p.ps.map((q) => ({ name: [p.name, q.name].filter(Boolean).join(': '), pick: () => { x.pow.push([p.t, q.p]); again(); } }))))) : ''];
    },
    spells: (x) => [F.row(t('dff.kit.element', 'Element'), F.pick(t('dff.kit.element', 'Element'), x.el, () => ELEMENT().map((name, v) => ({ v, name })), (v) => { x.el = v; })), F.row(t('dff.kit.target', 'Reaches'), F.pick(t('dff.kit.target', 'Reaches'), x.range, () => RANGE().map((name, v) => ({ v, name })), (v) => { x.range = v; })), F.row(t('dff.kit.icon', 'Icon number'), F.num(x, 'icon', 0, 68)), F.tick(x, 'sold', t('dff.kit.taught', 'Sold where spells are sold')),
      el('h4', { textContent: t('dff.kit.effects', 'Effects') }), ...x.fx.map((/** @type {any} */ f, /** @type {number} */ i) => { const e = effectOf(f); return el('div', { class: 'k-card' }, el('header', {}, el('b', { textContent: e?.name ?? '?' }), btn('\u2715', () => { x.fx.splice(i, 1); again(); }, 'bad', { 'aria-label': t('dff.make.remove', 'Remove') })), F.row(t('dff.kit.effect', 'Effect'), F.pick(t('dff.kit.effect', 'Effect'), `${f.t},${f.s}`, () => effectList().map((y) => ({ v: `${y.t},${y.s}`, name: y.name })), (v) => { [f.t, f.s] = v.split(',').map(Number); })),
        ...(e?.mg ? [F.row(t('dff.kit.strength', 'Strength'), F.num(f, 'lo', 1, 500, 1, t('dff.kit.least', 'Least')), F.num(f, 'hi', 1, 500, 1, t('dff.kit.most', 'Most'))), F.row(t('dff.kit.perLevel', 'More each level'), F.num(f, 'up', 0, 100))] : []), ...(e?.du ? [F.row(t('dff.kit.rounds', 'Lasts, rounds'), F.num(f, 'du', 1, 200))] : []), ...(e?.ch ? [F.row(t('dff.kit.chance', 'Chance, percent'), F.num(f, 'ch', 1, 100))] : [])); }),
      x.fx.length < 3 ? btn(t('dff.kit.plusEffect', '+ Effect'), () => F.choose(t('dff.kit.effect', 'Effect'), effectList().map((y) => ({ name: y.name, pick: () => { x.fx.push({ t: y.t, s: y.s, lo: 5, hi: 15, up: 1, du: 10, ch: 100 }); again(); } })))) : ''],
    creatures: (x) => [F.row(t('dff.kit.from', 'Starts from'), F.pick(t('dff.kit.from', 'Starts from'), x.b, () => o.foes().map((/** @type {any} */ f) => ({ v: f.b, name: f.name })), (v) => { x.b = v; })), F.row(t('dff.kit.level', 'Level (0: as the player)'), F.num(x, 'lvl', 0, 60)), F.row(t('dff.kit.health', 'Health, times'), F.num(x, 'hp', 0.1, 20, 0.1)), F.row(t('dff.kit.hits', 'Damage, times'), F.num(x, 'dmg', 0.1, 10, 0.1)), F.row(t('dff.kit.size', 'Size, times'), F.num(x, 'size', 0.4, 4, 0.1)),
      F.row(t('dff.kit.colour', 'Colour'), el('div', { class: 'k-sw' }, TINTS.map((c) => el('button', { type: 'button', class: JSON.stringify(c) === JSON.stringify(x.tint) ? 'on' : '', style: `background:${c ? `rgb(${c.map((v) => Math.min(255, Math.round(v * 150))).join()})` : 'repeating-linear-gradient(45deg,#555 0 6px,#777 6px 12px)'}`, 'aria-label': c ? t('dff.kit.colour', 'Colour') : t('dff.kit.natural', 'Its own colour'), on: { click: () => { x.tint = c ? [...c] : null; again(); } } })))),
      F.row(t('dff.kit.manner', 'Manner'), F.pick(t('dff.kit.manner', 'Manner'), x.act, () => [{ v: 'hunt', name: t('dff.kit.hunt', 'Attacks the player') }, { v: 'calm', name: t('dff.kit.calmly', 'Leaves the player alone until struck') }], (v) => { x.act = v; })), F.row(t('dff.ai.courage', 'Courage'), F.pick(t('dff.ai.courage', 'Courage'), x.co, () => CONFIDENCE_WORD().map((name, v) => ({ v, name })), (v) => { x.co = v; })), F.row(t('dff.kit.purse', 'Gold when it dies'), F.num(x, 'gold', 0, 100000)), F.row(t('dff.kit.wild', 'Found in the wild, percent'), F.num(x, 'wild', 0, 100)), el('p', { textContent: t('dff.kit.wildHelp', 'How often an ordinary one of its kind is this one instead.') }),
      el('h4', { textContent: t('dff.kit.loot', 'Carries') }), ...x.loot.map((/** @type {any} */ l, /** @type {number} */ i) => el('div', { class: 'k-word' }, F.thing(l, 'item', 'items'), F.num(l, 'ch', 1, 100, 1, t('dff.kit.chance', 'Chance, percent')), btn('\u2715', () => { x.loot.splice(i, 1); again(); }, 'k-x bad', { 'aria-label': t('dff.make.remove', 'Remove') }))), x.loot.length < 6 ? btn(t('dff.kit.plusItem', '+ Item'), () => { x.loot.push({ item: mod.items[0]?.id ?? '', ch: 100 }); again(); }) : ''],
    builds: (x) => [el('p', { textContent: t('dff.kit.buildHas', '{n} pieces, at {where}.', { n: x.pieces.length, where: x.at.name || '?' }) }), el('p', { textContent: KIND_HELP.builds() })],
    events: (x) => [el('h4', { textContent: t('dff.kit.when', 'When') }), F.pick(t('dff.kit.when', 'When'), x.when.k, () => Object.keys(WHENS).map((v) => ({ v, name: WHEN_WORD[v]() })), (v) => { x.when = withFields(WHENS, v, x.when); }), ...Object.entries(/** @type {any} */ (WHENS)[x.when.k]).map(([f, kind]) => el('div', { style: 'margin-top:6px' }, F.part(x.when, f, /** @type {string} */ (kind)))),
      F.tick(x, 'once', t('dff.kit.once', 'Only the first time')), el('h4', { textContent: t('dff.kit.onlyIf', 'Only if') }), F.words(x.if, 'if'), el('h4', { textContent: t('dff.kit.doThis', 'Do this') }), F.words(x.do, 'do')],
  });
  /** A goal or a when of kind `k`, keeping what the old one shares with it. */
  const withFields = (/** @type {any} */ table, /** @type {string} */ k, /** @type {any} */ was) => { const out = /** @type {any} */ ({ k }); for (const [f, kind] of Object.entries(table[k])) out[f] = was[f] ?? (kind === 'place' ? cleanPlace(null) : kind === 'foe' ? cleanFoe({ b: 0 }) : kind === 'num' ? 1 : KINDS.includes(/** @type {any} */ (kind)) ? mod[/** @type {string} */ (kind)][0]?.id ?? '' : ''); return out; };
  function folkRow(/** @type {any} */ x) {
    const all = o.data()?.people() ?? [], at = all.findIndex((/** @type {any} */ p) => p.f[0] === x.f[0] && p.f[1] === x.f[1]), go = (/** @type {number} */ by) => { if (!all.length) return; x.f = [...all[(((at < 0 ? 0 : at) + by) % all.length + all.length) % all.length].f]; again(); };
    return F.row(t('dff.kit.face', 'Who'), btn('\u2190', () => go(-1), '', { 'aria-label': t('dff.kit.prev', 'Previous') }), F.pick(t('dff.kit.face', 'Who'), x.f.join('.'), () => all.map((/** @type {any} */ p) => ({ v: p.f.join('.'), name: p.name, note: p.f.join('.') })), (v) => { x.f = v.split('.').map(Number); }), btn('\u2192', () => go(1), '', { 'aria-label': t('dff.kit.next', 'Next') }));
  }
  const WALKERS = [381, 382, 383, 384, 387, 388, 389, 390, 385, 386, 391, 394, 395, 396, 397, 398, 392, 393, 451, 452, 453, 454, 455, 456];
  function walkRow(/** @type {any} */ x) { const at = WALKERS.indexOf(x.wa), go = (/** @type {number} */ by) => { x.wa = WALKERS[(at + by + WALKERS.length) % WALKERS.length]; again(); }; return F.row(t('dff.kit.face', 'Who'), btn('\u2190', () => go(-1), '', { 'aria-label': t('dff.kit.prev', 'Previous') }), el('span', { style: 'text-align:center', textContent: `${WALKERS.indexOf(x.wa) + 1} / ${WALKERS.length}` }), btn('\u2192', () => go(1), '', { 'aria-label': t('dff.kit.next', 'Next') })); }
  const slide = (/** @type {any} */ at, /** @type {string} */ k, /** @type {string} */ label, /** @type {number} */ lo, /** @type {number} */ hi, /** @type {(n: number) => string} */ word) => { const say = el('span', { class: 'k-say', textContent: word(at[k]) }); return F.row(label, el('input', { type: 'range', min: lo, max: hi, step: 1, value: String(at[k]), 'aria-label': label, on: { input: (/** @type {any} */ e) => { at[k] = Number(e.target.value); say.textContent = word(at[k]); changed(); } } }), say); };
  /** What one is like: the four traits, and how they take the player at first. */
  const mindForm = (/** @type {any} */ x) => [el('h4', { textContent: t('dff.ai.data', 'Character') }), slide(x.ai, 'ag', t('dff.ai.aggression', 'Aggression'), 0, 3, (n) => AGGRESSION_WORD()[n]), slide(x.ai, 'co', t('dff.ai.confidence', 'Confidence'), 0, 4, (n) => CONFIDENCE_WORD()[n]), slide(x.ai, 'mo', t('dff.ai.morality', 'Responsibility'), 0, 100, (n) => `${n}, ${moralWord(n)}`), slide(x.ai, 'en', t('dff.ai.energy', 'Energy'), 0, 100, (n) => `${n}, ${energyWord(n)}`), slide(x, 'like', t('dff.ai.likes', 'Likes the player'), -100, 100, (n) => String(n)),
    F.tick(x, 'fence', t('dff.ai.fenceTick', 'Buys stolen goods (only if Crooked or Lawless)'))];
  /** Their day: packages, tried from the top. */
  function dayForm(/** @type {any} */ x) {
    const hours = (/** @type {any} */ p, /** @type {number} */ i) => F.pick(i ? t('dff.ai.until', 'Until') : t('dff.ai.fromHour', 'From'), p.h[i], () => Array.from({ length: 24 }, (_, v) => ({ v, name: `${String(v).padStart(2, '0')}:00` })), (v) => { p.h[i] = v; });
    return [el('h4', { textContent: t('dff.ai.day', 'Their day') }), el('p', { textContent: t('dff.ai.dayHelp', 'Packages are tried from the top. They do the first whose hours and questions fit. The same hour twice means all day.') }),
      ...x.packs.map((/** @type {any} */ p, /** @type {number} */ i) => el('div', { class: 'k-card' }, el('header', {}, el('b', { textContent: `${i + 1}. ${PACKAGE_WORD[p.k]()}` }), i ? btn('\u2191', () => { x.packs.splice(i - 1, 0, ...x.packs.splice(i, 1)); again(); }, '', { 'aria-label': t('dff.kit.up', 'Move up') }) : null, btn('\u2715', () => { x.packs.splice(i, 1); again(); }, 'bad', { 'aria-label': t('dff.make.remove', 'Remove') })),
        F.row(t('dff.ai.hours', 'Hours'), hours(p, 0), hours(p, 1)), ...Object.entries(/** @type {any} */ (PACKAGES)[p.k]).map(([f, kind]) => F.row(f === 'n' ? t('dff.ai.within', 'Within, metres') : f === 'who' ? t('dff.kit.face', 'Who') : f === 'use' ? t('dff.ai.useWhat', 'What') : t('dff.kit.where', 'Where'), kind === 'use' ? F.pick(t('dff.ai.useWhat', 'What'), p.use, () => USES.map((v) => ({ v, name: USE_WORD[v]() })), (v) => { p.use = v; }) : kind === 'place' ? homePlace(p, f) : F.part(p, f, /** @type {string} */ (kind)))), F.words(p.if, 'if'))),
      x.packs.length < 10 ? btn(t('dff.ai.plusPack', '+ Package'), () => F.choose(t('dff.ai.plusPack', '+ Package'), Object.keys(PACKAGES).map((k) => ({ name: PACKAGE_WORD[k](), pick: () => { const def = /** @type {any} */ (PACKAGES)[k]; x.packs.push({ k, h: k === 'sleep' ? [22, 6] : k === 'eat' ? [12, 13] : k === 'work' ? [8, 12] : [0, 0], if: [], ...('at' in def ? { at: { k: 'any' } } : {}), ...('n' in def ? { n: 10 } : {}), ...('who' in def ? { who: mod.people.find((/** @type {any} */ q) => q !== x)?.id ?? '' } : {}), ...('use' in def ? { use: 'bow' } : {}) }); if (x.look === 'folk') x.look = 'walker'; again(); } }))), 'main') : '',
      x.packs.length ? '' : btn(t('dff.ai.plainDay', 'Give them an ordinary day'), () => { if (x.look === 'folk') x.look = 'walker'; x.packs = [['sleep', 22, 6], ['eat', 12, 13], ['use', 9, 11], ['sandbox', 0, 0]].map(([k, a, b]) => ({ k, h: [a, b], if: [], at: { k: 'any' }, ...(k === 'use' ? { use: 'bow' } : {}), ...(k === 'sandbox' ? { n: 12 } : {}) })); again(); })];
  }
  /** A package's place: "every town" is where the person stands. */
  const homePlace = (/** @type {any} */ p, /** @type {string} */ f) => { const b = F.place(p, f, false); if (p[f].k === 'any') b.textContent = t('dff.ai.byHome', 'Where they stand, or the nearest door'); return b; };
  function questForm(/** @type {any} */ x) {
    const bar = el('div', { class: 'k-two', style: 'margin-bottom:8px;' }, btn(graphMode ? 'Form View' : 'Graph View', () => { graphMode = !graphMode; draw(); }, graphMode ? 'on' : ''));
    if (graphMode) return [bar, createNodeGraph({ kind: 'quests', record: x })];
    return [bar, el('div', { class: 'k-f wide' }, el('label', { textContent: t('dff.kit.aboutQuest', 'What it is about') }), F.area(x, 'about', 400)), F.tick(x, 'auto', t('dff.kit.auto', 'Starts by itself')), F.tick(x, 'again', t('dff.kit.again', 'Can be done again')),
      el('h4', { textContent: t('dff.kit.steps', 'Steps') }),
      ...x.stages.map((/** @type {any} */ s, /** @type {number} */ i) => el('div', { class: 'k-card' }, el('header', {}, el('b', { textContent: `${i + 1}. ${GOAL_WORD[s.goal.k]()}` }), i ? btn('\u2191', () => { x.stages.splice(i - 1, 0, ...x.stages.splice(i, 1)); again(); }, '', { 'aria-label': t('dff.kit.up', 'Move up') }) : null, btn('\u2715', () => { x.stages.splice(i, 1); again(); }, 'bad', { 'aria-label': t('dff.make.remove', 'Remove') })),
        el('div', { class: 'k-f wide' }, el('label', { textContent: t('dff.kit.log', 'Journal line') }), F.area(s, 'log', 400)),
        F.row(t('dff.kit.goal', 'Goal'), F.pick(t('dff.kit.goal', 'Goal'), s.goal.k, () => Object.keys(GOALS).map((v) => ({ v, name: GOAL_WORD[v]() })), (v) => { s.goal = withFields(GOALS, v, s.goal); })), Object.keys(/** @type {any} */ (GOALS)[s.goal.k]).length ? el('div', { class: 'k-two' }, Object.entries(/** @type {any} */ (GOALS)[s.goal.k]).map(([f, kind]) => F.part(s.goal, f, /** @type {string} */ (kind)))) : null,
        el('h4', { textContent: t('dff.kit.onDone', 'When it is done') }), F.words(s.do, 'do'),
        F.row(t('dff.kit.nextStep', 'Then'), F.pick(t('dff.kit.nextStep', 'Then'), s.to, () => [{ v: '', name: i < x.stages.length - 1 ? t('dff.kit.goOn', 'The next step') : t('dff.kit.ends', 'The quest is complete') }, ...x.stages.filter((/** @type {any} */ y) => y !== s).map((/** @type {any} */ y) => ({ v: y.id, name: `${x.stages.indexOf(y) + 1}. ${y.log || GOAL_WORD[y.goal.k]()}` }))], (v) => { s.to = v; })))),
      x.stages.length < 30 ? btn(t('dff.kit.plusStep', '+ Step'), () => { x.stages.push({ id: newId(), log: '', goal: { k: 'own' }, do: [], to: '' }); again(); }, 'main') : '',
      el('h4', { textContent: t('dff.kit.reward', 'Reward') }), F.row(t('dff.kit.goldWord', 'Gold'), F.num(x, 'gold', 0, 1e6)), F.words(x.reward, 'do')];
  }
  function talkForm(/** @type {any} */ x) {
    const bar = el('div', { class: 'k-two', style: 'margin-bottom:8px;' },
      btn(graphMode ? 'Form View' : 'Graph View', () => { graphMode = !graphMode; draw(); }, graphMode ? 'on' : ''),
      btn('Preview Talk', () => openDialogueSimulator({ mod, talk: x, sheet: F.sheet, close: F.shut }), 'main'),
    );
    if (graphMode) return [bar, createNodeGraph({ kind: 'talks', record: x })];
    const drawn = new Set(), no = (/** @type {any} */ n) => x.nodes.indexOf(n) + 1;
    const line = (/** @type {any} */ n, root2 = false) => {
      if (drawn.has(n.id)) return el('p', { textContent: t('dff.kit.backTo', 'Goes to line {n}.', { n: no(n) }) });
      drawn.add(n.id);
      return el('div', { class: 'k-card' }, el('header', {}, el('b', { textContent: t('dff.kit.line', 'Line {n}', { n: no(n) }) }), x.nodes.length > 1 ? btn('\u2715', () => { x.nodes = x.nodes.filter((/** @type {any} */ y) => y !== n); for (const y of x.nodes) for (const a of y.opts) if (a.to === n.id) a.to = ''; again(); }, 'bad', { 'aria-label': t('dff.make.remove', 'Remove') }) : null),
        F.area(n, 'say', 800, t('dff.kit.theySay', 'What they say')), root2 ? el('div', {}, F.words(n.if, 'if')) : null, el('div', {}, F.words(n.do, 'do')),
        n.opts.map((/** @type {any} */ a, /** @type {number} */ i) => el('div', { class: 'k-tree' }, el('div', { class: 'k-two', style: 'margin-top:8px;flex-wrap:nowrap' }, F.text(a, 'say', 200, t('dff.kit.youSay', 'The player answers')), btn('\u2715', () => { n.opts.splice(i, 1); again(); }, 'bad', { 'aria-label': t('dff.make.remove', 'Remove') })), F.words(a.if, 'if'), F.words(a.do, 'do'),
          F.row(t('dff.kit.leadsTo', 'Leads to'), F.pick(t('dff.kit.leadsTo', 'Leads to'), a.to, () => [{ v: '', name: t('dff.kit.endTalk', 'The talk ends') }, { v: '+', name: t('dff.kit.newLine', 'A new line') }, ...x.nodes.map((/** @type {any} */ y) => ({ v: y.id, name: `${no(y)}. ${y.say || '...'}` }))], (v) => { if (v === '+') { const y = { id: newId(), say: '', if: [], do: [], x: 0, y: 0, opts: [] }; x.nodes.push(y); a.to = y.id; } else a.to = v; })),
          a.to && x.nodes.find((/** @type {any} */ y) => y.id === a.to) ? line(x.nodes.find((/** @type {any} */ y) => y.id === a.to)) : null)),
        n.opts.length < 8 ? btn(t('dff.kit.plusAnswer', '+ Answer'), () => { n.opts.push({ say: '', if: [], do: [], to: '' }); again(); }) : null);
    };
    const led = new Set(x.nodes.flatMap((/** @type {any} */ n) => n.opts.map((/** @type {any} */ a) => a.to))), roots = x.nodes.filter((/** @type {any} */ n, /** @type {number} */ i) => !i || !led.has(n.id));
    return [bar, el('p', { textContent: t('dff.kit.talkHelp', 'The talk opens with the first opening line whose questions are all true.') }), ...roots.map((/** @type {any} */ n) => line(n, true)), ...x.nodes.filter((/** @type {any} */ n) => !drawn.has(n.id)).map((/** @type {any} */ n) => line(n, true)), btn(t('dff.kit.plusOpening', '+ Another opening line'), () => { x.nodes.push({ id: newId(), say: '', if: [], do: [], x: 0, y: 0, opts: [] }); again(); })];
  }
  function aboutForm() {
    const wiz = (/** @type {'fetch'|'bounty'|'escort'|'delve'} */ k) => () => { const res = runQuestWizard(mod, k, { foes: o.foes, people: () => o.data()?.people() ?? [] }); settle(); open('quests', res.quest.id); tell(`Wizard created "${res.quest.name}".`); };
    return [el('h3', { textContent: t('dff.kit.about', 'About this mod') }), F.row(t('dff.make.name', 'Name'), F.text(mod, 'name')), F.row(t('dff.kit.author', 'Made by'), F.text(mod, 'by', 40)), F.row(t('dff.kit.version', 'Version'), F.num(mod, 'ver', 1, 9999)), el('div', { class: 'k-f wide' }, el('label', { textContent: t('dff.kit.describe', 'Description') }), F.area(mod, 'about', 600)),
      el('h4', { textContent: '1-Click Content Wizards' }),
      el('div', { class: 'k-two', style: 'margin:6px 0;' },
        btn('Fetch Quest', wiz('fetch'), 'main'), btn('Bounty Hunt', wiz('bounty'), 'main'), btn('Escort Quest', wiz('escort')), btn('Dungeon Delve', wiz('delve')),
        btn('3-5 Room Dungeon', () => { const dg = generateProceduralDungeon(`Crypt ${mod.dungeons.length + 1}`, 4, o.foes()[0]?.b ?? 0); mod.dungeons.push(dg); settle(); open('dungeons', dg.id); tell(`Generated "${dg.name}".`); }),
      ),
      el('h4', { textContent: t('dff.kit.addSome', 'Add something') }), ...KINDS.filter((k) => k !== 'builds').map((k) => el('div', { class: 'k-two', style: 'margin:6px 0;flex-wrap:nowrap' }, btn(t('dff.kit.plusNew', '+ New {what}', { what: ONE_WORD[k]() }), () => add(k), '', { style: 'flex:0 0 150px;text-align:left' }), el('span', { style: 'opacity:.75;font-size:13px', textContent: KIND_HELP[k]() })))];
  }
  /** What stands in the preview beside a form. */
  function soloOf() {
    const x = now(); if (!x) return null;
    if (sel.kind === 'people') return { f: o.faceOf(x) };
    if (sel.kind === 'creatures') { const f = o.faceOf({ look: 'class', c: x.b, g: x.g }); return { f, tint: x.tint }; }
    if (sel.kind === 'items') { const tpl = /** @type {any} */ (templateByIndex(x.t)); return tpl?.playerTextureArchive > 0 ? { f: [tpl.playerTextureArchive, tpl.playerTextureRecord] } : null; }
    return null;
  }
  let soloKey = '';
  function drawStage() {
    const d = dungeon(), v = view(), lone = mod && !d ? soloOf() : null, w = root.clientWidth || 891;
    const lw = mod && leftOn ? Math.min(260, Math.max(180, w * 0.23)) : 0, rw = d && rightOn ? Math.min(300, Math.max(200, w * 0.26)) : 0, mr = lone && v ? Math.min(360, w * 0.27) : 0;
    root.style.setProperty('--lw', `${lw}px`); root.style.setProperty('--rw', `${rw}px`); root.style.setProperty('--mr', `${mr}px`);
    left.style.display = lw ? '' : 'none'; right.style.display = rw ? '' : 'none'; main.style.display = d ? 'none' : '';
    if (v) {
      v.pause(!d && !lone);
      if (d) { v.dungeon(d); v.choose(chosen); soloKey = ''; } else { const k = JSON.stringify(lone); if (k !== soloKey) { soloKey = k; v.solo(lone); } }
    }
    drawTools(); stageHint();
  }
  const room = () => { const w = root.clientWidth, h = root.clientHeight, px = (/** @type {string} */ k) => parseFloat(root.style.getPropertyValue(k)) || 0, l = px('--lw'); return dungeon() ? { x: l, y: 42, w: w - l - px('--rw'), h: h - 72 } : { x: w - px('--mr'), y: 42, w: px('--mr'), h: h - 72 }; };
  function draw() {
    const keep = main.scrollTop;
    drawTop(); drawFoot(); drawStage();
    if (!mod) { drawShelf(); return; }
    drawLeft(); drawRight();
    const x = now();
    if (!x) { fill(main, aboutForm()); } else if (sel.kind !== 'dungeons') { fill(main, el('h3', { textContent: `${KIND_WORD[sel.kind]()}` }), el('p', { textContent: KIND_HELP[sel.kind]() }), F.row(t('dff.make.name', 'Name'), F.text(x, 'name')), ...FORM[sel.kind](x), removeBtn(sel.kind, x)); }
    main.scrollTop = keep;
  }
  const keys = (/** @type {KeyboardEvent} */ e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(/** @type {any} */ (e.target)?.tagName ?? '');
    if (e.key === 'Escape') { if (F.isUp()) F.shut(); else if (wiring) { wiring = 0; stageHint(); } else if (chosen.size) hooks.pick(0, false); e.preventDefault(); return; }
    if (!mod || F.isUp()) return;
    if ((e.ctrlKey || e.metaKey) && !typing) { const k = e.key.toLowerCase(); if (k === 'z') step2(e.shiftKey ? ahead : past, e.shiftKey ? past : ahead); else if (k === 'y') step2(ahead, past); else if (k === 'c') clip = structuredClone(picked()); else if (k === 'v') paste(true); else if (k === 'd') copy(); else if (k === 's') settle(); else return; e.preventDefault(); return; }
    if (typing || !dungeon() || !view()) return;
    const v = view(), act = /** @type {any} */ ({ Delete: remove, Backspace: remove, KeyQ: () => { v.tool = 'look'; drawTools(); }, KeyW: () => { v.tool = 'move'; drawTools(); }, KeyE: () => { v.tool = 'turn'; drawTools(); }, KeyF: () => v.focus(), Home: () => v.home(), PageUp: () => nudge(1, 1), PageDown: () => nudge(1, -1), ArrowLeft: () => nudge(0, -1), ArrowRight: () => nudge(0, 1), ArrowUp: () => nudge(2, 1), ArrowDown: () => nudge(2, -1), BracketLeft: () => spin(-90), BracketRight: () => spin(90) })[e.code];
    if (act) { act(); e.preventDefault(); }
  };
  addEventListener('keydown', keys); addEventListener('resize', drawStage);
  const away = () => { if (mod && !kept) settle(); };
  document.addEventListener('visibilitychange', away);

  const was = lastOpen(); { const m = was ? loadMod(was) : null; if (m) { mod = m; last = JSON.stringify(m); faults = checkMod(m); } }
  draw();
  return { hooks, room, draw, drawFoot, parts: () => { names = new Map(); drawFoot(); drawLeft(); stageHint(); }, open, get mod() { return mod; }, get sel() { return sel; }, get chosen() { return chosen; }, settle, end() { away(); removeEventListener('keydown', keys); removeEventListener('resize', drawStage); document.removeEventListener('visibilitychange', away); root.remove(); } };
}

/** A small finished mod to learn from: a person, a talk, a quest with a choice, an item, a creature and an event. */
export function sampleMod(/** @type {any} */ o) {
  const m = emptyMod(t('dff.kit.exName', 'The Lost Ring')), wolf = o.foes().find((/** @type {any} */ f) => /wolf|bear|rat/i.test(f.name))?.b ?? 0, ring = itemBases('thing').find((b) => /ring/i.test(b.name)) ?? itemBases('thing')[0];
  const item = newThing('items', t('dff.kit.exRing', 'Old Silver Ring'), { sort: 'thing', t: ring.t, g: ring.g, value: 40, kg: 0.1 }), sword = newThing('items', t('dff.kit.exSword', 'Merek\u2019s Thanks'), { sort: 'weapon', t: itemBases('weapon')[3].t, mat: 2, value: 600, kg: 3, pow: [[6, 1]] });
  const beast = newThing('creatures', t('dff.kit.exBeast', 'Ring Thief'), { b: wolf, hp: 1.5, size: 1.2, tint: [1.4, 1.15, 0.5], loot: [{ item: item.id, ch: 100 }] });
  const quest = newThing('quests', m.name), s1 = newId(), s2 = newId(), n1 = newId(), n2 = newId(), n3 = newId(), who = newThing('people', 'Merek', { f: o.data()?.people()[0]?.f ?? [182, 0] });
  Object.assign(quest, newThing('quests', quest.name, { about: t('dff.kit.exAbout', 'A beast took a ring that Merek holds dear.'), gold: 150, stages: [{ id: s1, log: t('dff.kit.exLog1', 'Find the beast that took the ring. It is close by.'), goal: { k: 'fetch', item: item.id, n: 1 } }, { id: s2, log: t('dff.kit.exLog2', 'Bring the ring back to Merek.'), goal: { k: 'bring', item: item.id, n: 1, who: who.id } }], reward: [{ k: 'give', item: sword.id, n: 1 }, { k: 'rep', n: 3 }] }), { id: quest.id });
  const talk = newThing('talks', 'Merek', { nodes: [{ id: n3, say: t('dff.kit.exT3', 'The ring is home again. Thank you, friend.'), if: [{ k: 'done', quest: quest.id }], opts: [] }, { id: n2, say: t('dff.kit.exT2', 'Have you found it? The beast cannot be far.'), if: [{ k: 'on', quest: quest.id }], opts: [] },
    { id: n1, say: t('dff.kit.exT1', 'A beast ran off with my ring! Will you help me?'), opts: [{ say: t('dff.kit.exA1', 'I will find it.'), do: [{ k: 'start', quest: quest.id }, { k: 'spawn', foe: { c: beast.id }, n: 1 }] }, { say: t('dff.kit.exA2', 'Not today.'), do: [{ k: 'rep', n: -1 }] }] }] });
  who.talk = talk.id;
  const hello = newThing('events', t('dff.kit.exHello', 'Hint at the start'), { when: { k: 'begin' }, do: [{ k: 'say', text: t('dff.kit.exHint', 'A worried man named Merek stands just inside town.') }] });
  m.items.push(item, sword); m.creatures.push(beast); m.people.push(who); m.talks.push(talk); m.quests.push(quest); m.events.push(hello);
  return cleanMod(m);
}
