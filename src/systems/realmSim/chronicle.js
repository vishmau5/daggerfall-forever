// @ts-check
// THE REALM SIMULATION — YEARLY CHRONICLE & MAP TIMELAPSE SNAPSHOTS (Daggerfall Ultimate):
// Records compact yearly snapshots of realm borders (duchy holders & houses), active wars,
// and Numidium Crisis phase for the interactive 'Chronicle Replay' viewer. Pure & headless.
import { YEAR } from './characters.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').ChronicleFrame} ChronicleFrame */

export const MAX_CHRONICLE_FRAMES = 50;

/** Records a yearly political map snapshot onto `s.chronicle` (bounded to `MAX_CHRONICLE_FRAMES`). */
export function recordChronicleFrame(/** @type {RealmState} */ s, /** @type {string|null} */ headline = null) {
  if (!Array.isArray(s.chronicle)) s.chronicle = [];
  const year = Math.max(1, Math.floor((s.day - s.day0) / YEAR) + 1);
  /** @type {Record<number, { holder: string, house: string|null, seed: number }>} */
  const rulers = {};
  for (const t of Object.values(s.titles)) {
    if (t.tier !== 'duchy' || !t.holder) continue;
    const c = s.chars[t.holder];
    rulers[t.region] = {
      holder: c?.name ?? t.holder,
      house: c?.houseId ?? null,
      seed: c?.seed ?? t.region,
    };
  }
  const wars = s.wars.map((w) => /** @type {[number, number]} */ ([
    s.titles[w.a]?.region ?? -1,
    s.titles[w.b]?.region ?? -1,
  ])).filter(([a, b]) => a >= 0 && b >= 0);

  const prev = s.chronicle[s.chronicle.length - 1];
  let autoHeadline = headline;
  if (!autoHeadline) {
    if (s.victory) autoHeadline = s.victory.title;
    else if (s.numidium && s.numidium.phase !== 'dormant') autoHeadline = `Numidium Crisis: ${s.numidium.phase.replaceAll('_', ' ')}`;
    else if (wars.length > 0) autoHeadline = `${wars.length} active war${wars.length > 1 ? 's' : ''} across the Iliac Bay`;
    else if (prev) {
      const changed = Object.keys(rulers).filter((r) => prev.rulers[Number(r)]?.holder !== rulers[Number(r)]?.holder);
      autoHeadline = changed.length ? `Succession or conquest reshaped ${changed.length} realm${changed.length > 1 ? 's' : ''}` : 'A year of uneasy peace across the Bay';
    } else {
      autoHeadline = 'Dawn of the campaign in the Iliac Bay';
    }
  }

  const frame = /** @type {ChronicleFrame} */ ({
    year,
    day: s.day,
    rulers,
    wars,
    numidiumPhase: s.numidium?.phase ?? 'dormant',
    headline: autoHeadline,
  });

  if (prev && prev.year === year) s.chronicle[s.chronicle.length - 1] = frame;
  else s.chronicle.push(frame);
  if (s.chronicle.length > MAX_CHRONICLE_FRAMES) s.chronicle.splice(0, s.chronicle.length - MAX_CHRONICLE_FRAMES);
  return frame;
}
