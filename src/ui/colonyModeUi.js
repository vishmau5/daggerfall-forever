// @ts-check
// RIMWORLD / DWARF FORTRESS COLONY MODE OVERLAY UI (Daggerfall Ultimate):
// Full settlement & NPC management screen modeled on RimWorld's iconic layout:
//   - Top: Colonist Portrait & Mood/Task Strip
//   - Left: Stockpile Resources + Daily Net Production
//   - Right: Live Colony Alerts (Break Risk, Strange Mood, Low Food, Wounded, Feud)
//   - Center: Work Priorities (1-4), 24h Schedule, Assign (Draft/Zones/Rations), Orders & Buildings, DF Inspector
//   - Bottom: RimWorld Command Tab Bar + Close

import {
  WORK_TYPES,
  SCHEDULE_BLOCKS,
  ensureColony,
  colonyOf,
  listColonies,
  foundSettlement,
  estimateDailyProduction,
  setWorkPriority,
  setScheduleBlock,
  toggleDraft,
  setZone,
  setRation,
  tickColonyDay,
  issueColonyOrder,
  colonyAlerts,
  inspectColonist,
  supplyColonistMood,
} from '../systems/livingWorld/colonyMode.js';
import { mindOf, moodLabelOf } from '../systems/livingWorld/dfNpcMind.js';
import { woundsOf } from '../systems/livingWorld/streetGrudges.js';
import { registerOverlay } from './enhanced/enhancedOverlays.js';

const STYLE_ID = 'dff-colony-mode-style';

function ensureStyles(/** @type {Document} */ doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const s = doc.createElement('style');
  s.id = STYLE_ID;
  s.textContent = `
    #dff-colony-overlay {
      position: fixed; inset: 0; z-index: 42;
      background: rgba(8, 10, 13, 0.88);
      color: #f0e4cd; font-family: Georgia, 'Times New Roman', serif;
      display: flex; flex-direction: column;
      padding: max(6px, env(safe-area-inset-top, 0px)) max(8px, env(safe-area-inset-right, 0px)) max(6px, env(safe-area-inset-bottom, 0px)) max(8px, env(safe-area-inset-left, 0px));
      box-sizing: border-box; gap: 6px; user-select: none; -webkit-user-select: none;
      contain: layout style; overscroll-behavior: contain;
    }
    .cm-inline {
      width: 100%; height: 100%; min-height: 0;
      color: #f0e4cd; font-family: Georgia, 'Times New Roman', serif;
      display: flex; flex-direction: column; padding: 6px;
      box-sizing: border-box; gap: 6px; user-select: none; -webkit-user-select: none;
      overflow: hidden;
    }
    .cm-set-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; flex: none; }
    .cm-set-pill {
      min-height: 30px; padding: 3px 9px; border-radius: 4px; cursor: pointer;
      background: rgba(34, 28, 22, 0.94); border: 1px solid rgba(196, 158, 82, 0.45);
      color: #efe2c4; font: 700 11.5px/1.1 sans-serif; touch-action: manipulation;
    }
    .cm-set-pill.on { background: #77561e; border-color: #ffe28a; color: #fff; }
    .cm-set-pill.bandit { border-color: #d95b4e; }
    .cm-set-pill.ally { border-color: #58b872; }
    .cm-found-box { display: flex; flex-direction: column; gap: 10px; max-width: 680px; }
    .cm-found-name {
      width: 100%; max-width: 360px; min-height: 38px; padding: 6px 10px; box-sizing: border-box;
      background: rgba(12, 10, 8, 0.85); border: 1px solid rgba(206, 166, 86, 0.55);
      border-radius: 4px; color: #fff4da; font: 600 13px/1.2 sans-serif;
      user-select: text; -webkit-user-select: text;
    }
    .cm-found-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
    .cm-found-card {
      background: rgba(32, 26, 20, 0.95); border: 1px solid rgba(206, 166, 86, 0.5);
      border-radius: 6px; padding: 10px 12px; display: flex; flex-direction: column; gap: 6px;
    }
    .cm-found-card.bandit { border-color: rgba(226, 92, 78, 0.78); }
    .cm-found-card.ally { border-color: rgba(88, 196, 114, 0.75); }
    .cm-found-warn { font: 700 11.5px/1.3 sans-serif; color: #f58a7c; }
    .cm-found-safe { font: 600 11.5px/1.3 sans-serif; color: #9ec98a; }
    .cm-top {
      display: flex; align-items: center; gap: 8px; flex: none;
      background: rgba(20, 17, 13, 0.94); border: 1px solid rgba(206, 166, 86, 0.5);
      border-radius: 6px; padding: 5px 8px; overflow-x: auto; scrollbar-width: thin;
    }
    .cm-town-tag { flex: none; padding-right: 8px; border-right: 1px solid rgba(206, 166, 86, 0.3); }
    .cm-town-name { font-size: 14px; font-weight: 700; color: #ffe9a8; white-space: nowrap; }
    .cm-town-sub { font: 600 10.5px/1.2 sans-serif; color: #bfa982; white-space: nowrap; }
    .cm-bar { display: flex; gap: 6px; flex: 1; min-width: 0; }
    .cm-pawn {
      flex: none; width: 92px; padding: 4px 6px; border-radius: 5px; cursor: pointer;
      background: rgba(36, 30, 22, 0.92); border: 1px solid rgba(186, 148, 76, 0.42);
      display: flex; flex-direction: column; gap: 2px; text-align: left; color: inherit;
      touch-action: manipulation;
    }
    .cm-pawn.sel { border-color: #ffe28a; background: rgba(74, 58, 30, 0.95); box-shadow: 0 0 8px rgba(235, 192, 86, 0.35); }
    .cm-pawn.drafted { border-color: #e25848; }
    .cm-pawn-name { font: 700 11.5px/1.15 sans-serif; color: #fff4da; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cm-pawn-task { font: 600 10px/1.1 sans-serif; color: #cbb790; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cm-mood-bar { height: 5px; border-radius: 3px; background: rgba(255, 255, 255, 0.14); overflow: hidden; }
    .cm-mood-fill { height: 100%; }
    .cm-mid { flex: 1; min-height: 0; display: grid; grid-template-columns: 150px minmax(0, 1fr) 170px; gap: 6px; }
    .cm-side {
      background: rgba(18, 15, 12, 0.92); border: 1px solid rgba(206, 166, 86, 0.36);
      border-radius: 6px; padding: 8px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px;
    }
    .cm-sec-h { font: 700 10.5px/1.2 sans-serif; text-transform: uppercase; letter-spacing: 0.08em; color: #d8b56c; border-bottom: 1px solid rgba(206, 166, 86, 0.22); padding-bottom: 3px; }
    .cm-res-row { display: flex; justify-content: space-between; font: 600 12px/1.3 sans-serif; color: #efe2c8; }
    .cm-res-d { font-size: 10.5px; color: #9ec98a; }
    .cm-res-d.neg { color: #f08a7e; }
    .cm-alert {
      padding: 5px 7px; border-radius: 5px; font: 700 11px/1.2 sans-serif; cursor: pointer;
      border: 1px solid rgba(206, 166, 86, 0.45); background: rgba(48, 38, 22, 0.9); color: #f6e4bc; text-align: left;
    }
    .cm-alert.crit { background: rgba(145, 32, 24, 0.88); border-color: #f06a5c; color: #ffece8; }
    .cm-alert.warn { background: rgba(132, 82, 20, 0.86); border-color: #e6a84a; color: #fff1d6; }
    .cm-main {
      background: rgba(20, 17, 13, 0.95); border: 1px solid rgba(206, 166, 86, 0.45);
      border-radius: 6px; padding: 8px 10px; overflow: auto; display: flex; flex-direction: column; gap: 8px;
    }
    .cm-table { width: 100%; border-collapse: collapse; font: 600 11.5px/1.2 sans-serif; }
    .cm-table th, .cm-table td { padding: 4px 5px; border-bottom: 1px solid rgba(206, 166, 86, 0.16); text-align: center; white-space: nowrap; }
    .cm-table th:first-child, .cm-table td:first-child { text-align: left; min-width: 96px; }
    .cm-cell-btn {
      min-width: 34px; min-height: 30px; padding: 2px 6px; border-radius: 4px; cursor: pointer;
      border: 1px solid rgba(196, 158, 82, 0.4); background: rgba(34, 28, 22, 0.95); color: #f4e6ca;
      font: 700 12px/1 sans-serif; touch-action: manipulation;
    }
    .cm-cell-btn.p1 { background: rgba(68, 148, 82, 0.45); border-color: #7ee08e; color: #e2ffe8; }
    .cm-cell-btn.p2 { background: rgba(168, 134, 42, 0.4); border-color: #e8c66b; color: #fff5d4; }
    .cm-cell-btn.p3 { background: rgba(120, 92, 54, 0.35); color: #dcc8a4; }
    .cm-cell-btn.p4 { background: rgba(70, 56, 44, 0.3); color: #a8987c; }
    .cm-cell-btn.sch-work { background: rgba(194, 132, 34, 0.55); border-color: #f0b956; }
    .cm-cell-btn.sch-rec { background: rgba(54, 142, 88, 0.55); border-color: #72de9a; }
    .cm-cell-btn.sch-sleep { background: rgba(56, 78, 148, 0.55); border-color: #8eaaf5; }
    .cm-cell-btn.sch-pray { background: rgba(122, 74, 168, 0.55); border-color: #c79cf2; }
    .cm-cell-btn.sch-any { background: rgba(78, 76, 72, 0.45); border-color: #aaa496; }
    .cm-orders-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 7px; }
    .cm-order-btn {
      min-height: 48px; padding: 7px 10px; border-radius: 6px; cursor: pointer; text-align: left;
      background: rgba(38, 31, 23, 0.94); border: 1px solid rgba(206, 166, 86, 0.48); color: #f6e7c7;
      display: flex; flex-direction: column; gap: 2px; touch-action: manipulation;
    }
    .cm-order-btn:hover { border-color: #ffe28a; background: rgba(62, 48, 32, 0.96); }
    .cm-order-btn b { font-size: 12.5px; color: #fff1cf; }
    .cm-order-btn span { font: 500 10.5px/1.2 sans-serif; color: #c7b48e; }
    .cm-toast { font: 600 11.5px/1.3 sans-serif; color: #ffe28a; padding: 4px 8px; background: rgba(78, 60, 26, 0.5); border-radius: 4px; }
    .cm-bot {
      flex: none; display: flex; flex-wrap: wrap; align-items: center; gap: 6px;
      background: rgba(20, 17, 13, 0.96); border: 1px solid rgba(206, 166, 86, 0.5);
      border-radius: 6px; padding: 5px 8px;
    }
    .cm-tab {
      min-height: 38px; padding: 5px 12px; border-radius: 5px; cursor: pointer;
      background: rgba(36, 30, 22, 0.94); border: 1px solid rgba(196, 158, 82, 0.45);
      color: #efe2c4; font: 700 12px/1 sans-serif; touch-action: manipulation;
    }
    .cm-tab.on { background: #77561e; border-color: #ffe28a; color: #fff; }
    .cm-tab.close { margin-left: auto; background: rgba(118, 36, 28, 0.85); border-color: #e67264; }
    .cm-log { font: 400 11px/1.35 sans-serif; color: #cbb996; margin: 0; padding-left: 14px; }
    @media (max-width: 780px) {
      .cm-mid { grid-template-columns: 1fr; }
      .cm-side.alerts { order: -1; max-height: 92px; }
    }
    @media (orientation: landscape) and (max-height: 460px) {
      #dff-colony-overlay { gap: 4px; padding: 4px max(6px, env(safe-area-inset-right, 0px)) 4px max(6px, env(safe-area-inset-left, 0px)); }
      .cm-top { padding: 3px 6px; gap: 5px; }
      .cm-pawn { width: 84px; padding: 3px 5px; }
      .cm-mid { grid-template-columns: 132px minmax(0, 1fr) 142px; gap: 4px; }
      .cm-side, .cm-main { padding: 5px 7px; }
      .cm-bot { padding: 3px 6px; gap: 4px; }
      .cm-tab { min-height: 34px; padding: 4px 9px; font-size: 11.5px; }
    }
  `;
  doc.head.appendChild(s);
}

let _activeClose = /** @type {(() => void)|null} */ (null);

const typeBadge = (/** @type {string} */ type) => (type === 'bandit_camp' ? '☠' : type === 'ally_camp' ? '⛺' : '🏰');
const typeLabel = (/** @type {string} */ type) => (type === 'bandit_camp' ? 'Bandit Camp' : type === 'ally_camp' ? 'Ally Camp' : 'Settlement');

/**
 * Render the Colony Mode workspace inside any host container (inline inside the Town tab or inside the modal overlay).
 * @param {HTMLElement} host
 * @param {{
 *   townKey?: string,
 *   townName?: string,
 *   ownedTowns?: Array<{ key: string, name: string }>,
 *   residents?: Array<any>,
 *   day?: number,
 *   region?: number,
 *   regionName?: string,
 *   landLord?: { townKey: string, townName: string, region: number, regionName: string, lordName: string, isMine?: boolean } | null,
 *   onBanditCampFounded?: ((info: { campName: string }) => { hostile?: boolean, townKey?: string|null, townName?: string|null, lordName?: string|null } | void) | null,
 *   doc?: Document,
 *   onClose?: (() => void) | null,
 * }} opts
 */
export function renderColonyPanel(host, {
  townKey,
  townName,
  ownedTowns = [],
  residents = [],
  day = 0,
  region = -1,
  regionName = '',
  landLord = null,
  onBanditCampFounded = null,
  doc = globalThis.document,
  onClose = null,
} = {}) {
  if (!doc || !host) return;
  ensureStyles(doc);

  // Sync any owned towns into colony state so they appear in the switcher
  for (const ot of ownedTowns) {
    ensureColony({ townKey: ot.key, townName: ot.name, residents: ot.key === townKey ? residents : [], day });
  }
  if (townKey && !colonyOf(townKey)) {
    ensureColony({ townKey, townName: townName || 'Settlement', residents, day });
  }

  let allCols = listColonies();
  let activeKey = (townKey && colonyOf(townKey)) ? townKey : (allCols[0]?.townKey ?? '');
  let tab = /** @type {'work'|'schedule'|'assign'|'orders'|'inspect'|'found'} */ (activeKey ? 'work' : 'found');
  let selectedId = colonyOf(activeKey)?.colonists[0]?.id ?? '';
  let statusMsg = '';
  let simDay = day;
  let draftCampName = '';

  function render() {
    host.innerHTML = '';
    allCols = listColonies();
    if (activeKey && !colonyOf(activeKey)) activeKey = allCols[0]?.townKey ?? '';
    const col = activeKey ? colonyOf(activeKey) : null;
    if (!col && tab !== 'found') tab = 'found';
    if (col && !col.colonists.some((c) => c.id === selectedId)) selectedId = col.colonists[0]?.id ?? '';

    // ---- SETTLEMENT SWITCHER + CREATE SETTLEMENT BAR ----
    const setBar = doc.createElement('div');
    setBar.className = 'cm-set-bar';
    for (const sc of allCols) {
      const sb = doc.createElement('button');
      sb.type = 'button';
      sb.className = `cm-set-pill${sc.townKey === activeKey && tab !== 'found' ? ' on' : ''}${sc.type === 'bandit_camp' ? ' bandit' : sc.type === 'ally_camp' ? ' ally' : ''}`;
      sb.textContent = `${typeBadge(sc.type)} ${sc.townName}`;
      sb.onclick = () => {
        activeKey = sc.townKey;
        selectedId = sc.colonists[0]?.id ?? '';
        if (tab === 'found') tab = 'work';
        render();
      };
      setBar.appendChild(sb);
    }
    const foundBtn = doc.createElement('button');
    foundBtn.type = 'button';
    foundBtn.className = `cm-set-pill${tab === 'found' ? ' on' : ''}`;
    foundBtn.textContent = '+ Create Settlement';
    foundBtn.onclick = () => { tab = 'found'; render(); };
    setBar.appendChild(foundBtn);
    host.appendChild(setBar);

    if (tab === 'found' || !col) {
      const main = doc.createElement('section');
      main.className = 'cm-main';
      main.style.flex = '1';
      if (statusMsg) {
        const toast = doc.createElement('div');
        toast.className = 'cm-toast';
        toast.textContent = statusMsg;
        main.appendChild(toast);
      }
      const box = doc.createElement('div');
      box.className = 'cm-found-box';
      const head = doc.createElement('div');
      head.className = 'cm-sec-h';
      const landTitle = landLord?.regionName || regionName || 'this land';
      head.textContent = `Create Settlement in ${landTitle}`;
      box.appendChild(head);

      const nameInp = /** @type {HTMLInputElement} */ (doc.createElement('input'));
      nameInp.type = 'text';
      nameInp.maxLength = 48;
      nameInp.className = 'cm-found-name';
      nameInp.placeholder = `Settlement name (optional, defaults to ${landTitle})`;
      nameInp.value = draftCampName;
      nameInp.addEventListener('input', () => { draftCampName = nameInp.value; });
      for (const ev of ['keydown', 'keyup']) nameInp.addEventListener(ev, (e) => e.stopPropagation());
      box.appendChild(nameInp);

      const cards = doc.createElement('div');
      cards.className = 'cm-found-cards';

      // Bandit Camp Card
      const bCard = doc.createElement('div');
      bCard.className = 'cm-found-card bandit';
      bCard.innerHTML =
        `<div class="cm-town-name">☠ Bandit Camp</div>` +
        `<div class="cm-town-sub">Outlaw hideout · 5 raiders &amp; smugglers · +240 starting Silver</div>` +
        (landLord && !landLord.isMine
          ? `<div class="cm-found-warn">⚠ Raising a Bandit Camp here makes you an ENEMY of ${landLord.lordName} (${landLord.townName})!</div>`
          : `<div class="cm-found-safe">No foreign lord claims this ground.</div>`);
      const bBtn = doc.createElement('button');
      bBtn.type = 'button';
      bBtn.className = 'cm-tab';
      bBtn.textContent = '☠ Found Bandit Camp';
      bBtn.onclick = () => {
        const created = foundSettlement({
          type: 'bandit_camp',
          townName: draftCampName || undefined,
          region: landLord?.region ?? region,
          regionName: landLord?.regionName || regionName,
          hostTownKey: landLord?.townKey ?? null,
          lordName: landLord?.lordName ?? null,
          day: simDay,
          onBanditHostility: onBanditCampFounded
            ? (info) => onBanditCampFounded({ campName: info.townName })
            : null,
        });
        draftCampName = '';
        activeKey = created.townKey;
        selectedId = created.colonists[0]?.id ?? '';
        statusMsg = created.hostileToLord && created.lordName
          ? `Bandit Camp "${created.townName}" founded! ${created.lordName} has declared you an enemy.`
          : `Bandit Camp "${created.townName}" founded.`;
        tab = 'work';
        render();
      };
      bCard.appendChild(bBtn);

      // Ally Camp Card
      const aCard = doc.createElement('div');
      aCard.className = 'cm-found-card ally';
      aCard.innerHTML =
        `<div class="cm-town-name">⛺ Ally Camp</div>` +
        `<div class="cm-town-sub">Friendly outpost · 5 scouts, guards &amp; healers · +60 Food, +16 Meds</div>` +
        `<div class="cm-found-safe">Peaceful settlement — will not provoke the lord of ${landTitle}.</div>`;
      const aBtn = doc.createElement('button');
      aBtn.type = 'button';
      aBtn.className = 'cm-tab';
      aBtn.textContent = '⛺ Found Ally Camp';
      aBtn.onclick = () => {
        const created = foundSettlement({
          type: 'ally_camp',
          townName: draftCampName || undefined,
          region: landLord?.region ?? region,
          regionName: landLord?.regionName || regionName,
          hostTownKey: landLord?.townKey ?? null,
          lordName: landLord?.lordName ?? null,
          day: simDay,
        });
        draftCampName = '';
        activeKey = created.townKey;
        selectedId = created.colonists[0]?.id ?? '';
        statusMsg = `Ally Camp "${created.townName}" founded peacefully.`;
        tab = 'work';
        render();
      };
      aCard.appendChild(aBtn);

      cards.append(bCard, aCard);
      box.appendChild(cards);
      main.appendChild(box);
      host.appendChild(main);

      if (onClose) {
        const bot = doc.createElement('div');
        bot.className = 'cm-bot';
        const closeBtn = doc.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'cm-tab close';
        closeBtn.textContent = '✕ Close';
        closeBtn.onclick = onClose;
        bot.appendChild(closeBtn);
        host.appendChild(bot);
      }
      return;
    }

    const delta = estimateDailyProduction(col);
    const alerts = colonyAlerts(col, simDay);

    // ---- TOP RIMWORLD COLONIST PORTRAIT BAR ----
    const top = doc.createElement('div');
    top.className = 'cm-top';
    const tag = doc.createElement('div');
    tag.className = 'cm-town-tag';
    const lordNote = col.hostileToLord && col.lordName ? ` · Enemy of ${col.lordName}` : '';
    tag.innerHTML = `<div class="cm-town-name">${typeBadge(col.type)} ${col.townName}</div><div class="cm-town-sub">${typeLabel(col.type)} · Day ${simDay} · ${col.colonists.length} Colonists · Def ${delta.defense}${lordNote}</div>`;
    top.appendChild(tag);

    const bar = doc.createElement('div');
    bar.className = 'cm-bar';
    for (const c of col.colonists) {
      const m = mindOf(c.id);
      const stress = m?.stress ?? 0;
      const moodPct = Math.max(4, Math.min(100, Math.round((100 - stress) / 2)));
      const moodColor = stress >= 60 ? '#e24c3e' : (stress >= 25 ? '#e6a83e' : '#58c972');
      const scars = woundsOf(c.id).length;
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = `cm-pawn${c.id === selectedId ? ' sel' : ''}${c.drafted ? ' drafted' : ''}`;
      btn.innerHTML =
        `<div class="cm-pawn-name">${c.drafted ? '⚔ ' : ''}${c.name.split(' ')[0]}${scars ? ' ✚' : ''}</div>` +
        `<div class="cm-pawn-task">${c.currentTask}</div>` +
        `<div class="cm-mood-bar"><div class="cm-mood-fill" style="width:${moodPct}%;background:${moodColor}"></div></div>`;
      btn.onclick = () => { selectedId = c.id; if (tab !== 'work' && tab !== 'schedule' && tab !== 'assign') tab = 'inspect'; render(); };
      bar.appendChild(btn);
    }
    top.appendChild(bar);
    host.appendChild(top);

    // ---- MIDDLE 3-COLUMN WORKSPACE ----
    const mid = doc.createElement('div');
    mid.className = 'cm-mid';

    // Left: Stockpiles
    const left = doc.createElement('aside');
    left.className = 'cm-side';
    left.innerHTML = `<div class="cm-sec-h">Stockpile</div>` +
      [
        ['Food', col.stock.food, delta.food],
        ['Wood', col.stock.wood, delta.wood],
        ['Stone', col.stock.stone, delta.stone],
        ['Ore', col.stock.ore, delta.ore],
        ['Meds', col.stock.medicine, delta.medicine],
        ['Silver', col.stock.silver, delta.silver],
      ].map(([lbl, v, d]) =>
        `<div class="cm-res-row"><span>${lbl}</span><span>${v} <span class="cm-res-d${Number(d) < 0 ? ' neg' : ''}">(${Number(d) >= 0 ? '+' : ''}${d}/d)</span></span></div>`
      ).join('') +
      `<div class="cm-sec-h" style="margin-top:6px">Structures</div>` +
      `<div class="cm-res-row"><span>Walls</span><span>Tier ${col.buildings.walls}</span></div>` +
      `<div class="cm-res-row"><span>Granary</span><span>Lv.${col.buildings.granary}</span></div>` +
      `<div class="cm-res-row"><span>Clinic</span><span>Lv.${col.buildings.clinic}</span></div>` +
      `<div class="cm-res-row"><span>Forge</span><span>Lv.${col.buildings.forge}</span></div>`;

    // Center: Active Tab
    const main = doc.createElement('section');
    main.className = 'cm-main';
    if (statusMsg) {
      const toast = doc.createElement('div');
      toast.className = 'cm-toast';
      toast.textContent = statusMsg;
      main.appendChild(toast);
    }

    if (tab === 'work') {
      const tbl = doc.createElement('table');
      tbl.className = 'cm-table';
      tbl.innerHTML = `<thead><tr><th>Colonist</th>${WORK_TYPES.map((w) => `<th>${w.icon} ${w.label}</th>`).join('')}</tr></thead>`;
      const tb = doc.createElement('tbody');
      for (const c of col.colonists) {
        const tr = doc.createElement('tr');
        const tdName = doc.createElement('td');
        tdName.textContent = `${c.name.split(' ')[0]} (${c.job})`;
        tr.appendChild(tdName);
        for (const w of WORK_TYPES) {
          const td = doc.createElement('td');
          const v = c.work[w.id] ?? 0;
          const b = doc.createElement('button');
          b.type = 'button';
          b.className = `cm-cell-btn${v ? ` p${v}` : ''}`;
          b.textContent = v ? String(v) : '—';
          b.onclick = () => { setWorkPriority(col.townKey, c.id, w.id); render(); };
          td.appendChild(b);
          tr.appendChild(td);
        }
        tb.appendChild(tr);
      }
      tbl.appendChild(tb);
      main.appendChild(tbl);
    } else if (tab === 'schedule') {
      const tbl = doc.createElement('table');
      tbl.className = 'cm-table';
      tbl.innerHTML = `<thead><tr><th>Colonist</th><th>Dawn (04–10)</th><th>Day (10–16)</th><th>Eve (16–22)</th><th>Night (22–04)</th></tr></thead>`;
      const tb = doc.createElement('tbody');
      for (const c of col.colonists) {
        const tr = doc.createElement('tr');
        const tdName = doc.createElement('td');
        tdName.textContent = c.name.split(' ')[0];
        tr.appendChild(tdName);
        for (const blk of SCHEDULE_BLOCKS) {
          const td = doc.createElement('td');
          const mode = c.schedule[blk];
          const b = doc.createElement('button');
          b.type = 'button';
          b.className = `cm-cell-btn sch-${mode}`;
          b.textContent = mode.toUpperCase();
          b.onclick = () => { setScheduleBlock(col.townKey, c.id, /** @type {any} */ (blk)); render(); };
          td.appendChild(b);
          tr.appendChild(td);
        }
        tb.appendChild(tr);
      }
      tbl.appendChild(tb);
      main.appendChild(tbl);
    } else if (tab === 'assign') {
      const tbl = doc.createElement('table');
      tbl.className = 'cm-table';
      tbl.innerHTML = `<thead><tr><th>Colonist</th><th>Mood</th><th>Zone</th><th>Rations</th><th>Militia</th></tr></thead>`;
      const tb = doc.createElement('tbody');
      for (const c of col.colonists) {
        const m = mindOf(c.id);
        const tr = doc.createElement('tr');
        tr.innerHTML = `<td>${c.name.split(' ')[0]}</td><td>${moodLabelOf(m?.stress ?? 0, m?.breakdown ?? 'none')}</td>`;
        const tdZ = doc.createElement('td');
        const bZ = doc.createElement('button');
        bZ.type = 'button'; bZ.className = 'cm-cell-btn'; bZ.textContent = c.zone;
        bZ.onclick = () => { setZone(col.townKey, c.id); render(); };
        tdZ.appendChild(bZ);

        const tdR = doc.createElement('td');
        const bR = doc.createElement('button');
        bR.type = 'button'; bR.className = 'cm-cell-btn'; bR.textContent = c.ration;
        bR.onclick = () => { setRation(col.townKey, c.id); render(); };
        tdR.appendChild(bR);

        const tdD = doc.createElement('td');
        const bD = doc.createElement('button');
        bD.type = 'button'; bD.className = `cm-cell-btn${c.drafted ? ' p1' : ''}`; bD.textContent = c.drafted ? '⚔ Drafted' : 'Civilian';
        bD.onclick = () => { toggleDraft(col.townKey, c.id); render(); };
        tdD.appendChild(bD);

        tr.append(tdZ, tdR, tdD);
        tb.appendChild(tr);
      }
      tbl.appendChild(tb);
      main.appendChild(tbl);
    } else if (tab === 'orders') {
      const grid = doc.createElement('div');
      grid.className = 'cm-orders-grid';
      const orders = /** @type {const} */ ([
        ['feast', '🍖 Hold Settlement Feast', '-20 Food · Strong mood boost for all colonists'],
        ['harvest', '🌾 Emergency Harvest', 'Set all colonists to Farm (1) & Wood (2)'],
        ['muster', '⚔ Muster Militia', 'Draft every colonist to defend the settlement'],
        ['stand_down', '🕊 Stand Down Militia', 'Return drafted colonists to civilian jobs'],
        ['build_granary', '🏚 Build Granary', '25 Wood, 15 Stone · +25% Farm food yield'],
        ['build_clinic', '✚ Build Apothecary Clinic', '20 Wood, 60 Silver · +50% Medicine output'],
        ['build_forge', '⚒ Build Master Forge', '20 Stone, 15 Ore · +35% Smith silver'],
        ['fortify', '🏰 Fortify Walls', '25 Stone, 15 Wood · +12 Settlement Defense'],
      ]);
      for (const [id, title, desc] of orders) {
        const b = doc.createElement('button');
        b.type = 'button';
        b.className = 'cm-order-btn';
        b.innerHTML = `<b>${title}</b><span>${desc}</span>`;
        b.onclick = () => {
          const r = issueColonyOrder(col.townKey, id, simDay);
          statusMsg = r.msg;
          render();
        };
        grid.appendChild(b);
      }
      const simBtn = doc.createElement('button');
      simBtn.type = 'button';
      simBtn.className = 'cm-order-btn';
      simBtn.innerHTML = `<b>⏭ Simulate 1 Colony Day</b><span>Apply daily work, meals, thoughts &amp; stockpiles</span>`;
      simBtn.onclick = () => {
        simDay += 1;
        tickColonyDay(col.townKey, simDay);
        statusMsg = `Simulated Day ${simDay}.`;
        render();
      };
      grid.appendChild(simBtn);
      main.appendChild(grid);

      const logH = doc.createElement('div');
      logH.className = 'cm-sec-h';
      logH.textContent = 'Colony Chronicle Log';
      const ul = doc.createElement('ul');
      ul.className = 'cm-log';
      ul.innerHTML = col.log.slice(0, 8).map((l) => `<li>${l}</li>`).join('');
      main.append(logH, ul);
    } else if (tab === 'inspect') {
      const sheet = inspectColonist(col.townKey, selectedId, simDay);
      if (sheet) {
        const wrap = doc.createElement('div');
        wrap.innerHTML =
          `<div class="cm-sec-h">${sheet.name} · House ${sheet.surname} (${sheet.job})</div>` +
          `<p style="margin:6px 0;font-size:13px;line-height:1.45">${sheet.narrative}</p>` +
          `<div class="cm-sec-h">Facets &amp; Stress</div>` +
          `<p style="margin:5px 0;font:600 11.5px/1.4 sans-serif;color:#f3dfad">` +
            `Mood: ${sheet.mood} (Stress ${sheet.stress}) · Bravery ${sheet.facets.bravery} · Wrath ${sheet.facets.wrath} · Greed ${sheet.facets.greed} · Empathy ${sheet.facets.empathy} · Piety ${sheet.facets.piety}` +
          `</p>` +
          `<div class="cm-sec-h">Recent Thoughts</div>` +
          (sheet.thoughts.length
            ? `<ul class="cm-log">${sheet.thoughts.map((/** @type {any} */ t) => `<li>${t.label} (${t.delta > 0 ? `+${t.delta}` : t.delta} stress)</li>`).join('')}</ul>`
            : `<p style="font-size:12px;opacity:.75">No strong recent thoughts.</p>`);
        main.appendChild(wrap);
        if (sheet.strangeMood) {
          const sb = doc.createElement('button');
          sb.type = 'button';
          sb.className = 'cm-tab on';
          sb.textContent = `Supply ${sheet.strangeMood.materialLabel} (${sheet.strangeMood.goldCost} Silver)`;
          sb.onclick = () => {
            const r = supplyColonistMood(col.townKey, sheet.id, simDay);
            statusMsg = r.line;
            render();
          };
          main.appendChild(sb);
        }
      }
    }

    // Right: Alerts
    const right = doc.createElement('aside');
    right.className = 'cm-side alerts';
    right.innerHTML = `<div class="cm-sec-h">Colony Alerts</div>`;
    if (!alerts.length) {
      const ok = doc.createElement('div');
      ok.style.cssText = 'font:600 11.5px/1.3 sans-serif;color:#9ec98a';
      ok.textContent = 'All quiet in the settlement.';
      right.appendChild(ok);
    } else {
      for (const a of alerts) {
        const ab = doc.createElement('button');
        ab.type = 'button';
        ab.className = `cm-alert ${a.level}`;
        ab.textContent = a.label;
        ab.onclick = () => {
          if (a.npcId) { selectedId = a.npcId; tab = 'inspect'; render(); }
        };
        right.appendChild(ab);
      }
    }

    mid.append(left, main, right);
    host.appendChild(mid);

    // ---- BOTTOM RIMWORLD COMMAND BAR ----
    const bot = doc.createElement('div');
    bot.className = 'cm-bot';
    for (const [id, lbl] of /** @type {const} */ ([
      ['work', '⚒ Work'],
      ['schedule', '◷ Schedule'],
      ['assign', '🛡 Assign'],
      ['orders', '📜 Orders'],
      ['inspect', '👁 Colonist'],
      ['found', '+ Settlement'],
    ])) {
      const tb = doc.createElement('button');
      tb.type = 'button';
      tb.className = `cm-tab${tab === id ? ' on' : ''}`;
      tb.textContent = lbl;
      tb.onclick = () => { tab = id; render(); };
      bot.appendChild(tb);
    }
    if (col.type === 'bandit_camp') {
      const ob = doc.createElement('button');
      ob.type = 'button';
      ob.className = 'cm-tab';
      ob.style.borderColor = '#d95b4e';
      ob.textContent = '☠ Outlaw Camp & Raids';
      ob.onclick = () => {
        window.dispatchEvent(new CustomEvent('dff-do', { cancelable: true, detail: 'gs:outlaw' }));
      };
      bot.appendChild(ob);
    }
    if (onClose) {
      const closeBtn = doc.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'cm-tab close';
      closeBtn.textContent = '✕ Close';
      closeBtn.onclick = onClose;
      bot.appendChild(closeBtn);
    }
    host.appendChild(bot);
  }

  render();
}

/**
 * Open the RimWorld / Dwarf Fortress Colony Mode overlay for an owned settlement or to found a new camp.
 * @param {{
 *   townKey?: string,
 *   townName?: string,
 *   ownedTowns?: Array<{ key: string, name: string }>,
 *   residents?: Array<any>,
 *   day?: number,
 *   region?: number,
 *   regionName?: string,
 *   landLord?: { townKey: string, townName: string, region: number, regionName: string, lordName: string, isMine?: boolean } | null,
 *   onBanditCampFounded?: ((info: { campName: string }) => { hostile?: boolean, townKey?: string|null, townName?: string|null, lordName?: string|null } | void) | null,
 *   doc?: Document,
 *   onClose?: () => void,
 * }} opts
 */
export function openColonyModeUi(opts) {
  const doc = opts?.doc ?? globalThis.document;
  if (!doc) return () => {};
  if (_activeClose) _activeClose();
  ensureStyles(doc);

  const root = doc.createElement('div');
  root.id = 'dff-colony-overlay';
  const swallow = (/** @type {Event} */ e) => { e.stopPropagation(); };
  root.addEventListener('touchstart', swallow, { passive: true });
  root.addEventListener('pointerdown', swallow, { passive: true });

  const close = () => {
    unreg();
    root.remove();
    if (_activeClose === close) _activeClose = null;
    opts?.onClose?.();
  };
  _activeClose = close;
  const unreg = registerOverlay(close);

  doc.body.appendChild(root);
  renderColonyPanel(root, { ...opts, doc, onClose: close });
  return close;
}
