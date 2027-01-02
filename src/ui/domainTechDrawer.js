// @ts-check
// DOMAIN & TECH COLLAPSIBLE DRAWER UI (Daggerfall Ultimate):
// Shows Holding upgrade slots + active build queue progress bars, Cultural Innovations
// era-gated tech progress bars, and Equipped Court Artifacts & Relics + Steal Artifact action.
// Mobile-safe (360x800 & landscape), 44px+ tap targets, isolated touch/pointer input.
import { playGrandStrategyCue } from '../audio/grandStrategyAudio.js';
import {
  BUILDING_DEFS,
  INNOVATION_DEFS,
  artifactBonuses,
  beginStealArtifactScheme,
  cultureOfRegion,
  ensureCultureTech,
  ensureHolding,
  equipArtifact,
  holdingModifiers,
  startBuilding,
} from '../systems/realmSim/domain.js';
import { isolateModalInput } from './chronicleEpilogueModal.js';

const STYLE_ID = 'dff-domain-tech-style';

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .dff-dom-backdrop {
      position: fixed; inset: 0; z-index: 9550;
      display: flex; align-items: flex-end; justify-content: center;
      padding: max(8px, env(safe-area-inset-top)) max(8px, env(safe-area-inset-right)) max(8px, env(safe-area-inset-bottom)) max(8px, env(safe-area-inset-left));
      background: rgba(6, 7, 11, 0.78); backdrop-filter: blur(4px);
      touch-action: manipulation;
    }
    .dff-dom-drawer {
      width: min(760px, 100%); max-height: min(88dvh, 700px);
      overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain;
      background: #17130f; border: 2px solid #b8934b; border-radius: 12px 12px 8px 8px;
      color: #f0e4cd; font-family: Georgia, 'Times New Roman', serif;
      padding: 14px 16px; display: flex; flex-direction: column; gap: 12px; box-sizing: border-box;
    }
    .dff-dom-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
    .dff-dom-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
    .dff-dom-btn {
      min-height: 48px; min-width: 48px; padding: 8px 12px; border-radius: 6px; cursor: pointer;
      border: 1px solid #8a6c34; background: #292118; color: #f4e6ca; font: 600 clamp(12.5px, 3.2vw, 14px)/1.2 Georgia, serif;
      touch-action: manipulation;
    }
    .dff-dom-btn.active, .dff-dom-btn.primary { background: #7b5a21; border-color: #dfbc72; color: #fff; }
    .dff-dom-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 8px; }
    .dff-dom-card {
      padding: 10px 12px; border-radius: 7px; background: #211c16;
      border: 1px solid rgba(184, 147, 75, 0.35); display: flex; flex-direction: column; gap: 6px;
    }
    .dff-dom-bar { height: 8px; border-radius: 4px; background: #0e0c09; overflow: hidden; }
    .dff-dom-fill { height: 100%; background: linear-gradient(90deg, #9f7932, #e6c273); }
  `;
  document.head.appendChild(style);
}

/** Opens the collapsible 'Domain & Tech' drawer for `region`. */
export function openDomainTechDrawer(/** @type {import('../systems/realmSim/types.d.ts').RealmState} */ s, /** @type {number} */ region, { playerId = 'P:0', regionName = (/** @type {number} */ r) => `Region ${r}`, onChanged = null } = {}) {
  if (typeof document === 'undefined' || !s) return { close: () => {} };
  ensureStyles();

  let tab = /** @type {'holdings'|'tech'|'artifacts'} */ ('holdings');
  const backdrop = document.createElement('div');
  backdrop.className = 'dff-dom-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  isolateModalInput(backdrop);

  const drawer = document.createElement('div');
  drawer.className = 'dff-dom-drawer';
  backdrop.appendChild(drawer);

  const close = () => { backdrop.remove(); };

  function render() {
    const h = ensureHolding(s, region);
    const mods = holdingModifiers(s, region);
    const cul = cultureOfRegion(region);
    const tech = ensureCultureTech(s, cul);
    const myBonuses = artifactBonuses(s, playerId);

    drawer.innerHTML = '';
    const head = document.createElement('div');
    head.className = 'dff-dom-head';
    head.innerHTML = `<h2 style="margin:0;font-size:18px;color:#fff4db">Domain & Tech — ${regionName(region)}</h2>`;
    const btnClose = document.createElement('button');
    btnClose.className = 'dff-dom-btn';
    btnClose.textContent = 'Close';
    btnClose.addEventListener('click', () => { playGrandStrategyCue('waxSeal'); close(); });
    head.appendChild(btnClose);

    const tabs = document.createElement('div');
    tabs.className = 'dff-dom-tabs';
    for (const [id, label] of /** @type {const} */ ([['holdings', 'Holdings & Queue'], ['tech', `Innovations (${cul})`], ['artifacts', 'Court Artifacts']])) {
      const b = document.createElement('button');
      b.className = `dff-dom-btn${tab === id ? ' active' : ''}`;
      b.textContent = label;
      b.addEventListener('click', () => { playGrandStrategyCue('waxSeal'); tab = id; render(); });
      tabs.appendChild(b);
    }

    const content = document.createElement('div');
    if (tab === 'holdings') {
      const summary = document.createElement('div');
      summary.style.fontSize = '13px';
      summary.style.color = '#d8c59e';
      summary.textContent = `Development: ${h.development}/100 | Tax x${mods.taxMult} | Levies x${mods.levyMult} | Fort Lv.${mods.fortLevel} | Supply +${mods.supplyBonus}`;
      content.appendChild(summary);

      if (h.building) {
        const total = Math.max(1, h.building.finishDay - h.building.startedDay);
        const pct = Math.max(0, Math.min(100, Math.round(((s.day - h.building.startedDay) / total) * 100)));
        const q = document.createElement('div');
        q.className = 'dff-dom-card';
        q.innerHTML = `<div><strong>Constructing:</strong> ${h.building.id} (Lv.${h.building.targetLevel}) — ${Math.max(0, h.building.finishDay - s.day)}d left</div><div class="dff-dom-bar"><div class="dff-dom-fill" style="width:${pct}%"></div></div>`;
        content.appendChild(q);
      }

      const grid = document.createElement('div');
      grid.className = 'dff-dom-grid';
      for (const def of Object.values(BUILDING_DEFS)) {
        const lv = h.slots[def.id] ?? 0;
        const card = document.createElement('div');
        card.className = 'dff-dom-card';
        card.innerHTML = `<div style="font-weight:700">${def.name} (Lv.${lv}/${def.maxLevel})</div><div style="font-size:12px;color:#cbb997">Cost: ${Math.round(def.cost * (1 + lv * 0.5))}g • ${Math.round(def.buildDays * (1 + lv * 0.35))}d</div>`;
        const btn = document.createElement('button');
        btn.className = 'dff-dom-btn primary';
        btn.disabled = !!h.building || lv >= def.maxLevel;
        btn.textContent = lv >= def.maxLevel ? 'Max Level' : h.building ? 'Queue Busy' : `Build Lv.${lv + 1}`;
        btn.addEventListener('click', () => {
          const res = startBuilding(s, playerId, region, /** @type {any} */ (def.id));
          if (res.ok) { playGrandStrategyCue('goldCoins'); onChanged?.(); render(); }
        });
        card.appendChild(btn);
        grid.appendChild(card);
      }
      content.appendChild(grid);
    } else if (tab === 'tech') {
      const grid = document.createElement('div');
      grid.className = 'dff-dom-grid';
      for (const iv of INNOVATION_DEFS.filter((x) => x.cultures.includes(cul))) {
        const done = tech.unlocked.includes(iv.id);
        const pct = done ? 100 : Math.round(tech.progress[iv.id] ?? 0);
        const card = document.createElement('div');
        card.className = 'dff-dom-card';
        card.innerHTML = `<div style="font-weight:700">${iv.name} (Era ${iv.era})</div><div style="font-size:12px;color:#cbb997">${done ? 'Unlocked' : `Progress: ${pct}%`}</div><div class="dff-dom-bar"><div class="dff-dom-fill" style="width:${pct}%"></div></div>`;
        grid.appendChild(card);
      }
      content.appendChild(grid);
    } else {
      const bonusLine = document.createElement('div');
      bonusLine.style.fontSize = '13px';
      bonusLine.style.color = '#d8c59e';
      bonusLine.textContent = `Equipped Bonuses: Martial +${myBonuses.martial} | Intrigue +${myBonuses.intrigue} | Stewardship +${myBonuses.stewardship} | Dread +${myBonuses.dread} | Prestige +${myBonuses.prestige}/mo`;
      content.appendChild(bonusLine);

      const grid = document.createElement('div');
      grid.className = 'dff-dom-grid';
      for (const art of s.artifacts ?? []) {
        const card = document.createElement('div');
        card.className = 'dff-dom-card';
        const mine = art.ownerId === playerId;
        card.innerHTML = `<div style="font-weight:700">${art.name}</div><div style="font-size:12px;color:#cbb997">Slot: ${art.slot} • ${mine ? (art.equipped ? 'Equipped' : 'In Vault') : `Held by ${art.ownerId}`}</div>`;
        const btn = document.createElement('button');
        btn.className = 'dff-dom-btn';
        if (mine) {
          btn.textContent = art.equipped ? 'Equipped' : 'Equip';
          btn.disabled = art.equipped;
          btn.addEventListener('click', () => { equipArtifact(s, playerId, art.id); playGrandStrategyCue('waxSeal'); onChanged?.(); render(); });
        } else {
          btn.textContent = 'Steal Artifact (Scheme)';
          btn.addEventListener('click', () => { beginStealArtifactScheme(s, playerId, art.ownerId, art.id); playGrandStrategyCue('dilemmaAlert'); onChanged?.(); render(); });
        }
        card.appendChild(btn);
        grid.appendChild(card);
      }
      content.appendChild(grid);
    }

    drawer.append(head, tabs, content);
  }

  render();
  document.body.appendChild(backdrop);
  return { close, element: backdrop };
}
