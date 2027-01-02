// @ts-check
// CK3 REALM COLLAPSIBLE DRAWER UI (Daggerfall Ultimate):
// Android-friendly collapsible drawer with 48px+ touch targets exposing all 6 CK3 systems:
//   1) Lifestyles & Perks (5 tracks, XP bars, Golden Obligations / Meritocracy / Truth is Relative)
//   2) Feudal Vassal Contracts & Crown Authority (Level 1-4, tax/levy sliders, clauses, Hook vs Tyranny)
//   3) Men-at-Arms Counters, Knights & Duels (Pikemen/Heavy Cav/Archers/Siege, Prowess Knights, 3D Duel)
//   4) Activities & Travel (Feast, Hunt, Tournament with travel & duration progress)
//   5) Dungeon & Prisoners (Ransom, Release for Hook, Recruit, Execute)
//   6) Dynasty Renown & Legacies (4 permanent multi-generational legacy tracks)
// Zero per-frame timers: re-renders only on user tap for 30 FPS Android stability.
import { playGrandStrategyCue } from '../audio/grandStrategyAudio.js';
import { ACTIVITY_DATA, startActivity } from '../systems/realmSim/activities.js';
import { CROWN_AUTHORITY_LEVELS, contractClausesOf, crownAuthorityOf, modifyVassalContract, setCrownAuthority, tyrannyOf, vassalContractsOf } from '../systems/realmSim/contracts.js';
import { processCrossSystemCascades } from '../systems/realmSim/eventBus.js';
import { LEGACY_TRACKS, ensureDynastyLegacy, unlockDynastyLegacy } from '../systems/realmSim/legacies.js';
import { LIFESTYLE_TRACKS, PERK_COST_XP, chooseLifestyle, claimLiegeTitle, ensureLifestyle, fabricateHook, hasPerk, unlockPerk, useGoldenObligations } from '../systems/realmSim/lifestyles.js';
import { MAA_DATA, challengeKnightDuel, disbandMaa, ensureKnights, ensureMaa, knightProwess, recruitMaa } from '../systems/realmSim/maaKnights.js';
import { executePrisoner, listPrisoners, ransomPrisoner, recruitPrisoner, releaseForHook } from '../systems/realmSim/prisoners.js';
import {
  OUTLAW_DATA,
  applyDisguiseOrBribe,
  goLawless,
  negotiateRoyalPardon,
  outlawCampModifiers,
  outlawGuardHostility,
  outlawOf,
  raidProvince,
  raidTradeRoute,
  relocateOutlawCamp,
  seizeHoldingBanditRealm,
  takeUnderworldContract,
  upgradeOutlawCamp,
} from '../systems/realmSim/outlaw.js';
import { ensureTrade } from '../systems/realmSim/trade.js';
import { isolateModalInput } from './chronicleEpilogueModal.js';

const STYLE_ID = 'dff-ck3-drawer-style';

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .dff-ck3-backdrop {
      position: fixed; inset: 0; z-index: 9560;
      display: flex; align-items: flex-end; justify-content: center;
      padding: max(8px, env(safe-area-inset-top)) max(8px, env(safe-area-inset-right)) max(8px, env(safe-area-inset-bottom)) max(8px, env(safe-area-inset-left));
      background: rgba(6, 7, 11, 0.8); backdrop-filter: blur(4px);
      touch-action: manipulation;
    }
    .dff-ck3-drawer {
      width: min(820px, 100%); max-height: min(90dvh, 740px);
      overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain;
      background: #16120e; border: 2px solid #c29a4b; border-radius: 12px 12px 8px 8px;
      color: #f0e4cd; font-family: Georgia, 'Times New Roman', serif;
      padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; box-sizing: border-box;
    }
    .dff-ck3-drawer.collapsed { max-height: 76px; overflow: hidden; }
    .dff-ck3-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
    .dff-ck3-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
    .dff-ck3-btn {
      min-height: 48px; min-width: 48px; padding: 8px 12px; border-radius: 6px; cursor: pointer;
      border: 1px solid #8a6c34; background: #292118; color: #f4e6ca;
      font: 600 clamp(12px, 3vw, 13.5px)/1.2 Georgia, serif; touch-action: manipulation;
    }
    .dff-ck3-btn.active, .dff-ck3-btn.primary { background: #7b5a21; border-color: #e6c273; color: #fff; }
    .dff-ck3-btn.danger { background: #5a1f1a; border-color: #d6655a; color: #ffe8e5; }
    .dff-ck3-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 8px; }
    .dff-ck3-card {
      padding: 10px 12px; border-radius: 7px; background: #211c16;
      border: 1px solid rgba(194, 154, 75, 0.36); display: flex; flex-direction: column; gap: 6px;
    }
    .dff-ck3-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; }
    .dff-ck3-bar { height: 8px; border-radius: 4px; background: #0e0c09; overflow: hidden; }
    .dff-ck3-fill { height: 100%; background: linear-gradient(90deg, #9f7932, #e6c273); }
    .dff-ck3-toast { padding: 7px 10px; border-radius: 6px; background: rgba(123, 90, 33, 0.35); border: 1px solid #c29a4b; color: #fff1cf; font-size: 12.5px; }
    .dff-ck3-slider { width: 100%; height: 44px; accent-color: #e0b03a; touch-action: pan-y; }
    .dff-ck3-sub { font: 500 12px/1.35 sans-serif; color: #c7b590; }
  `;
  document.head.appendChild(style);
}

/**
 * Opens the collapsible Android-friendly CK3 Realm Drawer covering all 6 CK3 systems.
 * @param {import('../systems/realmSim/types.d.ts').RealmState} s
 * @param {number} region
 * @param {{ playerId?: string, regionName?: (r: number) => string, initialTab?: 'lifestyles'|'contracts'|'maa'|'activities'|'dungeon'|'legacies'|'outlaw', goldPort?: { payGold?: (n: number) => boolean, giveGold?: (n: number) => void }|null, onDuel?: (() => boolean)|null, onChanged?: (() => void)|null }} [opts]
 */
export function openCk3RealmDrawer(s, region, { playerId = 'P:0', regionName = (r) => `Region ${r}`, initialTab = 'lifestyles', goldPort = null, onDuel = null, onChanged = null } = {}) {
  if (typeof document === 'undefined' || !s) return { close: () => {} };
  ensureStyles();

  let tab = /** @type {'lifestyles'|'contracts'|'maa'|'activities'|'dungeon'|'legacies'|'outlaw'} */ (initialTab);
  let collapsed = false;
  let toast = '';

  const backdrop = document.createElement('div');
  backdrop.className = 'dff-ck3-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  isolateModalInput(backdrop);

  const drawer = document.createElement('div');
  drawer.className = 'dff-ck3-drawer';
  backdrop.appendChild(drawer);

  const close = () => { backdrop.remove(); };
  const fire = (/** @type {import('../systems/realmSim/types.d.ts').Event[]} */ evs) => {
    if (evs.length) processCrossSystemCascades(s, evs);
    onChanged?.();
  };

  function houseIdForPlayer() {
    const h = Object.values(s.houses ?? {}).find((x) => x.region === region) ?? Object.values(s.houses ?? {})[0];
    return h?.id ?? `h${region}`;
  }

  function render() {
    drawer.className = `dff-ck3-drawer${collapsed ? ' collapsed' : ''}`;
    drawer.innerHTML = '';

    const head = document.createElement('div');
    head.className = 'dff-ck3-head';
    head.innerHTML = `<h2 style="margin:0;font-size:17px;color:#fff4db">♛ CK3 Realm — ${regionName(region)}</h2>`;
    const headBtns = document.createElement('div');
    headBtns.className = 'dff-ck3-tabs';

    const btnFold = document.createElement('button');
    btnFold.type = 'button';
    btnFold.className = 'dff-ck3-btn';
    btnFold.textContent = collapsed ? 'Expand ▲' : 'Collapse ▼';
    btnFold.onclick = () => { playGrandStrategyCue('waxSeal'); collapsed = !collapsed; render(); };

    const btnClose = document.createElement('button');
    btnClose.type = 'button';
    btnClose.className = 'dff-ck3-btn danger';
    btnClose.textContent = 'Close';
    btnClose.onclick = () => { playGrandStrategyCue('waxSeal'); close(); };

    headBtns.append(btnFold, btnClose);
    head.appendChild(headBtns);
    drawer.appendChild(head);
    if (collapsed) return;

    const tabs = document.createElement('div');
    tabs.className = 'dff-ck3-tabs';
    for (const [id, label] of /** @type {const} */ ([
      ['lifestyles', 'Lifestyles'],
      ['contracts', 'Contracts'],
      ['maa', 'MaA & Knights'],
      ['activities', 'Activities'],
      ['dungeon', 'Dungeon'],
      ['legacies', 'Legacies'],
      ['outlaw', '☠ Outlaw'],
    ])) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `dff-ck3-btn${tab === id ? ' active' : ''}`;
      b.textContent = label;
      b.onclick = () => { playGrandStrategyCue('waxSeal'); tab = id; toast = ''; render(); };
      tabs.appendChild(b);
    }
    drawer.appendChild(tabs);

    if (toast) {
      const tEl = document.createElement('div');
      tEl.className = 'dff-ck3-toast';
      tEl.textContent = toast;
      drawer.appendChild(tEl);
    }

    // ---- 1. LIFESTYLES & PERKS ----
    if (tab === 'lifestyles') {
      const lf = ensureLifestyle(s, playerId);
      const focusRow = document.createElement('div');
      focusRow.className = 'dff-ck3-tabs';
      for (const tr of LIFESTYLE_TRACKS) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `dff-ck3-btn${lf.focus === tr.id ? ' primary' : ''}`;
        b.textContent = `${tr.name} (${Math.floor(lf.xp[tr.id] ?? 0)} XP)`;
        b.onclick = () => {
          const evs = /** @type {any[]} */ ([]);
          chooseLifestyle(s, playerId, tr.id, evs);
          fire(evs);
          toast = `Active Lifestyle focus set to ${tr.name}.`;
          render();
        };
        focusRow.appendChild(b);
      }
      drawer.appendChild(focusRow);

      const activeTrack = LIFESTYLE_TRACKS.find((x) => x.id === lf.focus) ?? LIFESTYLE_TRACKS[0];
      const grid = document.createElement('div');
      grid.className = 'dff-ck3-grid';
      for (const perk of activeTrack.perks) {
        const owned = hasPerk(s, playerId, perk.id);
        const card = document.createElement('div');
        card.className = 'dff-ck3-card';
        card.innerHTML = `<b>Tier ${perk.tier}: ${perk.name}${owned ? ' ✓' : ''}</b><div class="dff-ck3-sub">${perk.effect}</div>`;
        if (!owned) {
          const u = document.createElement('button');
          u.type = 'button';
          u.className = 'dff-ck3-btn primary';
          u.textContent = `Unlock (${PERK_COST_XP} XP)`;
          u.onclick = () => {
            const evs = /** @type {any[]} */ ([]);
            const res = unlockPerk(s, playerId, perk.id, evs);
            fire(evs);
            toast = res.ok ? `Unlocked ${perk.name}!` : (res.reason ?? 'Cannot unlock.');
            render();
          };
          card.appendChild(u);
        }
        grid.appendChild(card);
      }
      drawer.appendChild(grid);

      // Perk Actions Strip
      const acts = document.createElement('div');
      acts.className = 'dff-ck3-tabs';
      const firstHook = (s.hooks ?? []).find((h) => h.by === playerId);
      const bGold = document.createElement('button');
      bGold.type = 'button';
      bGold.className = 'dff-ck3-btn';
      bGold.textContent = 'Golden Obligations (Cash Hook)';
      bGold.onclick = () => {
        const evs = /** @type {any[]} */ ([]);
        const res = firstHook ? useGoldenObligations(s, playerId, firstHook.on, evs, goldPort) : { ok: false, gold: 0, reason: 'No active Hook to cash in.' };
        fire(evs);
        toast = res.ok ? `Collected ${res.gold} gold via Golden Obligations!` : (res.reason ?? 'Unavailable.');
        render();
      };
      const bMerit = document.createElement('button');
      bMerit.type = 'button';
      bMerit.className = 'dff-ck3-btn';
      bMerit.textContent = 'Meritocracy (Claim Liege Title)';
      bMerit.onclick = () => {
        const evs = /** @type {any[]} */ ([]);
        const res = claimLiegeTitle(s, playerId, evs);
        fire(evs);
        toast = res.ok ? `Pressed Meritocracy claim on ${res.titleId}!` : (res.reason ?? 'Unavailable.');
        render();
      };
      const targetNoble = Object.values(s.chars).find((c) => !c.died && c.region === region);
      const bFab = document.createElement('button');
      bFab.type = 'button';
      bFab.className = 'dff-ck3-btn';
      bFab.textContent = 'Truth is Relative (Fabricate Hook)';
      bFab.onclick = () => {
        const evs = /** @type {any[]} */ ([]);
        const res = targetNoble ? fabricateHook(s, playerId, targetNoble.id, evs) : { ok: false, reason: 'No noble nearby.' };
        fire(evs);
        toast = res.ok ? `Fabricated Hook on ${targetNoble?.name ?? targetNoble?.id}!` : (res.reason ?? 'Unavailable.');
        render();
      };
      acts.append(bGold, bMerit, bFab);
      drawer.appendChild(acts);
    }

    // ---- 2. CONTRACTS & CROWN AUTHORITY ----
    else if (tab === 'contracts') {
      const ca = crownAuthorityOf(s, playerId);
      const tyr = tyrannyOf(s, playerId);
      const caCard = document.createElement('div');
      caCard.className = 'dff-ck3-card';
      caCard.innerHTML = `<div class="dff-ck3-row"><b>Crown Authority Lv.${ca}: ${/** @type {any} */ (CROWN_AUTHORITY_LEVELS)[ca].name}</b><span class="dff-ck3-sub">Tyranny: ${tyr}</span></div>`;
      const caBtns = document.createElement('div');
      caBtns.className = 'dff-ck3-tabs';
      for (let lvl = 1; lvl <= 4; lvl++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `dff-ck3-btn${ca === lvl ? ' primary' : ''}`;
        b.textContent = `Lv.${lvl}`;
        b.onclick = () => {
          const evs = /** @type {any[]} */ ([]);
          const res = setCrownAuthority(s, playerId, lvl, evs);
          fire(evs);
          toast = res.ok ? `Crown Authority set to Lv.${lvl}.` : (res.reason ?? '');
          render();
        };
        caBtns.appendChild(b);
      }
      caCard.appendChild(caBtns);
      drawer.appendChild(caCard);

      const contracts = vassalContractsOf(s, playerId, region).slice(0, 6);
      const grid = document.createElement('div');
      grid.className = 'dff-ck3-grid';
      if (!contracts.length) {
        const empty = document.createElement('div');
        empty.className = 'dff-ck3-sub';
        empty.textContent = 'No direct vassal contracts in this region yet.';
        drawer.appendChild(empty);
      } else {
        for (const title of contracts) {
          const clauses = contractClausesOf(title);
          const vassal = title.holder ? s.chars[title.holder] : null;
          const hasHook = Boolean((s.hooks ?? []).some((h) => h.by === playerId && h.on === title.holder));
          const card = document.createElement('div');
          card.className = 'dff-ck3-card';
          card.innerHTML = `<b>${title.id} — ${vassal?.name ?? title.holder}</b><div class="dff-ck3-sub">Tax ${Math.round(title.contract.tax * 100)}% · Levy ${Math.round(title.contract.levy * 100)}%${hasHook ? ' · Hook Ready' : ''}</div>`;

          const taxRange = document.createElement('input');
          taxRange.type = 'range'; taxRange.min = '0'; taxRange.max = '50'; taxRange.step = '5';
          taxRange.value = String(Math.round(title.contract.tax * 100));
          taxRange.className = 'dff-ck3-slider';
          taxRange.setAttribute('aria-label', 'Tax rate');

          const levyRange = document.createElement('input');
          levyRange.type = 'range'; levyRange.min = '0'; levyRange.max = '75'; levyRange.step = '5';
          levyRange.value = String(Math.round(title.contract.levy * 100));
          levyRange.className = 'dff-ck3-slider';
          levyRange.setAttribute('aria-label', 'Levy rate');

          let councilRights = clauses.councilRights;
          let titleProtection = clauses.titleProtection;
          const cRow = document.createElement('div');
          cRow.className = 'dff-ck3-tabs';
          const bCr = document.createElement('button');
          bCr.type = 'button'; bCr.className = `dff-ck3-btn${councilRights ? ' active' : ''}`;
          bCr.textContent = `Council Rights: ${councilRights ? 'Yes' : 'No'}`;
          bCr.onclick = () => { councilRights = !councilRights; bCr.textContent = `Council Rights: ${councilRights ? 'Yes' : 'No'}`; bCr.className = `dff-ck3-btn${councilRights ? ' active' : ''}`; };

          const bTp = document.createElement('button');
          bTp.type = 'button'; bTp.className = `dff-ck3-btn${titleProtection ? ' active' : ''}`;
          bTp.textContent = `Title Protection: ${titleProtection ? 'Yes' : 'No'}`;
          bTp.onclick = () => { titleProtection = !titleProtection; bTp.textContent = `Title Protection: ${titleProtection ? 'Yes' : 'No'}`; bTp.className = `dff-ck3-btn${titleProtection ? ' active' : ''}`; };

          const bApply = document.createElement('button');
          bApply.type = 'button'; bApply.className = 'dff-ck3-btn primary';
          bApply.textContent = hasHook ? 'Modify (Spend Hook)' : 'Modify (Take Tyranny)';
          bApply.onclick = () => {
            const evs = /** @type {any[]} */ ([]);
            const res = modifyVassalContract(s, playerId, title.id, {
              tax: Number(taxRange.value) / 100,
              levy: Number(levyRange.value) / 100,
              councilRights,
              titleProtection,
            }, { useHook: hasHook }, evs);
            fire(evs);
            toast = res.ok
              ? (res.spentHook ? `Contract updated using Hook.` : res.tyrannyAdded ? `Contract updated (+${res.tyrannyAdded} Tyranny).` : 'Contract updated.')
              : (res.reason ?? '');
            render();
          };
          cRow.append(bCr, bTp, bApply);
          card.append(taxRange, levyRange, cRow);
          grid.appendChild(card);
        }
        drawer.appendChild(grid);
      }
    }

    // ---- 3. MEN-AT-ARMS, KNIGHTS & DUELS ----
    else if (tab === 'maa') {
      const regs = ensureMaa(s, playerId);
      const hireRow = document.createElement('div');
      hireRow.className = 'dff-ck3-tabs';
      for (const spec of MAA_DATA.regiments) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'dff-ck3-btn';
        const ctr = spec.counters.length ? ` (Counters ${spec.counters.join(',')})` : ' (Siege)';
        b.textContent = `+ ${spec.name}${ctr}`;
        b.onclick = () => {
          const evs = /** @type {any[]} */ ([]);
          const res = recruitMaa(s, playerId, spec.id, evs, goldPort);
          fire(evs);
          toast = res.ok ? `Recruited ${spec.name}!` : (res.reason ?? '');
          render();
        };
        hireRow.appendChild(b);
      }
      drawer.appendChild(hireRow);

      const grid = document.createElement('div');
      grid.className = 'dff-ck3-grid';
      for (const r of regs) {
        const card = document.createElement('div');
        card.className = 'dff-ck3-card';
        card.innerHTML = `<b>${r.name}</b><div class="dff-ck3-sub">${r.size}/${r.maxSize} soldiers</div>`;
        const bDis = document.createElement('button');
        bDis.type = 'button'; bDis.className = 'dff-ck3-btn danger'; bDis.textContent = 'Disband';
        bDis.onclick = () => { disbandMaa(s, playerId, r.id); onChanged?.(); toast = `Disbanded ${r.name}.`; render(); };
        card.appendChild(bDis);
        grid.appendChild(card);
      }
      const knights = ensureKnights(s, playerId);
      for (const k of knights) {
        const p = knightProwess(s, playerId, k);
        const card = document.createElement('div');
        card.className = 'dff-ck3-card';
        card.innerHTML = `<b>⚔ ${k.name}</b><div class="dff-ck3-sub">Prowess ${p} · Kills ${k.kills}${k.capturedBy ? ' · Captured' : ''}</div>`;
        const bDuel = document.createElement('button');
        bDuel.type = 'button'; bDuel.className = 'dff-ck3-btn primary'; bDuel.textContent = 'Challenge to 3D Duel';
        bDuel.onclick = () => {
          const evs = /** @type {any[]} */ ([]);
          const res = challengeKnightDuel(s, playerId, playerId, k.id, { region, headless: false }, evs);
          fire(evs);
          if (res.ok && onDuel?.()) { close(); return; }
          toast = res.ok ? `3D Duel issued against ${k.name} (Prowess ${p})!` : (res.reason ?? '');
          render();
        };
        card.appendChild(bDuel);
        grid.appendChild(card);
      }
      drawer.appendChild(grid);
    }

    // ---- 7. LAWLESS / OUTLAW CAMP ----
    else if (tab === 'outlaw') {
      const oc = outlawOf(s, playerId);
      if (!oc || !oc.active) {
        const card = document.createElement('div');
        card.className = 'dff-ck3-card';
        card.innerHTML = `<b>☠ Go Lawless — Found a Mobile Outlaw Camp</b><div class="dff-ck3-sub">Renounce feudal titles or start as a Landless Outlaw in ${regionName(region)}. Raid Trade Routes, take Thieves Guild / Dark Brotherhood contracts, upgrade your hidden camp, or seize a weak holding as a Bandit Realm.</div>`;
        const bGo = document.createElement('button');
        bGo.type = 'button'; bGo.className = 'dff-ck3-btn danger'; bGo.textContent = '☠ Go Lawless (Found Outlaw Camp)';
        bGo.onclick = () => {
          const evs = /** @type {any[]} */ ([]);
          goLawless(s, playerId, { reason: 'renounce', region, campName: `Outlaw Camp (${regionName(region)})` }, evs);
          fire(evs);
          toast = `You are now a Landless Outlaw in ${regionName(region)}!`;
          render();
        };
        card.appendChild(bGo);
        drawer.appendChild(card);
      } else {
        const mods = outlawCampModifiers(s, playerId);
        const guard = outlawGuardHostility(s, playerId, oc.region);
        const headCard = document.createElement('div');
        headCard.className = 'dff-ck3-card';
        headCard.innerHTML =
          `<div class="dff-ck3-row"><b>☠ ${oc.campName} — ${regionName(oc.region)}</b><b>Camp Gold: ${oc.gold}g</b></div>` +
          `<div class="dff-ck3-sub">Infamy ${guard.infamy}/100 · Bounty ${guard.bounty}g · 3D Guards: ${guard.hostile ? 'HOSTILE' : guard.masked ? 'Disguised/Bribed' : 'Calm'} · Loot x${mods.lootMult.toFixed(2)} · Stealth ${mods.stealth}</div>`;

        const quickRow = document.createElement('div');
        quickRow.className = 'dff-ck3-tabs';
        const bReloc = document.createElement('button');
        bReloc.type = 'button'; bReloc.className = 'dff-ck3-btn'; bReloc.textContent = `Relocate to ${regionName(region)}`;
        bReloc.onclick = () => {
          const evs = /** @type {any[]} */ ([]);
          const r = relocateOutlawCamp(s, playerId, region, evs);
          fire(evs);
          toast = r.ok ? `Relocated camp to ${regionName(region)}.` : (r.reason ?? '');
          render();
        };
        const bDisg = document.createElement('button');
        bDisg.type = 'button'; bDisg.className = 'dff-ck3-btn'; bDisg.textContent = 'Disguise (30g)';
        bDisg.onclick = () => { const e = /** @type {any[]} */ ([]); const r = applyDisguiseOrBribe(s, playerId, oc.region, 'disguise', e); fire(e); toast = r.ok ? 'Disguise active for 15 days.' : (r.reason ?? ''); render(); };
        const bBribe = document.createElement('button');
        bBribe.type = 'button'; bBribe.className = 'dff-ck3-btn'; bBribe.textContent = `Bribe Watch (${OUTLAW_DATA.bribeBaseGold}g)`;
        bBribe.onclick = () => { const e = /** @type {any[]} */ ([]); const r = applyDisguiseOrBribe(s, playerId, oc.region, 'bribe', e); fire(e); toast = r.ok ? 'Town watch bribed for 15 days.' : (r.reason ?? ''); render(); };
        const bRaidProv = document.createElement('button');
        bRaidProv.type = 'button'; bRaidProv.className = 'dff-ck3-btn danger'; bRaidProv.textContent = `Raid ${regionName(oc.region)}`;
        bRaidProv.onclick = () => { const e = /** @type {any[]} */ ([]); const r = raidProvince(s, playerId, oc.region, e); fire(e); toast = r.ok ? `Raided ${regionName(oc.region)} for ${r.gold}g!` : (r.reason ?? ''); render(); };
        const tr = ensureTrade(s);
        const route = tr.routes.find((x) => x.from === oc.region || x.to === oc.region) ?? tr.routes[0];
        const bRaidTrade = document.createElement('button');
        bRaidTrade.type = 'button'; bRaidTrade.className = 'dff-ck3-btn danger'; bRaidTrade.textContent = route ? `Raid Trade (${route.id})` : 'Raid Trade Route';
        bRaidTrade.onclick = () => { const e = /** @type {any[]} */ ([]); const r = raidTradeRoute(s, playerId, route?.id ?? '', e); fire(e); toast = r.ok ? `Plundered trade route for ${r.gold}g!` : (r.reason ?? ''); render(); };
        quickRow.append(bReloc, bDisg, bBribe, bRaidProv, bRaidTrade);
        headCard.appendChild(quickRow);
        drawer.appendChild(headCard);

        // Camp Upgrades
        const upGrid = document.createElement('div');
        upGrid.className = 'dff-ck3-grid';
        for (const u of OUTLAW_DATA.upgrades) {
          const lvl = oc.upgrades[u.id] ?? 0;
          const nextCost = Math.round(u.cost * (1 + lvl * 0.5));
          const card = document.createElement('div');
          card.className = 'dff-ck3-card';
          card.innerHTML = `<b>${u.name} (Lv.${lvl}/${u.maxLevel})</b><div class="dff-ck3-sub">${u.effect}</div>`;
          if (lvl < u.maxLevel) {
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'dff-ck3-btn primary'; b.textContent = `Build (${nextCost}g)`;
            b.onclick = () => { const e = /** @type {any[]} */ ([]); const r = upgradeOutlawCamp(s, playerId, u.id, e); fire(e); toast = r.ok ? `Upgraded ${u.name} to Lv.${r.level}!` : (r.reason ?? ''); render(); };
            card.appendChild(b);
          }
          upGrid.appendChild(card);
        }
        drawer.appendChild(upGrid);

        // Underworld Contracts
        const cRow = document.createElement('div');
        cRow.className = 'dff-ck3-tabs';
        for (const c of OUTLAW_DATA.contracts) {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'dff-ck3-btn';
          b.textContent = `${c.patron}: ${c.name} (+${c.rewardGold}g)`;
          b.onclick = () => { const e = /** @type {any[]} */ ([]); const r = takeUnderworldContract(s, playerId, /** @type {any} */ (c.id), oc.region, {}, e); fire(e); toast = r.ok ? `Completed ${c.name} (+${r.gold}g)!` : (r.reason ?? ''); render(); };
          cRow.appendChild(b);
        }
        drawer.appendChild(cRow);

        // Endgame Actions: Seize Holding -> Bandit Realm OR Royal Pardon
        const endRow = document.createElement('div');
        endRow.className = 'dff-ck3-tabs';
        const bSeize = document.createElement('button');
        bSeize.type = 'button'; bSeize.className = 'dff-ck3-btn danger'; bSeize.textContent = `Seize ${regionName(oc.region)} (Bandit Realm)`;
        bSeize.onclick = () => { const e = /** @type {any[]} */ ([]); const r = seizeHoldingBanditRealm(s, playerId, oc.region, e); fire(e); toast = r.ok ? `Seized ${r.titleId} — Bandit Realm founded!` : (r.reason ?? ''); render(); };
        const bPardon = document.createElement('button');
        bPardon.type = 'button'; bPardon.className = 'dff-ck3-btn primary'; bPardon.textContent = 'Negotiate Royal Pardon (Gold)';
        bPardon.onclick = () => { const e = /** @type {any[]} */ ([]); const r = negotiateRoyalPardon(s, playerId, oc.region, { useHook: false }, e); fire(e); toast = r.ok ? `Royal Pardon granted (-${r.gold}g)!` : (r.reason ?? ''); render(); };
        const bPardonHook = document.createElement('button');
        bPardonHook.type = 'button'; bPardonHook.className = 'dff-ck3-btn'; bPardonHook.textContent = 'Royal Pardon (Strong Hook)';
        bPardonHook.onclick = () => { const e = /** @type {any[]} */ ([]); const r = negotiateRoyalPardon(s, playerId, oc.region, { useHook: true }, e); fire(e); toast = r.ok ? 'Royal Pardon secured via Strong Hook!' : (r.reason ?? ''); render(); };
        endRow.append(bSeize, bPardon, bPardonHook);
        drawer.appendChild(endRow);
      }
    }

    // ---- 4. ACTIVITIES & TRAVEL ----
    else if (tab === 'activities') {
      const grid = document.createElement('div');
      grid.className = 'dff-ck3-grid';
      for (const act of ACTIVITY_DATA.activities) {
        const card = document.createElement('div');
        card.className = 'dff-ck3-card';
        card.innerHTML = `<b>${act.name}</b><div class="dff-ck3-sub">Cost ${act.cost}g · ${act.durationDays}d · -${act.stressRelief} Stress · +${act.opinionBoost} Opinion · +${act.renownGain} Renown</div>`;
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'dff-ck3-btn primary'; b.textContent = `Host ${act.name}`;
        b.onclick = () => {
          const evs = /** @type {any[]} */ ([]);
          const res = startActivity(s, playerId, /** @type {any} */ (act.id), region, { originRegion: region, goldPort }, evs);
          fire(evs);
          toast = res.ok ? `Started ${act.name}!` : (res.reason ?? '');
          render();
        };
        card.appendChild(b);
        grid.appendChild(card);
      }
      drawer.appendChild(grid);

      for (const a of (s.activities ?? []).slice(-4).reverse()) {
        const c = document.createElement('div');
        c.className = 'dff-ck3-card';
        const pct = a.phase === 'travel'
          ? Math.round((a.travelDone / Math.max(1, a.travelTotal)) * 100)
          : Math.round((a.durationDone / Math.max(1, a.durationTotal)) * 100);
        c.innerHTML = `<div class="dff-ck3-row"><b>${a.name} (${a.phase})</b><span class="dff-ck3-sub">${pct}%</span></div><div class="dff-ck3-bar"><div class="dff-ck3-fill" style="width:${pct}%"></div></div>${a.firedEvents.length ? `<div class="dff-ck3-sub">${a.firedEvents.join(' · ')}</div>` : ''}`;
        drawer.appendChild(c);
      }
    }

    // ---- 5. DUNGEON & PRISONERS ----
    else if (tab === 'dungeon') {
      const pris = listPrisoners(s, playerId);
      if (!pris.length) {
        const empty = document.createElement('div');
        empty.className = 'dff-ck3-sub';
        empty.textContent = 'Your dungeon is empty. Capture nobles & knights in battles or duels.';
        drawer.appendChild(empty);
      } else {
        const grid = document.createElement('div');
        grid.className = 'dff-ck3-grid';
        for (const p of pris) {
          const ch = s.chars[p.charId];
          const label = p.name ?? ch?.name ?? p.charId;
          const card = document.createElement('div');
          card.className = 'dff-ck3-card';
          card.innerHTML = `<b>⛓ ${label}</b><div class="dff-ck3-sub">Ransom value: ${p.ransom}g</div>`;
          const row = document.createElement('div');
          row.className = 'dff-ck3-tabs';
          for (const [lbl, cls, fn] of /** @type {const} */ ([
            ['Ransom', 'primary', () => { const e = /** @type {any[]} */ ([]); const r = ransomPrisoner(s, playerId, p.charId, e, goldPort); fire(e); toast = r.ok ? `Ransomed ${label} for ${r.gold}g.` : (r.reason ?? ''); }],
            ['Hook', '', () => { const e = /** @type {any[]} */ ([]); const r = releaseForHook(s, playerId, p.charId, e); fire(e); toast = r.ok ? `Released ${label} for a Strong Hook.` : (r.reason ?? ''); }],
            ['Recruit', '', () => { const e = /** @type {any[]} */ ([]); const r = recruitPrisoner(s, playerId, p.charId, e); fire(e); toast = r.ok ? `Recruited ${label} as a Knight.` : (r.reason ?? ''); }],
            ['Execute', 'danger', () => { const e = /** @type {any[]} */ ([]); const r = executePrisoner(s, playerId, p.charId, e); fire(e); toast = r.ok ? `Executed ${label} (+${r.dreadGain} Dread, +${r.tyrannyGain} Tyranny).` : (r.reason ?? ''); }],
          ])) {
            const b = document.createElement('button');
            b.type = 'button'; b.className = `dff-ck3-btn${cls ? ` ${cls}` : ''}`; b.textContent = lbl;
            b.onclick = () => { fn(); render(); };
            row.appendChild(b);
          }
          card.appendChild(row);
          grid.appendChild(card);
        }
        drawer.appendChild(grid);
      }
    }

    // ---- 6. DYNASTY RENOWN & LEGACIES ----
    else if (tab === 'legacies') {
      const hid = houseIdForPlayer();
      const dl = ensureDynastyLegacy(s, hid);
      const bar = document.createElement('div');
      bar.className = 'dff-ck3-card';
      bar.innerHTML = `<div class="dff-ck3-row"><b>Dynasty House: ${s.houses?.[hid]?.name ?? hid}</b><b>Renown: ${dl.renown}</b></div>`;
      drawer.appendChild(bar);

      const grid = document.createElement('div');
      grid.className = 'dff-ck3-grid';
      for (const tr of LEGACY_TRACKS) {
        const cur = dl.tracks[tr.id] ?? 0;
        const next = tr.tiers.find((t) => t.tier === cur + 1);
        const card = document.createElement('div');
        card.className = 'dff-ck3-card';
        card.innerHTML = `<b>${tr.name} (${cur}/${tr.tiers.length})</b><div class="dff-ck3-sub">${next ? `Next: ${next.name} — ${next.effect}` : 'Legacy track completed.'}</div>`;
        if (next) {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'dff-ck3-btn primary';
          b.textContent = `Unlock Tier ${next.tier} (${next.cost} Renown)`;
          b.onclick = () => {
            const evs = /** @type {any[]} */ ([]);
            const res = unlockDynastyLegacy(s, hid, tr.id, evs);
            fire(evs);
            toast = res.ok ? `Unlocked ${next.name}!` : (res.reason ?? '');
            render();
          };
          card.appendChild(b);
        }
        grid.appendChild(card);
      }
      drawer.appendChild(grid);
    }

    // ---- 7. LAWLESS / OUTLAW CAMP ----
    else if (tab === 'outlaw') {
      const oc = outlawOf(s, playerId);
      if (!oc || !oc.active) {
        const card = document.createElement('div');
        card.className = 'dff-ck3-card';
        card.innerHTML = `<b>☠ Go Lawless — Found a Mobile Outlaw Camp</b><div class="dff-ck3-sub">Renounce feudal titles or start as a Landless Outlaw in ${regionName(region)}. Raid Trade Routes, take Thieves Guild / Dark Brotherhood contracts, upgrade your hidden camp, or seize a weak holding as a Bandit Realm.</div>`;
        const bGo = document.createElement('button');
        bGo.type = 'button'; bGo.className = 'dff-ck3-btn danger'; bGo.textContent = '☠ Go Lawless (Found Outlaw Camp)';
        bGo.onclick = () => {
          const evs = /** @type {any[]} */ ([]);
          goLawless(s, playerId, { reason: 'renounce', region, campName: `Outlaw Camp (${regionName(region)})` }, evs);
          fire(evs);
          toast = `You are now a Landless Outlaw in ${regionName(region)}!`;
          render();
        };
        card.appendChild(bGo);
        drawer.appendChild(card);
      } else {
        const mods = outlawCampModifiers(s, playerId);
        const guard = outlawGuardHostility(s, playerId, oc.region);
        const headCard = document.createElement('div');
        headCard.className = 'dff-ck3-card';
        headCard.innerHTML =
          `<div class="dff-ck3-row"><b>☠ ${oc.campName} — ${regionName(oc.region)}</b><b>Camp Gold: ${oc.gold}g</b></div>` +
          `<div class="dff-ck3-sub">Infamy ${guard.infamy}/100 · Bounty ${guard.bounty}g · 3D Guards: ${guard.hostile ? 'HOSTILE' : guard.masked ? 'Disguised/Bribed' : 'Calm'} · Loot x${mods.lootMult.toFixed(2)} · Stealth ${mods.stealth}</div>`;

        const quickRow = document.createElement('div');
        quickRow.className = 'dff-ck3-tabs';
        const bReloc = document.createElement('button');
        bReloc.type = 'button'; bReloc.className = 'dff-ck3-btn'; bReloc.textContent = `Relocate to ${regionName(region)}`;
        bReloc.onclick = () => {
          const evs = /** @type {any[]} */ ([]);
          const r = relocateOutlawCamp(s, playerId, region, evs);
          fire(evs);
          toast = r.ok ? `Relocated camp to ${regionName(region)}.` : (r.reason ?? '');
          render();
        };
        const bDisg = document.createElement('button');
        bDisg.type = 'button'; bDisg.className = 'dff-ck3-btn'; bDisg.textContent = 'Disguise (30g)';
        bDisg.onclick = () => { const e = /** @type {any[]} */ ([]); const r = applyDisguiseOrBribe(s, playerId, oc.region, 'disguise', e); fire(e); toast = r.ok ? 'Disguise active for 15 days.' : (r.reason ?? ''); render(); };
        const bBribe = document.createElement('button');
        bBribe.type = 'button'; bBribe.className = 'dff-ck3-btn'; bBribe.textContent = `Bribe Watch (${OUTLAW_DATA.bribeBaseGold}g)`;
        bBribe.onclick = () => { const e = /** @type {any[]} */ ([]); const r = applyDisguiseOrBribe(s, playerId, oc.region, 'bribe', e); fire(e); toast = r.ok ? 'Town watch bribed for 15 days.' : (r.reason ?? ''); render(); };
        const bRaidProv = document.createElement('button');
        bRaidProv.type = 'button'; bRaidProv.className = 'dff-ck3-btn danger'; bRaidProv.textContent = `Raid ${regionName(oc.region)}`;
        bRaidProv.onclick = () => { const e = /** @type {any[]} */ ([]); const r = raidProvince(s, playerId, oc.region, e); fire(e); toast = r.ok ? `Raided ${regionName(oc.region)} for ${r.gold}g!` : (r.reason ?? ''); render(); };
        const tr = ensureTrade(s);
        const route = tr.routes.find((x) => x.from === oc.region || x.to === oc.region) ?? tr.routes[0];
        const bRaidTrade = document.createElement('button');
        bRaidTrade.type = 'button'; bRaidTrade.className = 'dff-ck3-btn danger'; bRaidTrade.textContent = route ? `Raid Trade (${route.id})` : 'Raid Trade Route';
        bRaidTrade.onclick = () => { const e = /** @type {any[]} */ ([]); const r = raidTradeRoute(s, playerId, route?.id ?? '', e); fire(e); toast = r.ok ? `Plundered trade route for ${r.gold}g!` : (r.reason ?? ''); render(); };
        quickRow.append(bReloc, bDisg, bBribe, bRaidProv, bRaidTrade);
        headCard.appendChild(quickRow);
        drawer.appendChild(headCard);

        // Camp Upgrades
        const upGrid = document.createElement('div');
        upGrid.className = 'dff-ck3-grid';
        for (const u of OUTLAW_DATA.upgrades) {
          const lvl = oc.upgrades[u.id] ?? 0;
          const nextCost = Math.round(u.cost * (1 + lvl * 0.5));
          const card = document.createElement('div');
          card.className = 'dff-ck3-card';
          card.innerHTML = `<b>${u.name} (Lv.${lvl}/${u.maxLevel})</b><div class="dff-ck3-sub">${u.effect}</div>`;
          if (lvl < u.maxLevel) {
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'dff-ck3-btn primary'; b.textContent = `Build (${nextCost}g)`;
            b.onclick = () => { const e = /** @type {any[]} */ ([]); const r = upgradeOutlawCamp(s, playerId, u.id, e); fire(e); toast = r.ok ? `Upgraded ${u.name} to Lv.${r.level}!` : (r.reason ?? ''); render(); };
            card.appendChild(b);
          }
          upGrid.appendChild(card);
        }
        drawer.appendChild(upGrid);

        // Underworld Contracts
        const cRow = document.createElement('div');
        cRow.className = 'dff-ck3-tabs';
        for (const c of OUTLAW_DATA.contracts) {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'dff-ck3-btn';
          b.textContent = `${c.patron}: ${c.name} (+${c.rewardGold}g)`;
          b.onclick = () => { const e = /** @type {any[]} */ ([]); const r = takeUnderworldContract(s, playerId, /** @type {any} */ (c.id), oc.region, {}, e); fire(e); toast = r.ok ? `Completed ${c.name} (+${r.gold}g)!` : (r.reason ?? ''); render(); };
          cRow.appendChild(b);
        }
        drawer.appendChild(cRow);

        // Endgame Actions: Seize Holding -> Bandit Realm OR Royal Pardon
        const endRow = document.createElement('div');
        endRow.className = 'dff-ck3-tabs';
        const bSeize = document.createElement('button');
        bSeize.type = 'button'; bSeize.className = 'dff-ck3-btn danger'; bSeize.textContent = `Seize ${regionName(oc.region)} (Bandit Realm)`;
        bSeize.onclick = () => { const e = /** @type {any[]} */ ([]); const r = seizeHoldingBanditRealm(s, playerId, oc.region, e); fire(e); toast = r.ok ? `Seized ${r.titleId} — Bandit Realm founded!` : (r.reason ?? ''); render(); };
        const bPardon = document.createElement('button');
        bPardon.type = 'button'; bPardon.className = 'dff-ck3-btn primary'; bPardon.textContent = 'Negotiate Royal Pardon (Gold)';
        bPardon.onclick = () => { const e = /** @type {any[]} */ ([]); const r = negotiateRoyalPardon(s, playerId, oc.region, { useHook: false }, e); fire(e); toast = r.ok ? `Royal Pardon granted (-${r.gold}g)!` : (r.reason ?? ''); render(); };
        const bPardonHook = document.createElement('button');
        bPardonHook.type = 'button'; bPardonHook.className = 'dff-ck3-btn'; bPardonHook.textContent = 'Royal Pardon (Strong Hook)';
        bPardonHook.onclick = () => { const e = /** @type {any[]} */ ([]); const r = negotiateRoyalPardon(s, playerId, oc.region, { useHook: true }, e); fire(e); toast = r.ok ? 'Royal Pardon secured via Strong Hook!' : (r.reason ?? ''); render(); };
        endRow.append(bSeize, bPardon, bPardonHook);
        drawer.appendChild(endRow);
      }
    }
  }

  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
  document.body.appendChild(backdrop);
  render();
  return { close };
}
