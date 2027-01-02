// @ts-check
// #7 RADIAL QUICK-CAST & POTION WHEEL (Daggerfall Ultimate):
// Hold a thumb button to open a 6-slot radial wheel (Heal, Stamina, Cure, + top 3 Spells)
// with 0.2x tactical slow-motion while open. Release on a slice to cast/drink immediately.
// 48px+ touch zones, clamp() typography, safe-area-inset padding, and strict touch isolation.
import { playGrandStrategyCue } from '../audio/grandStrategyAudio.js';
import { combatHaptic } from '../combat/touchCombat.js';
import { isolateModalInput } from './chronicleEpilogueModal.js';

const STYLE_ID = 'dff-radial-wheel-style';

export const RADIAL_SLOWMO_SCALE = 0.2;

export const DEFAULT_RADIAL_SLOTS = Object.freeze([
  { id: 'heal', label: 'Heal', icon: '✚', kind: 'potion', color: '#b53c3c' },
  { id: 'stamina', label: 'Stamina', icon: '⚡', kind: 'potion', color: '#3b8c4e' },
  { id: 'cure', label: 'Cure', icon: '✦', kind: 'potion', color: '#3a7ca5' },
  { id: 'spell_0', label: 'Spell I', icon: '🔥', kind: 'spell', color: '#b8762c' },
  { id: 'spell_1', label: 'Spell II', icon: '❄', kind: 'spell', color: '#5c6cb8' },
  { id: 'spell_2', label: 'Spell III', icon: '◈', kind: 'spell', color: '#8f4ea8' },
]);

let _wheelOpen = false;
let _slowMoScale = 1.0;

/** Returns current combat time scale (0.2x while radial wheel is open, 1.0x otherwise). */
export const radialWheelTimeScale = () => (_wheelOpen ? _slowMoScale : 1.0);
export const isRadialWheelOpen = () => _wheelOpen;

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .dff-wheel-backdrop {
      position: fixed; inset: 0; z-index: 9580;
      display: flex; align-items: center; justify-content: center;
      padding: max(12px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left));
      background: rgba(6, 8, 12, 0.52); backdrop-filter: blur(2px);
      touch-action: none;
    }
    .dff-wheel-ring {
      position: relative; width: min(296px, 84vw); height: min(296px, 84vw);
      border-radius: 50%; background: radial-gradient(circle, rgba(24,19,14,0.92) 34%, rgba(16,13,10,0.96) 100%);
      border: 2px solid #c9a24a; box-shadow: 0 12px 40px rgba(0, 0, 0, 0.75);
    }
    .dff-wheel-center {
      position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
      width: 82px; height: 82px; border-radius: 50%;
      background: #17130f; border: 1px solid rgba(201, 162, 74, 0.65);
      color: #f3e4c3; font: 700 clamp(11px, 2.8vw, 12.5px)/1.2 Georgia, serif;
      display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
    }
    .dff-wheel-slot {
      position: absolute; left: 50%; top: 50%;
      width: 72px; height: 72px; margin: -36px 0 0 -36px; border-radius: 50%;
      border: 2px solid rgba(214, 177, 100, 0.65); background: #261f17; color: #fff4db;
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
      font: 700 clamp(10.5px, 2.6vw, 12px)/1.1 Georgia, serif; cursor: pointer; touch-action: manipulation;
    }
    .dff-wheel-slot.active, .dff-wheel-slot:active { transform: var(--pos) scale(1.1); border-color: #fff0c2; box-shadow: 0 0 14px rgba(230, 194, 115, 0.65); }
  `;
  document.head.appendChild(style);
}

/**
 * Opens the 6-slot Radial Quick-Cast & Potion Wheel and activates 0.2x tactical slow-motion.
 */
export function openRadialQuickCastWheel({ slots = DEFAULT_RADIAL_SLOTS, onSelect = null, onClose = null } = {}) {
  _wheelOpen = true;
  _slowMoScale = RADIAL_SLOWMO_SCALE;
  combatHaptic(10);

  if (typeof document === 'undefined') {
    return {
      select: (/** @type {string} */ id) => {
        const picked = slots.find((s) => s.id === id) ?? null;
        _wheelOpen = false; _slowMoScale = 1.0;
        if (picked) onSelect?.(picked);
        onClose?.();
        return picked;
      },
      close: () => { _wheelOpen = false; _slowMoScale = 1.0; onClose?.(); },
    };
  }

  ensureStyles();
  const backdrop = document.createElement('div');
  backdrop.className = 'dff-wheel-backdrop';
  isolateModalInput(backdrop);

  const ring = document.createElement('div');
  ring.className = 'dff-wheel-ring';

  const center = document.createElement('div');
  center.className = 'dff-wheel-center';
  center.innerHTML = '<span>0.2x</span><span style="font-size:10px;color:#cbb997">Cancel</span>';

  const close = () => {
    _wheelOpen = false;
    _slowMoScale = 1.0;
    backdrop.remove();
    onClose?.();
  };
  center.addEventListener('click', close);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });

  const radius = 98;
  slots.slice(0, 6).forEach((slot, idx) => {
    const angle = (-Math.PI / 2) + (idx * Math.PI * 2) / Math.min(6, slots.length);
    const x = Math.round(Math.cos(angle) * radius);
    const y = Math.round(Math.sin(angle) * radius);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dff-wheel-slot';
    btn.style.setProperty('--pos', `translate(${x}px, ${y}px)`);
    btn.style.transform = `translate(${x}px, ${y}px)`;
    btn.style.background = slot.color || '#261f17';
    btn.innerHTML = `<span style="font-size:18px">${slot.icon}</span><span>${slot.label}</span>`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      playGrandStrategyCue('waxSeal');
      combatHaptic(16);
      close();
      onSelect?.(slot);
    });
    ring.appendChild(btn);
  });

  ring.appendChild(center);
  backdrop.appendChild(ring);
  document.body.appendChild(backdrop);
  return { close, select: (/** @type {string} */ id) => { const p = slots.find((s) => s.id === id); close(); if (p) onSelect?.(p); return p; } };
}
