// @ts-check
// GRAND STRATEGY TOWN COMMAND DECK (Daggerfall Ultimate):
// Polished parchment-and-brass command hub embedded directly inside the Pause/System -> Town tab.
// Displays live regional political telemetry (Control, Shop Price, War/Embargoes, cause-and-effect
// pills), 6 rich action cards, and 1-tap Quality / Audio / Haptics / Fullscreen controls.
import { getAudioHapticsConfig, playGrandStrategyCue, setAudioHapticsConfig } from '../audio/grandStrategyAudio.js';
import { getTargetFpsCap, setTargetFpsCap } from '../systems/framePacer.js';
import { getCurrentGrandStrategyMods } from '../systems/politics/grandStrategyBridge.js';
import { getGraphicsQualityPreset, GRAPHICS_QUALITY_PRESETS, setGraphicsQualityPreset } from '../systems/renderScale.js';
import { t } from '../systems/textManager.js';
import { lockLandscape, toggleFullscreen } from './pwaFullscreen.js';

const STYLE_ID = 'dff-gs-town-deck-style';

function ensureDeckStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .dff-gs-deck {
      margin: 0 0 14px; padding: 12px 14px; border-radius: 9px;
      background: linear-gradient(180deg, rgba(35, 28, 21, 0.96) 0%, rgba(20, 16, 12, 0.98) 100%);
      border: 1px solid rgba(206, 166, 86, 0.55);
      box-shadow: inset 0 1px 0 rgba(255, 232, 178, 0.12), 0 8px 22px rgba(0, 0, 0, 0.45);
      color: #f0e4cd; font-family: Georgia, 'Times New Roman', serif;
      display: flex; flex-direction: column; gap: 10px;
    }
    .dff-gs-deck-head {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
      padding-bottom: 8px; border-bottom: 1px solid rgba(206, 166, 86, 0.28);
    }
    .dff-gs-deck-title { font-size: clamp(14px, 3.6vw, 17px); font-weight: 700; color: #fff1cf; letter-spacing: 0.03em; }
    .dff-gs-deck-sub { font-size: clamp(11px, 2.8vw, 12.5px); color: #c7b590; }
    .dff-gs-stats {
      display: flex; flex-wrap: wrap; gap: 6px; align-items: center;
    }
    .dff-gs-chip {
      padding: 3px 8px; border-radius: 99px; font: 600 11px/1.2 sans-serif;
      background: rgba(206, 166, 86, 0.15); border: 1px solid rgba(206, 166, 86, 0.4); color: #f3dfad;
    }
    .dff-gs-chip.warn { background: rgba(196, 68, 52, 0.22); border-color: rgba(224, 96, 78, 0.55); color: #ffd4ce; }
    .dff-gs-explain {
      display: flex; flex-wrap: wrap; gap: 6px; font-size: 11.5px; color: #d9c7a3;
    }
    .dff-gs-explain span {
      padding: 3px 8px; border-radius: 5px; background: rgba(255, 240, 200, 0.05);
      border-left: 2px solid #c9a14e;
    }
    .dff-gs-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 8px;
    }
    .dff-gs-tile {
      min-height: 54px; padding: 9px 11px; border-radius: 7px; cursor: pointer; text-align: left;
      background: linear-gradient(180deg, #2b231a 0%, #1e1812 100%);
      border: 1px solid rgba(194, 154, 78, 0.42); color: #f4e6ca;
      display: flex; align-items: center; gap: 10px; touch-action: manipulation;
      transition: border-color 120ms ease, background 120ms ease, transform 80ms ease;
    }
    .dff-gs-tile:hover { border-color: #e6c273; background: linear-gradient(180deg, #382c1f 0%, #261e16 100%); }
    .dff-gs-tile:active { transform: translateY(1px); }
    .dff-gs-ico {
      width: 32px; height: 32px; border-radius: 6px; flex: 0 0 auto;
      display: flex; align-items: center; justify-content: center; font-size: 15px;
      background: rgba(206, 166, 86, 0.16); border: 1px solid rgba(206, 166, 86, 0.4); color: #f1d38e;
    }
    .dff-gs-tile-name { font-size: 13px; font-weight: 700; color: #fff4db; line-height: 1.2; }
    .dff-gs-tile-desc { font-size: 11px; color: #bfa982; line-height: 1.25; margin-top: 2px; }
    .dff-gs-quick {
      display: flex; flex-wrap: wrap; align-items: center; gap: 6px;
      padding-top: 8px; border-top: 1px solid rgba(206, 166, 86, 0.22);
    }
    .dff-gs-pill {
      min-height: 48px; min-width: 48px; padding: 6px 12px; border-radius: 6px; cursor: pointer;
      border: 1px solid rgba(184, 147, 75, 0.45); background: #221c15; color: #e2d1b1;
      font: 600 clamp(11.5px, 3vw, 13px)/1.1 sans-serif; touch-action: manipulation;
    }
    .dff-gs-pill.active { background: #77561e; border-color: #e6c273; color: #fff; }
    @media (max-width: 520px) {
      .dff-gs-deck { padding: 10px; }
      .dff-gs-grid { grid-template-columns: 1fr; }
    }
  `;
  document.head.appendChild(style);
}

const DECK_TILES = Object.freeze([
  { act: 'gs:ck3', icon: '♛', name: 'CK3 Realm', desc: 'Lifestyles, Contracts, MaA, Activities, Dungeon & Legacies' },
  { act: 'gs:colony', icon: '⚒', name: 'Colony Mode', desc: 'RimWorld/DF settlement & NPC manager' },
  { act: 'gs:domain', icon: '♜', name: 'Domain & Tech', desc: 'Holdings, Innovations & Relics' },
  { act: 'gs:replay', icon: '◷', name: 'Chronicle Replay', desc: 'Tamriel yearly map timelapse' },
  { act: 'gs:epilogue', icon: '✦', name: 'Campaign Epilogue', desc: 'Victory & Warp in the West' },
  { act: 'gs:dilemma', icon: '⚖', name: 'Council Dilemma', desc: 'Interactive CK3 court event' },
  { act: 'gs:perfhud', icon: '⚡', name: 'Perf HUD', desc: 'Live FPS, draws, heap & DPR' },
]);

/** Builds the rich Grand Strategy & Performance Command Deck for the Pause/System -> Town tab. */
export function createGrandStrategyTownDeck() {
  ensureDeckStyles();
  const deck = document.createElement('section');
  deck.className = 'dff-gs-deck';

  const renderDeck = () => {
    deck.innerHTML = '';
    const mods = getCurrentGrandStrategyMods();
    const qPreset = getGraphicsQualityPreset();
    const ah = getAudioHapticsConfig();

    // Header + Live Telemetry Chips
    const head = document.createElement('div');
    head.className = 'dff-gs-deck-head';
    const titleBox = document.createElement('div');
    titleBox.innerHTML = `<div class="dff-gs-deck-title">Grand Strategy Command</div><div class="dff-gs-deck-sub">Tamriel Politics, Domain, Chronicle &amp; Performance</div>`;

    const stats = document.createElement('div');
    stats.className = 'dff-gs-stats';
    const pricePct = Math.round((mods.shopPriceMult - 1) * 100);
    const chips = [
      { text: `Control ${Math.round(mods.control)}/100`, warn: mods.control < 55 },
      { text: `Prices ${pricePct >= 0 ? '+' : ''}${pricePct}%`, warn: pricePct > 10 },
      ...(mods.embargoCount > 0 ? [{ text: `${mods.embargoCount} Embargo${mods.embargoCount > 1 ? 's' : ''}`, warn: true }] : []),
      { text: mods.atWar ? 'At War' : 'At Peace', warn: mods.atWar },
    ];
    for (const c of chips) {
      const sp = document.createElement('span');
      sp.className = `dff-gs-chip${c.warn ? ' warn' : ''}`;
      sp.textContent = c.text;
      stats.appendChild(sp);
    }
    head.append(titleBox, stats);
    deck.appendChild(head);

    // Cause-and-Effect Explanations (when active)
    if (mods.explanations && mods.explanations.length) {
      const exp = document.createElement('div');
      exp.className = 'dff-gs-explain';
      for (const line of mods.explanations.slice(0, 3)) {
        const s = document.createElement('span');
        s.textContent = line;
        exp.appendChild(s);
      }
      deck.appendChild(exp);
    }

    // 6 Illustrated Action Tiles
    const grid = document.createElement('div');
    grid.className = 'dff-gs-grid';
    for (const item of DECK_TILES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dff-gs-tile';
      btn.innerHTML = `<span class="dff-gs-ico">${item.icon}</span><div><div class="dff-gs-tile-name">${item.name}</div><div class="dff-gs-tile-desc">${item.desc}</div></div>`;
      btn.onclick = (e) => {
        e.stopPropagation();
        playGrandStrategyCue('waxSeal');
        const handled = !window.dispatchEvent(new CustomEvent('dff-do', { cancelable: true, detail: item.act }));
        if (!handled && item.act === 'gs:perfhud') import('./perfHudOverlay.js').then((m) => m.togglePerfHud());
        else if (!handled && item.act === 'gs:scenario') import('./scenarioSelectorModal.js').then((m) => m.openScenarioSelector());
        else if (!handled) {
          const desc = btn.querySelector('.dff-gs-tile-desc');
          if (desc) desc.textContent = t('dff.make.loadFirst', 'Load a game first');
        }
      };
      grid.appendChild(btn);
    }
    deck.appendChild(grid);

    // Quick Controls Strip: Quality (Low/Med/High), Audio, Haptics, Fullscreen
    const quick = document.createElement('div');
    quick.className = 'dff-gs-quick';
    for (const id of /** @type {const} */ (['low', 'medium', 'high'])) {
      const p = document.createElement('button');
      p.type = 'button';
      p.className = `dff-gs-pill${qPreset === id ? ' active' : ''}`;
      p.textContent = `Quality: ${GRAPHICS_QUALITY_PRESETS[id].label}`;
      p.onclick = (e) => { e.stopPropagation(); playGrandStrategyCue('waxSeal'); setGraphicsQualityPreset(id); renderDeck(); };
      quick.appendChild(p);
    }

    const btnAudio = document.createElement('button');
    btnAudio.type = 'button';
    btnAudio.className = `dff-gs-pill${!ah.muted ? ' active' : ''}`;
    btnAudio.textContent = ah.muted ? 'Audio: Muted' : 'Audio: On';
    btnAudio.onclick = (e) => { e.stopPropagation(); setAudioHapticsConfig({ muted: !ah.muted }); renderDeck(); };

    const btnHap = document.createElement('button');
    btnHap.type = 'button';
    btnHap.className = `dff-gs-pill${ah.haptics ? ' active' : ''}`;
    btnHap.textContent = ah.haptics ? 'Haptics: On' : 'Haptics: Off';
    btnHap.onclick = (e) => { e.stopPropagation(); setAudioHapticsConfig({ haptics: !ah.haptics }); renderDeck(); };

    const btnFull = document.createElement('button');
    btnFull.type = 'button';
    btnFull.className = 'dff-gs-pill';
    btnFull.textContent = 'Fullscreen';
    btnFull.onclick = async (e) => { e.stopPropagation(); playGrandStrategyCue('waxSeal'); const on = await toggleFullscreen(); if (on) await lockLandscape(); };

    const fpsCap = getTargetFpsCap();
    const btnFps = document.createElement('button');
    btnFps.type = 'button';
    btnFps.className = `dff-gs-pill${fpsCap === 30 ? ' active' : ''}`;
    btnFps.textContent = fpsCap === 30 ? 'Cap: 30 FPS (Cool)' : 'Cap: 60 FPS';
    btnFps.onclick = (e) => { e.stopPropagation(); playGrandStrategyCue('waxSeal'); setTargetFpsCap(fpsCap === 30 ? 60 : 30); renderDeck(); };

    quick.append(btnFps, btnAudio, btnHap, btnFull);
    deck.appendChild(quick);
  };

  renderDeck();
  return deck;
}
