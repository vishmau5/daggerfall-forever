// @ts-check
// CK3-STYLE NEW GAME SCENARIO & FACTION SELECTOR + MODS & RULES DRAWER (Daggerfall Ultimate):
// Displays 2 Starting Bookmarks (3E 405 & 3E 417), 5 Playable Starts with heraldry, Iliac Bay
// map highlight, difficulty rating, and asymmetric modifiers, plus an inline 'Mods & Rules'
// drawer (mod toggles, JSON file/paste import with schema error reporting, export, and Game Rules).
// Polished for 360x800 portrait, landscape mobile, and desktop with strict touch isolation.
import {
  getGameRules,
  getGrandStrategyData,
  getRegisteredMods,
  registerGrandStrategyMod,
  setGameRules,
  setModEnabled,
} from '../systems/politics/grandStrategyData.js';
import { armFirstTapAudioUnlock, getAudioHapticsConfig, playGrandStrategyCue, setAudioHapticsConfig } from '../audio/grandStrategyAudio.js';
import { lockLandscape, toggleFullscreen } from './pwaFullscreen.js';
import { isolateModalInput } from './chronicleEpilogueModal.js';

const STYLE_ID = 'dff-scenario-selector-style';

const BAY_NODES = Object.freeze([
  { region: 17, label: 'Daggerfall', x: 34, y: 52 },
  { region: 19, label: 'Betony', x: 56, y: 74 },
  { region: 20, label: 'Sentinel', x: 112, y: 118 },
  { region: 23, label: 'Wayrest', x: 148, y: 66 },
  { region: 26, label: 'Orsinium', x: 184, y: 38 },
]);

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .dff-scen-backdrop {
      position: fixed; inset: 0; z-index: 9500;
      display: flex; align-items: center; justify-content: center;
      padding: max(8px, env(safe-area-inset-top)) max(8px, env(safe-area-inset-right)) max(8px, env(safe-area-inset-bottom)) max(8px, env(safe-area-inset-left));
      background: rgba(7, 8, 12, 0.88); backdrop-filter: blur(5px);
      touch-action: manipulation; box-sizing: border-box;
    }
    .dff-scen-shell {
      width: min(920px, 100%); max-height: min(92dvh, 780px);
      display: flex; flex-direction: column; overflow: hidden;
      background: #161310; border: 2px solid #a88644; border-radius: 10px;
      color: #f0e4cd; font-family: Georgia, 'Times New Roman', serif;
      box-shadow: 0 20px 56px rgba(0, 0, 0, 0.82);
    }
    .dff-scen-head {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 8px; padding: 12px 16px; border-bottom: 1px solid rgba(184, 147, 75, 0.35);
      background: #1f1a14;
    }
    .dff-scen-head h2 { margin: 0; font-size: clamp(17px, 4vw, 22px); color: #fff4db; }
    .dff-scen-bookmarks { display: flex; flex-wrap: wrap; gap: 8px; padding: 10px 16px; background: #1a1612; border-bottom: 1px solid rgba(184, 147, 75, 0.25); }
    .dff-scen-tab {
      min-height: 48px; min-width: 48px; padding: 8px 14px; border-radius: 6px; cursor: pointer;
      border: 1px solid #6b5630; background: #262019; color: #e2d3b5; font: 600 clamp(12.5px, 3.2vw, 14px)/1.2 Georgia, serif;
      touch-action: manipulation;
    }
    .dff-scen-tab.active { background: #745520; border-color: #d6b164; color: #fff; }
    .dff-scen-body {
      flex: 1 1 auto; overflow-y: auto; -webkit-overflow-scrolling: touch;
      display: grid; grid-template-columns: minmax(220px, 280px) 1fr; gap: 14px; padding: 14px 16px;
    }
    .dff-scen-list { display: flex; flex-direction: column; gap: 8px; }
    .dff-scen-card {
      min-height: 48px; padding: 10px 12px; border-radius: 7px; cursor: pointer; text-align: left;
      border: 1px solid rgba(184, 147, 75, 0.35); background: #211c16; color: #f0e4cd;
      display: flex; align-items: center; gap: 10px; touch-action: manipulation;
    }
    .dff-scen-card.active { border-color: #e6c273; background: #30261a; box-shadow: inset 0 0 0 1px #e6c273; }
    .dff-scen-crest {
      width: 34px; height: 34px; border-radius: 50%; flex: 0 0 auto;
      display: flex; align-items: center; justify-content: center;
      font-weight: 700; font-size: 14px; color: #fff; border: 2px solid rgba(255, 255, 255, 0.45);
    }
    .dff-scen-preview {
      background: #1d1813; border: 1px solid rgba(184, 147, 75, 0.3); border-radius: 8px;
      padding: 14px; display: flex; flex-direction: column; gap: 10px;
    }
    .dff-scen-map {
      width: 100%; height: 148px; background: #12171e; border: 1px solid rgba(184, 147, 75, 0.35);
      border-radius: 6px;
    }
    .dff-scen-pill {
      display: inline-block; padding: 3px 9px; border-radius: 99px; font-size: 12px;
      background: rgba(184, 147, 75, 0.22); border: 1px solid #b8934b; color: #f4dfae;
    }
    .dff-scen-mods { margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.5; color: #e2d5bc; }
    .dff-scen-foot {
      display: flex; flex-wrap: wrap; gap: 8px; justify-content: space-between; align-items: center;
      padding: 10px 16px; border-top: 1px solid rgba(184, 147, 75, 0.35); background: #1f1a14;
    }
    .dff-scen-btn {
      min-height: 48px; min-width: 110px; padding: 10px 15px; border-radius: 6px; cursor: pointer;
      border: 1px solid #b8934b; background: #2c241a; color: #f6ead2; font: 600 clamp(12.5px, 3.2vw, 14px)/1.2 Georgia, serif;
      touch-action: manipulation;
    }
    .dff-scen-btn.primary { background: #7e5c21; color: #fff; }
    .dff-rules-drawer {
      margin-top: 10px; padding: 12px; border-radius: 8px;
      background: #14110e; border: 1px solid #967538; display: flex; flex-direction: column; gap: 10px;
    }
    .dff-rules-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; }
    .dff-rules-field { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: #d9c8a5; }
    .dff-rules-field select, .dff-rules-field input, .dff-rules-textarea {
      min-height: 40px; padding: 6px 8px; border-radius: 5px;
      border: 1px solid #6b5630; background: #221d17; color: #f5e8ce; font-size: 13px;
    }
    .dff-rules-textarea { min-height: 76px; font-family: monospace; resize: vertical; }
    .dff-rules-msg { font-size: 12px; color: #e2c27f; }
    .dff-rules-msg.err { color: #f08a7e; }
    @media (max-width: 680px) {
      .dff-scen-body { grid-template-columns: 1fr; padding: 10px 12px; }
      .dff-scen-foot { flex-direction: column; align-items: stretch; }
      .dff-scen-btn { width: 100%; }
    }
    @media (max-height: 460px) and (orientation: landscape) {
      .dff-scen-shell { max-height: 96dvh; }
      .dff-scen-map { height: 96px; }
    }
  `;
  document.head.appendChild(style);
}

function buildMiniBaySvg(/** @type {number} */ activeRegion, /** @type {string} */ color) {
  const lines = [
    [34, 52, 56, 74], [56, 74, 112, 118], [34, 52, 148, 66], [148, 66, 112, 118], [148, 66, 184, 38],
  ].map(([x1, y1, x2, y2]) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="rgba(214,177,100,0.32)" stroke-width="1.5" stroke-dasharray="3 3"/>`).join('');
  const nodes = BAY_NODES.map((n) => {
    const active = n.region === activeRegion;
    return `<g>
      ${active ? `<circle cx="${n.x}" cy="${n.y}" r="14" fill="${color}" opacity="0.35"/>` : ''}
      <circle cx="${n.x}" cy="${n.y}" r="${active ? 7 : 4.5}" fill="${active ? color : '#7a6f5d'}" stroke="#f5e6c8" stroke-width="${active ? 2 : 1}"/>
      <text x="${n.x}" y="${n.y - 10}" text-anchor="middle" font-size="9" fill="${active ? '#fff4db' : '#b7aa92'}">${n.label}</text>
    </g>`;
  }).join('');
  return `<svg class="dff-scen-map" viewBox="0 0 220 140" aria-label="Iliac Bay Realm Map">${lines}${nodes}</svg>`;
}

/**
 * Opens the CK3-style New Game Scenario & Faction Selector modal with integrated Mods & Rules drawer.
 * Returns `{ close, getSelection, element }`.
 */
export function openScenarioSelector({ onStart = null, onCancel = null } = {}) {
  if (typeof document === 'undefined') return { close: () => {}, getSelection: () => getGameRules() };
  ensureStyles();

  let rules = getGameRules();
  let selectedBookmark = rules.bookmark || '3E405';
  let selectedFaction = rules.startFaction || 'daggerfall';
  let showRulesDrawer = false;

  const backdrop = document.createElement('div');
  backdrop.className = 'dff-scen-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  isolateModalInput(backdrop);

  const shell = document.createElement('div');
  shell.className = 'dff-scen-shell';
  backdrop.appendChild(shell);

  const close = () => { backdrop.remove(); };

  function render() {
    const data = getGrandStrategyData();
    const bm = data.bookmarks.find((b) => b.id === selectedBookmark) ?? data.bookmarks[0];
    const fac = data.factions.find((f) => f.id === selectedFaction) ?? data.factions[0];
    selectedBookmark = bm.id;
    selectedFaction = fac.id;

    shell.innerHTML = '';

    // Header
    const head = document.createElement('div');
    head.className = 'dff-scen-head';
    const h2 = document.createElement('h2');
    h2.textContent = 'Select Scenario & Realm — Iliac Bay';
    const headBtns = document.createElement('div');
    headBtns.style.display = 'flex';
    headBtns.style.gap = '6px';
    const btnFull = document.createElement('button');
    btnFull.className = 'dff-scen-btn';
    btnFull.textContent = 'Fullscreen';
    btnFull.addEventListener('click', async () => { playGrandStrategyCue('waxSeal'); const on = await toggleFullscreen(); if (on) await lockLandscape(); });
    const btnRules = document.createElement('button');
    btnRules.className = 'dff-scen-btn';
    btnRules.textContent = showRulesDrawer ? 'Hide Mods & Rules' : 'Mods & Rules';
    btnRules.addEventListener('click', () => { playGrandStrategyCue('waxSeal'); showRulesDrawer = !showRulesDrawer; render(); });
    headBtns.append(btnFull, btnRules);
    head.append(h2, headBtns);

    // Bookmarks bar
    const bmBar = document.createElement('div');
    bmBar.className = 'dff-scen-bookmarks';
    for (const b of data.bookmarks) {
      const tab = document.createElement('button');
      tab.className = `dff-scen-tab${b.id === bm.id ? ' active' : ''}`;
      tab.textContent = b.name;
      tab.addEventListener('click', () => {
        selectedBookmark = b.id;
        rules = setGameRules({ bookmark: /** @type {'3E405'|'3E417'} */ (b.id), crisisSpeed: b.crisisSpeed ?? 1, aiAggression: b.aiAggression ?? 1 });
        armFirstTapAudioUnlock();
  render();
      });
      bmBar.appendChild(tab);
    }

    // Body: Faction List + Preview
    const body = document.createElement('div');
    body.className = 'dff-scen-body';

    const list = document.createElement('div');
    list.className = 'dff-scen-list';
    for (const f of data.factions) {
      const card = document.createElement('button');
      card.className = `dff-scen-card${f.id === fac.id ? ' active' : ''}`;
      const crest = document.createElement('span');
      crest.className = 'dff-scen-crest';
      crest.style.background = f.heraldryColor || '#555';
      crest.textContent = (f.name || '?')[0].toUpperCase();
      const info = document.createElement('div');
      info.innerHTML = `<div style="font-weight:700;font-size:14px">${f.name}</div><div style="font-size:12px;color:#cbb997">${f.rulerName} • ${f.difficulty}</div>`;
      card.append(crest, info);
      card.addEventListener('click', () => {
        selectedFaction = f.id;
        rules = setGameRules({ startFaction: f.id });
        armFirstTapAudioUnlock();
  render();
      });
      list.appendChild(card);
    }

    const preview = document.createElement('div');
    preview.className = 'dff-scen-preview';
    preview.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px">
        <div>
          <div style="font-size:18px;font-weight:700;color:#fff4db">${fac.name}</div>
          <div style="font-size:13px;color:#d6b164">${fac.houseName} — ${fac.rulerName} (${fac.crest})</div>
        </div>
        <span class="dff-scen-pill">Difficulty: ${fac.difficulty}</span>
      </div>
      ${buildMiniBaySvg(fac.region, fac.heraldryColor || '#2d5f9a')}
      <div style="font-size:13px;color:#cbb997"><strong>${bm.name}:</strong> ${bm.description}</div>
      <div style="font-size:13px;line-height:1.45">${fac.summary}</div>
      <ul class="dff-scen-mods">${(fac.highlights ?? []).map((h) => `<li>${h}</li>`).join('')}</ul>
    `;

    if (showRulesDrawer) {
      const drawer = document.createElement('div');
      drawer.className = 'dff-rules-drawer';

      const rGrid = document.createElement('div');
      rGrid.className = 'dff-rules-grid';
      const mkSelect = (label, key, opts) => {
        const wrap = document.createElement('label');
        wrap.className = 'dff-rules-field';
        wrap.textContent = label;
        const sel = document.createElement('select');
        for (const [val, txt] of opts) {
          const opt = document.createElement('option');
          opt.value = String(val);
          opt.textContent = txt;
          if (Number(rules[key]) === Number(val)) opt.selected = true;
          sel.appendChild(opt);
        }
        sel.addEventListener('change', () => { rules = setGameRules({ [key]: Number(sel.value) }); });
        wrap.appendChild(sel);
        return wrap;
      };
      rGrid.append(
        mkSelect('AI Aggression', 'aiAggression', [[0.5, 'Low (0.5x)'], [1.0, 'Normal (1.0x)'], [1.5, 'High (1.5x)']]),
        mkSelect('Crisis Speed', 'crisisSpeed', [[0.5, 'Slow (0.5x)'], [1.0, 'Normal (1.0x)'], [2.0, 'Fast (2.0x)']]),
        mkSelect('Mortality Rate', 'mortalityRate', [[0.5, 'Low (0.5x)'], [1.0, 'Normal (1.0x)'], [1.5, 'Harsh (1.5x)']]),
      );

      const ironWrap = document.createElement('label');
      ironWrap.className = 'dff-rules-field';
      ironWrap.style.flexDirection = 'row';
      ironWrap.style.alignItems = 'center';
      ironWrap.style.gap = '8px';
      const ironChk = document.createElement('input');
      ironChk.type = 'checkbox';
      ironChk.checked = !!rules.ironman;
      ironChk.style.minHeight = '22px';
      ironChk.addEventListener('change', () => { rules = setGameRules({ ironman: ironChk.checked }); });
      ironWrap.append(ironChk, document.createTextNode('Ironman Mode (Single auto-save slot)'));
      rGrid.appendChild(ironWrap);

      const ahCfg = getAudioHapticsConfig();
      const mkToggle = (label, checked, onChange) => {
        const w = document.createElement('label');
        w.className = 'dff-rules-field';
        w.style.flexDirection = 'row';
        w.style.alignItems = 'center';
        w.style.gap = '8px';
        const c = document.createElement('input');
        c.type = 'checkbox';
        c.checked = checked;
        c.style.minHeight = '22px';
        c.addEventListener('change', () => onChange(c.checked));
        w.append(c, document.createTextNode(label));
        return w;
      };
      rGrid.append(
        mkToggle('Mute Strategy Audio', ahCfg.muted, (v) => setAudioHapticsConfig({ muted: v })),
        mkToggle('Android Haptics', ahCfg.haptics, (v) => setAudioHapticsConfig({ haptics: v })),
      );

      // Registered Mods Toggle List
      const modsBox = document.createElement('div');
      const mods = getRegisteredMods();
      modsBox.innerHTML = `<div style="font-size:12px;font-weight:700;color:#e2c27f;margin-bottom:4px">Loaded Mod Packs (${mods.length})</div>`;
      for (const m of mods) {
        const row = document.createElement('label');
        row.style.display = 'flex';
        row.style.alignItems = 'center';
        row.style.gap = '8px';
        row.style.minHeight = '36px';
        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.checked = m.enabled;
        chk.addEventListener('change', () => { setModEnabled(m.id, chk.checked); render(); });
        row.append(chk, document.createTextNode(m.name));
        modsBox.appendChild(row);
      }

      // Paste / Import JSON override + Export config
      const area = document.createElement('textarea');
      area.className = 'dff-rules-textarea';
      area.placeholder = 'Paste custom Grand Strategy JSON override (e.g. {"factions":[{"id":"daggerfall","startingGold":1500}]})';
      const msg = document.createElement('div');
      msg.className = 'dff-rules-msg';

      const modBtns = document.createElement('div');
      modBtns.style.display = 'flex';
      modBtns.style.flexWrap = 'wrap';
      modBtns.style.gap = '8px';

      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = '.json,application/json';
      fileInput.style.display = 'none';
      fileInput.addEventListener('change', async () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        const text = await file.text();
        area.value = text;
        const res = registerGrandStrategyMod({ id: file.name.replace(/\.json$/i, ''), name: file.name, enabled: true, data: text });
        if (!res.ok) {
          msg.className = 'dff-rules-msg err';
          msg.textContent = res.errors.map((e) => `${e.path} (line ${e.line ?? '?'}): ${e.message}`).join(' | ');
        } else {
          msg.className = 'dff-rules-msg';
          msg.textContent = `Imported "${file.name}" cleanly!`;
          armFirstTapAudioUnlock();
  render();
        }
      });

      const btnFile = document.createElement('button');
      btnFile.className = 'dff-scen-btn';
      btnFile.textContent = 'Import JSON File';
      btnFile.addEventListener('click', () => fileInput.click());

      const btnImport = document.createElement('button');
      btnImport.className = 'dff-scen-btn';
      btnImport.textContent = 'Apply Pasted JSON';
      btnImport.addEventListener('click', () => {
        const res = registerGrandStrategyMod({ id: `custom-${Date.now()}`, name: 'Custom Override', enabled: true, data: area.value });
        if (!res.ok) {
          msg.className = 'dff-rules-msg err';
          msg.textContent = res.errors.map((e) => `${e.path} (line ${e.line ?? '?'}): ${e.message}`).join(' | ');
        } else {
          msg.className = 'dff-rules-msg';
          msg.textContent = 'Override merged cleanly!';
          armFirstTapAudioUnlock();
  render();
        }
      });

      const btnExport = document.createElement('button');
      btnExport.className = 'dff-scen-btn';
      btnExport.textContent = 'Export Config JSON';
      btnExport.addEventListener('click', () => {
        area.value = JSON.stringify({ rules: getGameRules(), mods: getRegisteredMods() }, null, 2);
        msg.className = 'dff-rules-msg';
        msg.textContent = 'Exported current rules & mods JSON into the box above.';
      });

      modBtns.append(fileInput, btnFile, btnImport, btnExport);
      drawer.append(rGrid, modsBox, area, modBtns, msg);
      preview.appendChild(drawer);
    }

    body.append(list, preview);

    // Footer
    const foot = document.createElement('div');
    foot.className = 'dff-scen-foot';
    const btnCancel = document.createElement('button');
    btnCancel.className = 'dff-scen-btn';
    btnCancel.textContent = 'Cancel';
    btnCancel.addEventListener('click', () => { close(); onCancel?.(); });

    const btnStart = document.createElement('button');
    btnStart.className = 'dff-scen-btn primary';
    btnStart.textContent = `Begin as ${fac.name}`;
    btnStart.addEventListener('click', () => {
      const finalRules = setGameRules({ bookmark: /** @type {'3E405'|'3E417'} */ (bm.id), startFaction: fac.id });
      close();
      onStart?.({ factionId: fac.id, bookmarkId: bm.id, rules: finalRules });
    });

    foot.append(btnCancel, btnStart);
    shell.append(head, bmBar, body, foot);
  }

  armFirstTapAudioUnlock();
  render();
  document.body.appendChild(backdrop);
  return {
    close,
    element: backdrop,
    getSelection: () => ({ factionId: selectedFaction, bookmarkId: selectedBookmark, rules: getGameRules() }),
  };
}
