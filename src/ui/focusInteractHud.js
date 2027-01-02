// @ts-check
// FOCUS-TARGET & WITNESS QUICK-INTERACTION HUD (Daggerfall Ultimate):
// Diegetic center-bottom parchment/brass card for in-world NPC quick actions
// (Greet / Antagonize / Defuse / Rob) and Interceptable Crime Witness prompts
// (Threaten / Bribe / Defuse) — centered clear of left/right touch controls,
// with zero per-frame DOM writes unless state changes.

import { grudgeOf, isGrudgeBandaged } from '../systems/livingWorld/streetGrudges.js';
import { mindOf, moodLabelOf } from '../systems/livingWorld/dfNpcMind.js';
import { activeStrangeMood } from '../systems/livingWorld/dfWorldEvents.js';

const STYLE_ID = 'dff-focus-interact-style';

function ensureStyles(/** @type {Document} */ doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const s = doc.createElement('style');
  s.id = STYLE_ID;
  s.textContent = `
    #dff-focus-hud {
      position: fixed; left: 50%; right: auto;
      bottom: calc(96px + env(safe-area-inset-bottom, 0px));
      transform: translateX(-50%); z-index: 26;
      min-width: 220px; max-width: min(290px, calc(100vw - 24px)); padding: 9px 11px;
      background: linear-gradient(180deg, rgba(28, 22, 16, 0.94) 0%, rgba(16, 13, 10, 0.96) 100%);
      border: 1px solid rgba(206, 166, 86, 0.6); border-radius: 7px;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.5);
      color: #f0e4cd; font-family: Georgia, 'Times New Roman', serif;
      pointer-events: auto; touch-action: manipulation; contain: layout style;
      display: none; flex-direction: column; gap: 6px;
    }
    #dff-focus-hud.on { display: flex; }
    #dff-focus-hud.witness { border-color: rgba(226, 72, 58, 0.85); box-shadow: 0 0 18px rgba(200, 48, 36, 0.35); }
    .dff-fi-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .dff-fi-name { font-size: 14px; font-weight: 700; color: #fff1cf; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .dff-fi-badge {
      font: 700 10.5px/1.2 sans-serif; padding: 2px 7px; border-radius: 99px;
      background: rgba(206, 166, 86, 0.18); border: 1px solid rgba(206, 166, 86, 0.45); color: #f3dfad;
      white-space: nowrap;
    }
    .dff-fi-badge.witness { background: rgba(214, 52, 40, 0.32); border-color: #f06a5c; color: #ffd9d4; }
    .dff-fi-badge.grudge { background: rgba(186, 112, 34, 0.28); border-color: #e09a4a; color: #ffe3bf; }
    .dff-fi-badge.mood { background: rgba(138, 92, 214, 0.3); border-color: #b78cff; color: #efe3ff; }
    .dff-fi-acts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
    .dff-fi-btn.full { grid-column: 1 / -1; justify-content: center; }
    #dff-fi-sheet {
      position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 36;
      width: min(390px, calc(100vw - 24px)); max-height: min(76dvh, 520px); overflow-y: auto;
      padding: 12px 14px; border-radius: 8px;
      background: linear-gradient(180deg, rgba(24, 19, 14, 0.97) 0%, rgba(14, 11, 9, 0.98) 100%);
      border: 1px solid rgba(206, 166, 86, 0.72); box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65);
      color: #f0e4cd; font-family: Georgia, 'Times New Roman', serif;
      display: none; flex-direction: column; gap: 8px; pointer-events: auto;
      contain: layout style; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
    }
    #dff-fi-sheet.on { display: flex; }
    .dff-fis-hdr { display: flex; align-items: center; justify-content: space-between; gap: 8px; border-bottom: 1px solid rgba(206, 166, 86, 0.32); padding-bottom: 6px; }
    .dff-fis-title { font-size: 15px; font-weight: 700; color: #fff1cf; }
    .dff-fis-close { background: rgba(54, 42, 30, 0.9); border: 1px solid rgba(206, 166, 86, 0.55); color: #f6e7c7; border-radius: 4px; padding: 3px 9px; font: 700 12px/1.2 sans-serif; cursor: pointer; }
    .dff-fis-prose { font-size: 12.5px; line-height: 1.45; color: #eadbc0; margin: 0; }
    .dff-fis-sec { font: 700 10.5px/1.2 sans-serif; text-transform: uppercase; letter-spacing: 0.08em; color: #d8b56c; margin-top: 2px; }
    .dff-fis-tags { display: flex; flex-wrap: wrap; gap: 5px; font: 600 11px/1.2 sans-serif; }
    .dff-fis-tag { padding: 2px 7px; border-radius: 99px; background: rgba(206, 166, 86, 0.14); border: 1px solid rgba(206, 166, 86, 0.36); color: #f2e2be; }
    .dff-fis-tag.neg { background: rgba(200, 62, 48, 0.22); border-color: rgba(226, 86, 72, 0.5); color: #ffd4ce; }
    .dff-fis-tag.pos { background: rgba(68, 152, 92, 0.22); border-color: rgba(102, 194, 128, 0.5); color: #d6f7de; }
    .dff-fis-list { margin: 0; padding-left: 16px; font: 400 12px/1.38 sans-serif; color: #e2d4b8; }
    html.dff-menu #dff-fi-sheet { visibility: hidden; }
    .dff-fi-btn {
      min-height: 36px; padding: 5px 8px; border-radius: 5px; cursor: pointer;
      background: rgba(44, 36, 26, 0.92); border: 1px solid rgba(194, 154, 78, 0.45);
      color: #f4e6ca; font: 600 12px/1.2 sans-serif; text-align: left;
      display: flex; align-items: center; gap: 6px; touch-action: manipulation;
    }
    .dff-fi-btn:hover { border-color: #e8c678; background: rgba(66, 52, 34, 0.96); }
    .dff-fi-btn.warn { border-color: rgba(214, 80, 66, 0.6); color: #ffd4ce; }
    .dff-fi-key {
      display: inline-flex; align-items: center; justify-content: center;
      width: 18px; height: 18px; border-radius: 3px; flex: none;
      background: rgba(206, 166, 86, 0.2); border: 1px solid rgba(206, 166, 86, 0.5);
      font: 700 10.5px/1 sans-serif; color: #ffe6a8;
    }
    html.dff-menu:not(.dff-editing) #dff-focus-hud { visibility: hidden; }
    .dff-editing #dff-focus-hud { display: flex !important; visibility: visible !important; }
    @media (pointer: coarse) {
      #dff-focus-hud {
        bottom: calc(92px + env(safe-area-inset-bottom, 0px));
        min-width: 196px; max-width: min(252px, calc(100vw - 24px));
        padding: 7px 9px; gap: 5px;
      }
      .dff-fi-btn { min-height: 34px; justify-content: center; text-align: center; }
      .dff-fi-key { display: none; }
    }
    @media (max-height: 460px) {
      #dff-focus-hud {
        bottom: calc(80px + env(safe-area-inset-bottom, 0px));
        padding: 6px 8px; gap: 4px;
      }
      .dff-fi-btn { min-height: 32px; padding: 4px 7px; }
    }
  `;
  doc.head.appendChild(s);
}

/**
 * Create the Focus-Target quick-interaction HUD.
 * @param {{ onAction: (target: any, action: 'greet'|'antagonize'|'defuse'|'rob'|'threaten'|'bribe'|'inspect'|'supply_mood') => void, doc?: Document }} opts
 */
export function createFocusInteractHud({ onAction, doc = globalThis.document }) {
  let root = /** @type {HTMLElement|null} */ (null);
  let sheetEl = /** @type {HTMLElement|null} */ (null);
  let lastSig = '';
  let currentTarget = /** @type {any} */ (null);

  function mount() {
    if (!doc || root) return;
    ensureStyles(doc);
    root = doc.createElement('aside');
    root.id = 'dff-focus-hud';
    root.setAttribute('aria-live', 'polite');
    root.innerHTML = '<div class="dff-fi-head"><span class="dff-fi-name">Greet HUD</span><span class="dff-fi-badge">Layout</span></div><div class="dff-fi-acts"><button type="button" class="dff-fi-btn">Greet</button><button type="button" class="dff-fi-btn">Antagonize</button></div>';
    const swallow = (/** @type {Event} */ e) => {
      if (doc.documentElement?.classList?.contains('dff-editing')) return;
      e.stopPropagation();
    };
    root.addEventListener('touchstart', swallow, { passive: true });
    root.addEventListener('pointerdown', swallow, { passive: true });
    doc.body.appendChild(root);

    sheetEl = doc.createElement('section');
    sheetEl.id = 'dff-fi-sheet';
    sheetEl.addEventListener('touchstart', swallow, { passive: true });
    sheetEl.addEventListener('pointerdown', swallow, { passive: true });
    doc.body.appendChild(sheetEl);
  }

  function closeSheet() {
    if (sheetEl) sheetEl.className = '';
  }

  /** Render the #8 Dwarf Fortress "Thoughts & Preferences" Inspect Sheet. @param {any} sheet */
  function showInspect(sheet) {
    if (!sheet) { closeSheet(); return; }
    if (!sheetEl) mount();
    if (!sheetEl) return;
    const thoughtsHtml = sheet.thoughts?.length
      ? `<ul class="dff-fis-list">${sheet.thoughts.map((/** @type {any} */ t) => `<li>${t.label} (${t.delta > 0 ? `+${t.delta} stress` : `${t.delta} stress`})</li>`).join('')}</ul>`
      : `<div class="dff-fis-prose" style="opacity:.75">No strong recent thoughts.</div>`;
    const memoriesHtml = sheet.memories?.length
      ? `<div class="dff-fis-sec">Long-Term Memories</div><ul class="dff-fis-list">${sheet.memories.map((/** @type {any} */ mem) => `<li>Day ${mem.day}: ${mem.label}</li>`).join('')}</ul>`
      : '';
    const relsHtml = sheet.relations?.length
      ? `<div class="dff-fis-sec">Relationships</div><div class="dff-fis-tags">${sheet.relations.map((/** @type {any} */ rel) => `<span class="dff-fis-tag ${rel.affinity >= 28 ? 'pos' : rel.affinity <= -28 ? 'neg' : ''}">${rel.otherName}: ${rel.kind} (${rel.affinity})</span>`).join('')}</div>`
      : '';
    const whyHtml = sheet.whyActing
      ? `<div class="dff-fis-sec">Why They Feel & Act This Way</div><div class="dff-fis-prose">${sheet.whyActing}</div>`
      : '';
    const scarsHtml = sheet.wounds?.length
      ? `<div class="dff-fis-sec">Scars & Wounds</div><div class="dff-fis-tags">${sheet.wounds.map((/** @type {any} */ w) => `<span class="dff-fis-tag neg">${w.kind} (${w.weapon})</span>`).join('')}</div>`
      : '';
    const moodHtml = sheet.strangeMood
      ? `<div class="dff-fis-sec">Strange Mood (${sheet.strangeMood.kind})</div><div class="dff-fis-prose">Demands <b>${sheet.strangeMood.materialLabel}</b> (or ${sheet.strangeMood.goldCost}g) before Day ${sheet.strangeMood.deadlineDay}.</div>`
      : '';
    const feudHtml = sheet.feud && !sheet.feud.resolved
      ? `<div class="dff-fis-sec">Blood Feud</div><div class="dff-fis-prose">House ${sheet.feud.family} seeks vengeance for ${sheet.feud.victimName} (${sheet.feud.avengerName}).</div>`
      : '';
    const stressCls = sheet.stress >= 45 ? 'neg' : (sheet.stress <= -20 ? 'pos' : '');
    sheetEl.innerHTML =
      `<div class="dff-fis-hdr"><span class="dff-fis-title">${sheet.name} · House ${sheet.surname}</span><button type="button" class="dff-fis-close">Close</button></div>` +
      `<p class="dff-fis-prose">${sheet.narrative}</p>` +
      whyHtml +
      `<div class="dff-fis-sec">Mood & Personality</div>` +
      `<div class="dff-fis-tags">` +
        `<span class="dff-fis-tag ${stressCls}">${sheet.mood} (Stress ${sheet.stress})</span>` +
        `<span class="dff-fis-tag">Bravery ${sheet.facets.bravery}</span>` +
        `<span class="dff-fis-tag">Wrath ${sheet.facets.wrath}</span>` +
        `<span class="dff-fis-tag">Greed ${sheet.facets.greed}</span>` +
        `<span class="dff-fis-tag">Empathy ${sheet.facets.empathy}</span>` +
        `<span class="dff-fis-tag">Piety ${sheet.facets.piety}</span>` +
      `</div>` +
      `<div class="dff-fis-sec">Recent Thoughts</div>${thoughtsHtml}` +
      memoriesHtml + relsHtml + scarsHtml + moodHtml + feudHtml;
    const closeBtn = sheetEl.querySelector('.dff-fis-close');
    if (closeBtn) closeBtn.addEventListener('click', (e) => { e.stopPropagation(); closeSheet(); });
    sheetEl.className = 'on';
  }

  /**
   * Update the HUD only when the target or witness/grudge state changes.
   * @param {any} target
   * @param {number} [day]
   */
  function update(target, day = 0) {
    currentTarget = target ?? null;
    if (!target) {
      if (lastSig !== '') {
        lastSig = '';
        if (root) root.className = '';
        closeSheet();
      }
      return;
    }
    if (!root) mount();
    if (!root) return;

    const grudge = grudgeOf(target.id);
    const bandaged = isGrudgeBandaged(target.id, day);
    const mind = mindOf(target.id);
    const mood = activeStrangeMood(target.id);
    const sig = `${target.id}|${target.name}|${target.witness ? 1 : 0}|${target.guard ? 1 : 0}|${grudge?.kind ?? ''}|${grudge?.count ?? 0}|${bandaged ? 1 : 0}|${mind?.breakdown ?? ''}|${mood?.kind ?? ''}`;
    if (sig === lastSig) return;
    lastSig = sig;

    root.className = target.witness ? 'on witness' : 'on';
    const badge = target.witness
      ? `<span class="dff-fi-badge witness">WITNESS</span>`
      : mood
        ? `<span class="dff-fi-badge mood">${mood.kind.toUpperCase()} MOOD</span>`
        : mind && mind.breakdown !== 'none'
          ? `<span class="dff-fi-badge grudge">${moodLabelOf(mind.stress, mind.breakdown)}</span>`
          : bandaged
            ? `<span class="dff-fi-badge grudge">Bandaged · Grudge</span>`
            : grudge
              ? `<span class="dff-fi-badge grudge">Wary · Grudge</span>`
              : target.guard
                ? `<span class="dff-fi-badge">Watch</span>`
                : `<span class="dff-fi-badge">Focus</span>`;

    const actions = target.witness
      ? [
        { k: '1', id: 'threaten', label: 'Threaten', warn: true, full: false },
        { k: '2', id: 'bribe', label: 'Bribe', warn: false, full: false },
        { k: '3', id: 'defuse', label: 'Defuse', warn: false, full: false },
        { k: '4', id: 'inspect', label: 'Inspect', warn: false, full: false },
      ]
      : [
        { k: '1', id: 'greet', label: 'Greet', warn: false, full: false },
        { k: '2', id: 'antagonize', label: 'Antagonize', warn: true, full: false },
        { k: '3', id: 'defuse', label: 'Defuse', warn: false, full: false },
        { k: '4', id: 'rob', label: 'Rob', warn: true, full: false },
        ...(mood ? [{ k: '6', id: 'supply_mood', label: `Supply ${mood.materialLabel} (${mood.goldCost}g)`, warn: false, full: true }] : []),
        { k: '5', id: 'inspect', label: 'Thoughts & Traits', warn: false, full: true },
      ];

    root.innerHTML = '';
    const head = doc.createElement('div');
    head.className = 'dff-fi-head';
    const nameEl = doc.createElement('span');
    nameEl.className = 'dff-fi-name';
    nameEl.textContent = target.name || 'Townsperson';
    head.appendChild(nameEl);
    head.insertAdjacentHTML('beforeend', badge);

    const grid = doc.createElement('div');
    grid.className = 'dff-fi-acts';
    for (const a of actions) {
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = `dff-fi-btn${a.warn ? ' warn' : ''}${a.full ? ' full' : ''}`;
      b.innerHTML = `<span class="dff-fi-key">${a.k}</span><span>${a.label}</span>`;
      b.onclick = (e) => {
        e.stopPropagation();
        if (currentTarget) onAction(currentTarget, /** @type {any} */ (a.id));
      };
      grid.appendChild(b);
    }
    root.append(head, grid);
  }

  /** Trigger action by hotkey index (1..6) when a target is currently focused. */
  function triggerKey(/** @type {number} */ num) {
    if (!currentTarget) return false;
    const map = currentTarget.witness
      ? { 1: 'threaten', 2: 'bribe', 3: 'defuse', 4: 'inspect' }
      : { 1: 'greet', 2: 'antagonize', 3: 'defuse', 4: 'rob', 5: 'inspect', 6: 'supply_mood' };
    const act = /** @type {any} */ (map)[num];
    if (!act) return false;
    onAction(currentTarget, act);
    return true;
  }

  function dispose() {
    root?.remove();
    sheetEl?.remove();
    root = null;
    sheetEl = null;
    lastSig = '';
    currentTarget = null;
  }

  if (doc) mount();
  return { update, showInspect, closeSheet, triggerKey, target: () => currentTarget, dispose };
}
