// @ts-check
// THROW-ITEMS: PUBG Mobile–inspired hold-to-aim throwing overlay (3D projected parabolic arc,
// surface-aligned landing/target ring, live weight/damage/charge HUD card, and item carousel).
// Zero DOM churn: renders on a single lightweight 2D canvas positioned over the WebGL canvas.

import { t } from '../systems/textManager.js';
import { prefersReducedMotion } from '../systems/hitFlash.js';

const OVERLAY_ID = 'dff-throw-overlay';
const STALE_MS = 150;
const NEAR_W = 0.05;

/** @type {HTMLCanvasElement | null} */
let layer = null;
/** @type {CanvasRenderingContext2D | null} */
let ctx = null;
let lastAsked = 0;
let watch = 0;
let shown = false;

function ensureLayer(game) {
  if (layer?.isConnected) return layer;
  const doc = game?.ownerDocument ?? globalThis.document;
  if (!doc?.createElement || !game?.parentNode) return null;
  layer = /** @type {HTMLCanvasElement | null} */ (doc.getElementById(OVERLAY_ID)) ?? doc.createElement('canvas');
  layer.id = OVERLAY_ID;
  Object.assign(layer.style, {
    position: 'fixed',
    pointerEvents: 'none',
    left: '0px',
    top: '0px',
    display: 'none',
    zIndex: '25',
  });
  game.insertAdjacentElement('afterend', layer);
  ctx = layer.getContext('2d');
  return layer;
}

export function hideThrowOverlay() {
  if (layer && shown) {
    layer.style.display = 'none';
    shown = false;
  }
}

function watchStale() {
  if (watch) return;
  const tick = () => {
    watch = 0;
    if (!shown) return;
    if (performance.now() - lastAsked > STALE_MS) {
      hideThrowOverlay();
      return;
    }
    watch = requestAnimationFrame(tick);
  };
  watch = requestAnimationFrame(tick);
}

function toClip(P, V, p) {
  const vx = V[0] * p[0] + V[4] * p[1] + V[8] * p[2] + V[12];
  const vy = V[1] * p[0] + V[5] * p[1] + V[9] * p[2] + V[13];
  const vz = V[2] * p[0] + V[6] * p[1] + V[10] * p[2] + V[14];
  const vw = V[3] * p[0] + V[7] * p[1] + V[11] * p[2] + V[15];
  return [
    P[0] * vx + P[4] * vy + P[8] * vz + P[12] * vw,
    P[1] * vx + P[5] * vy + P[9] * vz + P[13] * vw,
    P[2] * vx + P[6] * vy + P[10] * vz + P[14] * vw,
    P[3] * vx + P[7] * vy + P[11] * vz + P[15] * vw,
  ];
}

function makeProjector(renderer, w, h) {
  const P = renderer?._proj;
  const V = renderer?._view;
  if (!P || !V || P.length < 16 || V.length < 16) return null;
  const vp = renderer.worldViewportRect ?? { x: 0, y: 0, w: 1, h: 1 };
  const screen = (c) => [
    (vp.x + ((c[0] / c[3]) * 0.5 + 0.5) * vp.w) * w,
    (1 - (vp.y + ((c[1] / c[3]) * 0.5 + 0.5) * vp.h)) * h,
  ];
  return {
    clip: (p) => toClip(P, V, p),
    screen,
    runs(points) {
      const out = [];
      let run = [];
      let prev = null;
      for (let i = 0; i < points.length; i++) {
        const c = toClip(P, V, points[i]);
        if (prev) {
          const a = prev;
          const b = c;
          if (a[3] > NEAR_W && b[3] > NEAR_W) {
            if (!run.length) run.push(screen(a));
            run.push(screen(b));
          } else if (a[3] > NEAR_W || b[3] > NEAR_W) {
            const k = (NEAR_W - a[3]) / (b[3] - a[3]);
            const m = [
              a[0] + (b[0] - a[0]) * k,
              a[1] + (b[1] - a[1]) * k,
              a[2] + (b[2] - a[2]) * k,
              a[3] + (b[3] - a[3]) * k,
            ];
            if (a[3] > NEAR_W) {
              if (!run.length) run.push(screen(a));
              run.push(screen(m));
              out.push(run);
              run = [];
            } else {
              run = [screen(m), screen(b)];
            }
          } else if (run.length) {
            out.push(run);
            run = [];
          }
        }
        prev = c;
      }
      if (run.length > 1) out.push(run);
      return out;
    },
  };
}

function strokeRuns(g, runs, width, colour, dash = null, dashOffset = 0) {
  g.lineWidth = width;
  g.strokeStyle = colour;
  g.setLineDash(dash ?? []);
  g.lineDashOffset = dashOffset;
  for (let r = 0; r < runs.length; r++) {
    const seg = runs[r];
    g.beginPath();
    g.moveTo(seg[0][0], seg[0][1]);
    for (let i = 1; i < seg.length; i++) g.lineTo(seg[i][0], seg[i][1]);
    g.stroke();
  }
  g.setLineDash([]);
  g.lineDashOffset = 0;
}

function surfaceRing(at, n, radius, steps = 28) {
  const nn = n && Number.isFinite(n[0]) && Number.isFinite(n[1]) && Number.isFinite(n[2]) ? n : [0, 1, 0];
  const up = Math.abs(nn[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let ax = up[1] * nn[2] - up[2] * nn[1];
  let ay = up[2] * nn[0] - up[0] * nn[2];
  let az = up[0] * nn[1] - up[1] * nn[0];
  const la = Math.hypot(ax, ay, az) || 1;
  ax /= la;
  ay /= la;
  az /= la;
  const bx = nn[1] * az - nn[2] * ay;
  const by = nn[2] * ax - nn[0] * az;
  const bz = nn[0] * ay - nn[1] * ax;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const ang = (i / steps) * Math.PI * 2;
    const c = Math.cos(ang) * radius;
    const s = Math.sin(ang) * radius;
    pts.push([
      at[0] + ax * c + bx * s + nn[0] * 0.04,
      at[1] + ay * c + by * s + nn[1] * 0.04,
      at[2] + az * c + bz * s + nn[2] * 0.04,
    ]);
  }
  return pts;
}

function roundRectPath(g, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  g.beginPath();
  g.moveTo(x + rad, y);
  g.lineTo(x + w - rad, y);
  g.quadraticCurveTo(x + w, y, x + w, y + rad);
  g.lineTo(x + w, y + h - rad);
  g.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  g.lineTo(x + rad, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - rad);
  g.lineTo(x, y + rad);
  g.quadraticCurveTo(x, y, x + rad, y);
  g.closePath();
}

function truncateText(g, text, maxW) {
  const str = String(text ?? '');
  if (g.measureText(str).width <= maxW) return str;
  let lo = 0;
  let hi = str.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (g.measureText(`${str.slice(0, mid)}…`).width <= maxW) lo = mid;
    else hi = mid - 1;
  }
  return lo > 0 ? `${str.slice(0, lo)}…` : '…';
}

/**
 * Draw the PUBG Mobile–style throwing arc + HUD card for the current frame.
 * @param {{
 *   canvas: HTMLCanvasElement | null,
 *   renderer: any,
 *   arc: { points: number[][], land: number[] | null, normal: number[] | null, hitFoe: any, distance: number } | null,
 *   itemName: string,
 *   stackCount?: number,
 *   prevName?: string | null,
 *   nextName?: string | null,
 *   itemIndex?: number,
 *   itemTotal?: number,
 *   profile: {
 *     kg: number, rawDamage: number, charge: number, fatigueCost: number,
 *     staggerPower: number, fragile: boolean, bottleKind?: string, splashRadius?: number,
 *     isLitTorch: boolean, isToxicBottle?: boolean, isPoisonBottle: boolean, isPotionBottle?: boolean,
 *     weightClass: 'light'|'medium'|'heavy'|'massive'
 *   } | null,
 * }} state
 */
export function drawThrowOverlay(state) {
  const { canvas, renderer, arc, profile } = state ?? {};
  if (!canvas || !profile) {
    hideThrowOverlay();
    return;
  }
  const el = ensureLayer(canvas);
  if (!el || !ctx) return;
  const rect = canvas.getBoundingClientRect();
  if (!(rect.width > 0 && rect.height > 0)) {
    hideThrowOverlay();
    return;
  }
  const dpr = globalThis.devicePixelRatio || 1;
  const W = Math.round(rect.width * dpr);
  const H = Math.round(rect.height * dpr);
  if (el.width !== W || el.height !== H) {
    el.width = W;
    el.height = H;
  }
  Object.assign(el.style, {
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
  });
  if (!shown) {
    el.style.display = 'block';
    shown = true;
  }
  lastAsked = performance.now();
  watchStale();

  const g = ctx;
  g.clearRect(0, 0, W, H);
  g.lineCap = 'round';
  g.lineJoin = 'round';

  const px = dpr;
  const reduced = prefersReducedMotion();
  const nowSec = lastAsked * 0.001;
  const lockedFoe = !!arc?.hitFoe;

  const isBeneficialPotion = profile.bottleKind === 'beneficial';
  const isToxic = !!profile.isToxicBottle;
  const isPoison = !!profile.isPoisonBottle && !profile.arms;
  const isPotion = !!profile.isPotionBottle;
  const splashR = Number.isFinite(profile.splashRadius) && profile.splashRadius > 0 ? profile.splashRadius : 0;

  // Color theme: Beneficial cyan-blue, Toxic/Poison vivid green, Crimson on hostile foe lock, warm gold otherwise
  const accentMain = isBeneficialPotion
    ? 'rgba(84, 206, 255, 0.96)'
    : lockedFoe
      ? 'rgba(255, 76, 62, 0.96)'
      : isToxic || isPoison
        ? 'rgba(92, 236, 112, 0.96)'
        : profile.isLitTorch
          ? 'rgba(255, 148, 56, 0.96)'
          : 'rgba(248, 206, 86, 0.96)';
  const accentGlow = isBeneficialPotion
    ? 'rgba(64, 190, 250, 0.30)'
    : lockedFoe
      ? 'rgba(255, 58, 48, 0.34)'
      : isToxic || isPoison
        ? 'rgba(72, 224, 98, 0.32)'
        : 'rgba(248, 194, 68, 0.30)';

  // 1) 3D Projected Parabolic Arc & Surface Landing Ring (PUBGM Grenade Style)
  const proj = makeProjector(renderer, W, H);
  if (arc && proj && arc.points.length > 1) {
    const runs = proj.runs(arc.points);
    const dashFlow = reduced ? 0 : -(nowSec * 42 * px);
    strokeRuns(g, runs, 7 * px, 'rgba(12, 10, 8, 0.45)');
    strokeRuns(g, runs, 4.5 * px, accentGlow);
    strokeRuns(g, runs, 2.4 * px, accentMain, [10 * px, 7 * px], dashFlow);

    if (arc.land) {
      const pulse = reduced ? 1 : 0.92 + Math.sin(nowSec * 7.5) * 0.1;
      const baseR = lockedFoe ? 0.5 : profile.fragile ? 0.65 : profile.kg >= 8 ? 0.6 : 0.42;
      const ringPts = surfaceRing(arc.land, arc.normal, baseR * pulse);
      const ringRuns = proj.runs(ringPts);
      strokeRuns(g, ringRuns, 5.5 * px, 'rgba(12, 10, 8, 0.55)');
      strokeRuns(g, ringRuns, 2.4 * px, accentMain);

      // Splash radius ring for throwable potions, poisons, and Toxic Poison Flasks
      if (splashR > 0) {
        const splashPts = surfaceRing(arc.land, arc.normal, splashR, 36);
        const splashRuns = proj.runs(splashPts);
        strokeRuns(g, splashRuns, 4 * px, accentGlow);
        strokeRuns(g, splashRuns, 1.8 * px, accentMain, [8 * px, 6 * px], dashFlow * 0.5);
      }

      const c = proj.clip(arc.land);
      if (c[3] > NEAR_W) {
        const [lx, ly] = proj.screen(c);
        // Center dot + optional enemy lock crosshairs
        g.fillStyle = accentMain;
        g.beginPath();
        g.arc(lx, ly, (lockedFoe ? 5.2 : 4) * px, 0, Math.PI * 2);
        g.fill();

        if (lockedFoe) {
          const tick = 11 * px;
          const gap = 5 * px;
          g.strokeStyle = 'rgba(255, 235, 220, 0.95)';
          g.lineWidth = 2 * px;
          g.beginPath();
          g.moveTo(lx - tick, ly); g.lineTo(lx - gap, ly);
          g.moveTo(lx + gap, ly); g.lineTo(lx + tick, ly);
          g.moveTo(lx, ly - tick); g.lineTo(lx, ly - gap);
          g.moveTo(lx, ly + gap); g.lineTo(lx, ly + tick);
          g.stroke();
        }

        // Floating distance + target pill next to landing marker
        const distLabel = `${arc.distance.toFixed(1)}m`;
        const tag = lockedFoe
          ? `${t('throw.hud.targetHit', 'HIT')} · ${distLabel}`
          : distLabel;
        g.font = `700 ${Math.round(11 * px)}px sans-serif`;
        const tw = g.measureText(tag).width;
        const pillW = tw + 12 * px;
        const pillH = 18 * px;
        const px0 = lx - pillW * 0.5;
        const py0 = ly - 26 * px;
        roundRectPath(g, px0, py0, pillW, pillH, 4 * px);
        g.fillStyle = lockedFoe ? 'rgba(92, 16, 14, 0.85)' : 'rgba(18, 16, 14, 0.78)';
        g.fill();
        g.strokeStyle = accentMain;
        g.lineWidth = 1.2 * px;
        g.stroke();
        g.fillStyle = '#fff8ec';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(tag, lx, py0 + pillH * 0.5 + 0.5 * px);
      }
    }
  }

  // 2) PUBG Mobile–style Compact Throwing Panel (bottom-center above hotbar/vitals)
  const scale = Math.min(1.15, Math.max(0.82, Math.min(W / (1100 * px), H / (660 * px)))) * px;
  const cardW = Math.round(318 * scale);
  const hasCarousel = (state.itemTotal ?? 0) > 1;
  const cardH = Math.round((hasCarousel ? 114 : 92) * scale);
  const cardX = Math.round((W - cardW) * 0.5);
  const cardY = Math.round(H * 0.72 - cardH * 0.5);

  // Outer card background
  roundRectPath(g, cardX, cardY, cardW, cardH, 8 * scale);
  g.fillStyle = 'rgba(15, 13, 12, 0.84)';
  g.fill();
  g.strokeStyle = lockedFoe ? 'rgba(255, 92, 76, 0.9)' : 'rgba(224, 186, 102, 0.72)';
  g.lineWidth = 1.6 * scale;
  g.stroke();

  const padX = 12 * scale;
  let y = cardY + 11 * scale;

  // Row 1: Item Name + Special Tag Badge
  const stackSuffix = (state.stackCount ?? 1) > 1 ? ` ×${state.stackCount}` : '';
  const titleRaw = `${state.itemName || t('throw.hud.item', 'Item')}${stackSuffix}`;
  const badgeText = profile.isLitTorch
    ? t('throw.tag.ignites', 'IGNITES')
    : profile.arms === 'bomb' ? t('throw.tag.bomb', 'BOMB') : profile.arms === 'flask' ? t('throw.tag.flask', 'FLASK')
    : isToxic
      ? t('throw.tag.toxic', 'TOXIC')
      : isPoison
        ? t('throw.tag.poison', 'POISON')
        : isPotion
          ? t('throw.tag.potion', 'POTION')
          : profile.fragile
            ? t('throw.tag.fragile', 'FRAGILE')
            : profile.weightClass === 'massive'
              ? t('throw.tag.massive', 'MASSIVE')
              : profile.weightClass === 'heavy'
                ? t('throw.tag.heavy', 'HEAVY')
                : profile.weightClass === 'medium'
                  ? t('throw.tag.medium', 'MEDIUM')
                  : t('throw.tag.light', 'LIGHT');

  g.font = `700 ${Math.round(10 * scale)}px sans-serif`;
  const badgeW = g.measureText(badgeText).width + 12 * scale;
  const badgeH = 17 * scale;
  const badgeX = cardX + cardW - padX - badgeW;

  roundRectPath(g, badgeX, y - 1 * scale, badgeW, badgeH, 4 * scale);
  g.fillStyle = isToxic || isPoison
    ? 'rgba(32, 128, 54, 0.92)'
    : isBeneficialPotion
      ? 'rgba(34, 118, 166, 0.92)'
      : profile.isLitTorch || lockedFoe
        ? 'rgba(164, 42, 30, 0.9)'
        : profile.fragile
          ? 'rgba(56, 108, 152, 0.9)'
          : 'rgba(120, 88, 36, 0.85)';
  g.fill();
  g.fillStyle = '#fff7e6';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(badgeText, badgeX + badgeW * 0.5, y + badgeH * 0.5 - 0.5 * scale);

  g.font = `700 ${Math.round(13.5 * scale)}px sans-serif`;
  g.fillStyle = '#f6ebd4';
  g.textAlign = 'left';
  g.textBaseline = 'top';
  const titleMaxW = cardW - padX * 2 - badgeW - 8 * scale;
  g.fillText(truncateText(g, titleRaw, titleMaxW), cardX + padX, y);

  // Row 2: Weight | Live Damage or Splash Radius | Fatigue Cost
  y += 22 * scale;
  const kgText = `${profile.kg < 1 ? profile.kg.toFixed(2) : profile.kg.toFixed(1)} kg`;
  const midText = profile.arms ? t('throw.hud.arms', 'DMG {dmg} · {m}m', { dmg: profile.armsDmg, m: splashR.toFixed(1) }) : splashR > 0
    ? t('throw.hud.splash', 'SPLASH {m}m', { m: splashR.toFixed(1) })
    : t('throw.hud.dmg', 'DMG {dmg}', { dmg: profile.rawDamage });
  const fatText = t('throw.hud.fat', 'FAT -{fat}', { fat: profile.fatigueCost });
  const wtText = t('throw.hud.wt', 'WT {kg}', { kg: kgText });

  g.font = `700 ${Math.round(11.5 * scale)}px sans-serif`;
  g.textBaseline = 'top';
  g.textAlign = 'left';
  g.fillStyle = '#c9bda4';
  g.fillText(wtText, cardX + padX, y);

  g.textAlign = 'center';
  g.fillStyle = isBeneficialPotion ? '#7cd8ff' : isToxic || isPoison ? '#7ef08a' : lockedFoe ? '#ff7b6b' : '#ffd26a';
  g.fillText(midText, cardX + cardW * 0.52, y);

  g.textAlign = 'right';
  g.fillStyle = '#9ec5e6';
  g.fillText(fatText, cardX + cardW - padX, y);

  // Row 3: Power Charge Bar (PUBGM throw strength meter)
  y += 19 * scale;
  const barX = cardX + padX;
  const barW = cardW - padX * 2;
  const barH = 8 * scale;
  const pct = Math.max(0, Math.min(1, (profile.charge - 0.25) / 0.75));

  roundRectPath(g, barX, y, barW, barH, 4 * scale);
  g.fillStyle = 'rgba(255, 255, 255, 0.12)';
  g.fill();

  const fillW = Math.max(barH, Math.round(barW * (0.18 + 0.82 * pct)));
  roundRectPath(g, barX, y, fillW, barH, 4 * scale);
  const grad = g.createLinearGradient(barX, y, barX + barW, y);
  if (lockedFoe) {
    grad.addColorStop(0, '#e86842');
    grad.addColorStop(1, '#ff3b30');
  } else {
    grad.addColorStop(0, '#d8a648');
    grad.addColorStop(1, '#ffe078');
  }
  g.fillStyle = grad;
  g.fill();

  // Optional Row 4: Item Carousel Preview (Prev ‹ Index/Total › Next)
  if (hasCarousel) {
    y += 14 * scale;
    g.font = `600 ${Math.round(10 * scale)}px sans-serif`;
    g.textBaseline = 'top';
    const sideW = (cardW - padX * 2) * 0.36;
    g.textAlign = 'left';
    g.fillStyle = 'rgba(205, 194, 172, 0.68)';
    if (state.prevName) g.fillText(`‹ ${truncateText(g, state.prevName, sideW)}`, cardX + padX, y);

    g.textAlign = 'center';
    g.fillStyle = '#e5d4b0';
    g.fillText(`${(state.itemIndex ?? 0) + 1} / ${state.itemTotal ?? 1}`, cardX + cardW * 0.5, y);

    g.textAlign = 'right';
    g.fillStyle = 'rgba(205, 194, 172, 0.68)';
    if (state.nextName) g.fillText(`${truncateText(g, state.nextName, sideW)} ›`, cardX + cardW - padX, y);
    y += 17 * scale;
  } else {
    y += 14 * scale;
  }

  // Bottom Row: Crisp PUBG-style control prompt
  const hint = /** @type {any} */ (globalThis).DffAndroid
    ? t('throw.hud.touch', 'Let go to throw')
    : hasCarousel
    ? t('throw.hud.controls', 'Release: Throw · Wheel / Q / E: Switch · RMB: Cancel')
    : t('throw.hud.controlsSingle', 'Release: Throw · RMB / Esc: Cancel');
  g.font = `500 ${Math.round(9.5 * scale)}px sans-serif`;
  g.fillStyle = 'rgba(214, 204, 184, 0.78)';
  g.textAlign = 'center';
  g.textBaseline = 'top';
  g.fillText(truncateText(g, hint, cardW - padX * 1.5), cardX + cardW * 0.5, y);
}
