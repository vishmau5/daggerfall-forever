// @ts-check
// Windfall's WindRecordWeights: how far each record of the nature archives (TEXTURE.500-511) leans in the wind, and so
// which are trees, which are brush and which are bare rock (0). PURE, and it imports nothing: the terrain worker reads it
// (terrainNature.js's thinning), and systems/windfall.js, which re-exports it, reads the settings and the texts.

/** The three response bytes (Low, Medium, Full). */
export const RESPONSE = Object.freeze({ low: 89, medium: 166, full: 255 });
/** Weights[archive - 500][record], verbatim. */
export const RECORD_WEIGHTS = Object.freeze(
  [
    [
      0, 166, 89, 255, 0, 89, 89, 89, 89, 166, 166, 255, 255, 255, 255, 255, 255, 0, 255, 89, 166, 166, 166, 89, 166,
      255, 89, 166, 0, 0, 255, 0,
    ],
    [
      0, 166, 89, 0, 0, 0, 0, 89, 89, 89, 0, 255, 255, 255, 255, 255, 255, 255, 89, 0, 255, 89, 0, 0, 0, 89, 89, 89, 89,
      89, 255, 166,
    ],
    [
      0, 0, 0, 0, 0, 0, 0, 89, 89, 0, 0, 0, 255, 255, 255, 0, 255, 255, 255, 0, 166, 89, 0, 166, 0, 0, 89, 89, 89, 89,
      0, 89,
    ],
    [0, 0, 0, 0, 0, 255, 0, 0, 89, 0, 0, 0, 0, 255, 0, 0, 0, 89, 0, 0, 0, 0, 0, 0, 89, 255, 89, 166, 0, 89, 0, 89],
    [
      0, 166, 89, 0, 0, 0, 0, 89, 89, 0, 0, 255, 255, 255, 255, 255, 255, 255, 255, 0, 0, 89, 89, 0, 0, 255, 89, 166,
      166, 89, 0, 0,
    ],
    [
      0, 166, 89, 0, 0, 0, 0, 89, 89, 0, 0, 255, 255, 255, 255, 255, 0, 255, 255, 0, 0, 89, 89, 0, 0, 255, 89, 166, 166,
      89, 0, 0,
    ],
    [
      0, 0, 89, 0, 0, 255, 0, 89, 89, 166, 0, 255, 255, 255, 255, 255, 255, 0, 0, 0, 0, 89, 89, 89, 0, 255, 89, 166, 0,
      89, 255, 89,
    ],
    [
      0, 0, 0, 0, 0, 255, 0, 89, 89, 89, 0, 255, 255, 255, 255, 0, 255, 0, 0, 0, 0, 89, 89, 166, 0, 255, 89, 166, 0, 89,
      89, 89,
    ],
    [0, 0, 89, 0, 0, 0, 0, 89, 89, 0, 0, 0, 0, 255, 89, 255, 0, 0, 0, 0, 0, 89, 0, 0, 0, 0, 89, 166, 166, 89, 0, 0],
    [0, 0, 89, 0, 0, 0, 0, 89, 89, 0, 0, 0, 0, 0, 89, 0, 0, 0, 0, 0, 0, 89, 0, 0, 0, 0, 89, 166, 166, 89, 0, 0],
    [
      0, 0, 89, 0, 0, 255, 0, 89, 89, 89, 0, 255, 255, 255, 0, 255, 0, 0, 0, 0, 0, 255, 89, 89, 0, 255, 89, 0, 0, 89,
      255, 0,
    ],
    [
      0, 0, 0, 0, 0, 255, 0, 89, 89, 89, 0, 255, 0, 255, 0, 0, 0, 0, 0, 0, 0, 255, 89, 166, 0, 255, 89, 89, 0, 89, 89,
      0,
    ],
  ].map((row) => Object.freeze(row)),
);

/** WindRecordWeights.GetResponseByte. @param {number} archive @param {number} record @returns {number} */
export function responseByte(archive, record) {
  const row = RECORD_WEIGHTS[archive - 500];
  if (!row || record < 0 || record >= row.length) return 0;
  return row[record];
}
