// @ts-check
/**
 * Political Map Modes Overlay (Phase 2.5) — Cached offscreen Realm / Opinion / Dread / Faction-Strength
 * wash for the Held Travel Map (Iliac Bay 0..61 + Outer Tamriel 62..70).
 *
 * Mirrors `apotheosisMapOverlay.js`:
 * - Default mode is `'off'` (0 overhead, 0 offscreen canvases allocated).
 * - Rebuilds offscreen `ImageData` layers ONLY when `(mode, data.sig)` changes,
 *   never on pan/zoom frames, and blits with a single `drawImage`.
 */

import { BAY_W, BAY_H, pictureToBay, inBay } from '../world/tamriel/tamrielFrame.js';
import { PROVINCE_OF_ID, tamrielLandVersion } from '../world/tamriel/tamrielLand.js';
import { provinceRings } from '../world/tamriel/tamrielGeography.js';
import { THEATRE_KEYS } from '../world/worldWide/worldGrid.js';
import { regionOfTheatre } from '../formats/mapsTables.js';
import { t } from '../systems/textManager.js';
import {
  POLITICAL_MAP_MODES,
  REGION_COUNT,
  nextPoliticalMapMode,
} from '../systems/realmSim/mapBridge.js';

export { POLITICAL_MAP_MODES, nextPoliticalMapMode };

/**
 * Cached 2x-downsampled Iliac Bay (`500×250` covering `1000×500`) political wash.
 * Ocean pixels (`politic < 128 && politic !== 64`) remain transparent.
 */
export function syncBayPoliticalLayer(prev, data, mode, maps, canvas) {
  if (!data?.rgba || mode === 'off' || !maps?.getPoliticIndex || !canvas) return null;
  const key = `${mode}|${data.sig}`;
  if (prev && prev.key === key && prev.canvas === canvas) return prev;

  const lctx = canvas.getContext?.('2d');
  const w = Math.floor(BAY_W / 2);
  const h = Math.floor(BAY_H / 2);
  if (!lctx || !(w > 0) || !(h > 0)) return null;

  const img = prev?.canvas === canvas && prev.w === w && prev.h === h && prev.img
    ? prev.img
    : lctx.createImageData?.(w, h);
  if (!img?.data) return null;

  const rgba = data.rgba;
  const d = img.data;
  d.fill(0);
  for (let gy = 0; gy < h; gy++) {
    const py = gy * 2;
    const rowOff = gy * w * 4;
    for (let gx = 0; gx < w; gx++) {
      const px = gx * 2;
      const politic = maps.getPoliticIndex(px, py) | 0;
      const reg = politic === 64 ? 31 : (politic >= 128 ? politic - 128 : -1);
      // BAY-OWN: clamp POLITIC.PAK lookup to Iliac Bay 0..61 (Outer Tamriel 62..70 is painted in syncContinentPoliticalLayer)
      if (reg < 0 || reg >= 62) continue;
      const rOff = reg * 4;
      const a = rgba[rOff + 3];
      if (a === 0) continue;
      const i = rowOff + gx * 4;
      d[i] = rgba[rOff];
      d[i + 1] = rgba[rOff + 1];
      d[i + 2] = rgba[rOff + 2];
      d[i + 3] = a;
    }
  }

  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  lctx.putImageData(img, 0, 0);
  return { canvas, img, key, w, h };
}

/** Single-drawImage blit of the cached Iliac Bay political layer. */
export function blitBayPoliticalLayer(ctx, layer, view) {
  if (!ctx || !layer?.canvas || !view) return;
  const s = view.scale;
  const smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(layer.canvas, (0 - view.ox) * s, (0 - view.oy) * s, BAY_W * s, BAY_H * s);
  ctx.imageSmoothingEnabled = smooth;
}

/**
 * Cached Outer Tamriel Provinces (regions 62..70) political wash from `tamrielTrace()`.
 */
export function syncContinentPoliticalLayer(prev, data, mode, trace, canvas) {
  if (!data?.rgba || mode === 'off' || !trace?.province || !trace?.land || !trace?.w || !trace?.h || !canvas) {
    return null;
  }
  const w = trace.w;
  const h = trace.h;
  const key = `${mode}|${data.sig}|${w}x${h}|${tamrielLandVersion()}`;
  if (prev && prev.key === key && prev.canvas === canvas) return prev;

  const lctx = canvas.getContext?.('2d');
  if (!lctx) return null;

  const img = prev?.canvas === canvas && prev.w === w && prev.h === h && prev.img
    ? prev.img
    : lctx.createImageData?.(w, h);
  if (!img?.data) return null;

  const rgba = data.rgba;
  const idOff = new Int32Array(10).fill(-1);
  for (let pid = 1; pid <= 9; pid++) {
    const pkey = PROVINCE_OF_ID[/** @type {1} */ (pid)];
    if (!pkey) continue;
    const tIdx = THEATRE_KEYS.indexOf(pkey);
    const regIdx = regionOfTheatre(tIdx);
    if (regIdx >= 62 && regIdx < REGION_COUNT) idOff[pid] = regIdx * 4;
  }

  const d = img.data;
  d.fill(0);
  const prov = trace.province;
  const land = trace.land;

  for (let py = 0; py < h; py++) {
    const rowOff = py * w;
    for (let px = 0; px < w; px++) {
      const idx = rowOff + px;
      if (!land[idx]) continue;
      const rOff = idOff[prov[idx]];
      if (rOff < 0 || rgba[rOff + 3] === 0) continue;
      const [bx, by] = pictureToBay(px + 0.5, py + 0.5);
      if (inBay(bx, by)) continue;
      const di = idx * 4;
      d[di] = rgba[rOff];
      d[di + 1] = rgba[rOff + 1];
      d[di + 2] = rgba[rOff + 2];
      d[di + 3] = rgba[rOff + 3];
    }
  }

  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  lctx.putImageData(img, 0, 0);
  return { canvas, img, key, w, h };
}

/** Single-drawImage blit of the cached Outer Tamriel political layer. */
export function blitContinentPoliticalLayer(ctx, layer, view) {
  if (!ctx || !layer?.canvas || !view) return;
  const s = view.scale;
  const [x0, y0] = pictureToBay(0, 0);
  const [x1, y1] = pictureToBay(layer.w, layer.h);
  const smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    layer.canvas,
    (x0 - view.ox) * s,
    (y0 - view.oy) * s,
    (x1 - x0) * s,
    (y1 - y0) * s,
  );
  ctx.imageSmoothingEnabled = smooth;
}

/** Fallback polygon wash for outer provinces when no `tamrielTrace` bitmap is loaded. */
export function paintContinentPoliticalFallback(ctx, view, data, mode) {
  if (!ctx || !view || !data?.rgba || mode === 'off') return;
  const s = view.scale;
  const rgba = data.rgba;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-1e5, -1e5, 2e5, 2e5);
  ctx.rect((0 - view.ox) * s, (0 - view.oy) * s, BAY_W * s, BAY_H * s);
  ctx.clip('evenodd');

  for (const prov of provinceRings()) {
    const tIdx = THEATRE_KEYS.indexOf(prov.key);
    const regIdx = regionOfTheatre(tIdx);
    if (regIdx < 62 || regIdx >= REGION_COUNT) continue;
    const rOff = regIdx * 4;
    const a = rgba[rOff + 3];
    if (a <= 0 || !prov.rings?.length) continue;
    ctx.fillStyle = `rgba(${rgba[rOff]}, ${rgba[rOff + 1]}, ${rgba[rOff + 2]}, ${(a / 255).toFixed(3)})`;
    ctx.beginPath();
    for (const ring of prov.rings) {
      if (!ring?.length) continue;
      for (let i = 0; i < ring.length; i++) {
        const [bx, by] = pictureToBay(ring[i].x, ring[i].y);
        const sx = (bx - view.ox) * s;
        const sy = (by - view.oy) * s;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
    }
    ctx.fill();
  }
  ctx.restore();
}

export function politicalMapKeyTitle() {
  return t('politics.map.keyTitle', 'Politics');
}

export function politicalMapModeLabel(mode) {
  if (mode === 'realm') return t('politics.map.modeRealm', 'Realms');
  if (mode === 'opinion') return t('politics.map.modeOpinion', 'Opinion');
  if (mode === 'dread') return t('politics.map.modeDread', 'Dread');
  if (mode === 'faction') return t('politics.map.modeFaction', 'Factions');
  return t('politics.map.modeOff', 'Off');
}

export function politicalMapButtonTip(mode) {
  return t('politics.map.btnTip', 'Political map overlay: {mode} (Press K to cycle Off / Realms / Opinion / Dread / Factions)', {
    mode: politicalMapModeLabel(mode),
  });
}

export function politicalMapLegendEntries(mode) {
  if (mode === 'realm') {
    return [
      { colorCss: 'rgb(232, 185, 58)', label: t('politics.map.legRealmPlayer', 'Your Sovereign Lands') },
      { colorCss: 'rgb(112, 148, 196)', label: t('politics.map.legRealmOther', 'Sovereign Realms (by House)') },
    ];
  }
  if (mode === 'opinion') {
    return [
      { colorCss: 'rgb(210, 52, 64)', label: t('politics.map.legOpHostile', 'Hostile (-100)') },
      { colorCss: 'rgb(210, 200, 64)', label: t('politics.map.legOpNeutral', 'Neutral (0)') },
      { colorCss: 'rgb(46, 185, 64)', label: t('politics.map.legOpFriendly', 'Friendly (+100)') },
    ];
  }
  if (mode === 'dread') {
    return [
      { colorCss: 'rgba(110, 90, 120, 0.5)', label: t('politics.map.legDreadLow', 'Low Dread (0)') },
      { colorCss: 'rgba(225, 28, 96, 0.85)', label: t('politics.map.legDreadHigh', 'Terrifying Dread (100)') },
    ];
  }
  if (mode === 'faction') {
    return [
      { colorCss: 'rgba(60, 165, 50, 0.5)', label: t('politics.map.legFacCalm', 'Stable Realm') },
      { colorCss: 'rgba(220, 120, 35, 0.78)', label: t('politics.map.legFacBrewing', 'Brewing Faction') },
      { colorCss: 'rgba(220, 41, 0, 0.9)', label: t('politics.map.legFacRising', 'Open Rising / Revolt') },
    ];
  }
  return [];
}

/** Formats the 1-line hover tooltip for `regionIndex` (`0..70`), or `null` when off/invalid. */
export function formatRegionPoliticalLine(data, regionIndex, mode) {
  if (!data?.regions || mode === 'off') return null;
  if (!Number.isInteger(regionIndex) || regionIndex < 0 || regionIndex >= data.regions.length) return null;
  const reg = data.regions[regionIndex];
  if (!reg) return null;
  if (mode === 'realm') {
    return t('politics.map.hoverRealm', 'Realm: {house}', {
      house: reg.house ?? reg.sovereign ?? '—',
    });
  }
  if (mode === 'opinion') {
    const v = Math.round(reg.opinion ?? 0);
    return t('politics.map.hoverOpinion', 'Ruler Opinion: {n}', { n: `${v > 0 ? '+' : ''}${v}` });
  }
  if (mode === 'dread') {
    return t('politics.map.hoverDread', 'Ruler Dread: {n}/100', { n: Math.round(reg.dread ?? 0) });
  }
  if (mode === 'faction') {
    return reg.rising
      ? t('politics.map.hoverRising', 'Faction Revolt Active ({n}% power)', { n: reg.factionStrength ?? 100 })
      : t('politics.map.hoverFaction', 'Faction Strength: {n}%', { n: reg.factionStrength ?? 0 });
  }
  return null;
}
