// @ts-check
// WEBGL2 POLITICAL MAP MODES BRIDGE (Daggerfall Ultimate): lightweight dirty-checked adapter that uploads the headless 71x1 RGBA8 region lookup
// buffer from `realmSim/mapBridge.js` into a WebGL2 texture only when `(mode, day, next)` changes — zero per-frame allocations or main-loop stalls.
import {
  POLITICAL_MAP_MODES,
  REGION_COUNT,
  buildPoliticalMapData,
  nextPoliticalMapMode,
  politicalMapSig,
} from '../systems/realmSim/mapBridge.js';

/** @typedef {import('../systems/realmSim/types.d.ts').RealmState} RealmState @typedef {import('../systems/realmSim/types.d.ts').Snapshot} Snapshot @typedef {import('../systems/realmSim/types.d.ts').PoliticalMapMode} PoliticalMapMode */

/**
 * Creates a decoupled WebGL2 political map overlay bridge.
 * @param {WebGL2RenderingContext|null} [gl] Optional WebGL2 context (null in headless tests).
 */
export function createPoliticalMapBridge(gl = null) {
  let mode = /** @type {PoliticalMapMode} */ ('off');
  let lastSig = '';
  let uploads = 0;
  let tex = /** @type {WebGLTexture|null} */ (null);
  const rgba = new Uint8Array(REGION_COUNT * 4);
  const scratchRgba = new Float32Array(4);
  let regions = /** @type {any[]} */ (new Array(REGION_COUNT).fill(null));
  /** Cached uniform locations per WebGLProgram so render loops never call gl.getUniformLocation per frame. */
  const uniformCache = new WeakMap();
  let lastBoundUnit = -1;
  let lastBoundTex = /** @type {WebGLTexture|null} */ (null);

  function ensureTexture() {
    if (!gl) return null;
    if (typeof gl.isContextLost === 'function' && gl.isContextLost()) {
      tex = null;
      lastBoundUnit = -1;
      lastBoundTex = null;
      lastSig = '';
      return null;
    }
    if (tex) return tex;
    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, REGION_COUNT, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
    return tex;
  }

  function setMode(/** @type {PoliticalMapMode} */ nextMode) {
    if (!POLITICAL_MAP_MODES.includes(nextMode)) return mode;
    if (mode !== nextMode) {
      mode = nextMode;
      lastSig = '';
    }
    return mode;
  }

  function cycleMode() {
    return setMode(nextPoliticalMapMode(mode));
  }

  /**
   * Synchronizes the 71-region RGBA lookup buffer (and WebGL2 texture if bound).
   * Returns `true` only when an actual rebuild/upload occurred; `false` on cached O(1) frame hits.
   */
  function sync(/** @type {RealmState|null} */ state, /** @type {Snapshot|null} */ snap = null, viewerId = 'P:me') {
    const sig = politicalMapSig(state, mode, viewerId);
    if (sig === lastSig) return false;
    lastSig = sig;
    if (!state || mode === 'off') {
      rgba.fill(0);
      regions.fill(null);
      return true;
    }
    const built = buildPoliticalMapData(state, snap, mode, viewerId, rgba);
    regions = built.regions;
    if (gl) {
      const t = ensureTexture();
      if (t) {
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, REGION_COUNT, 1, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
        uploads++;
      }
    }
    return true;
  }

  /** Reads the cached `[r, g, b, a]` for a region index using a pre-allocated Float32Array scratch pool (zero GC). */
  function getRegionRgba(/** @type {number} */ region, out = scratchRgba) {
    if (region < 0 || region >= REGION_COUNT) { out[0] = out[1] = out[2] = out[3] = 0; return out; }
    const off = region * 4;
    out[0] = rgba[off];
    out[1] = rgba[off + 1];
    out[2] = rgba[off + 2];
    out[3] = rgba[off + 3];
    return out;
  }

  /** Binds the political LUT texture to `unit` and sets `uniformName` using cached uniform locations & GL state. */
  function bindToProgram(/** @type {WebGLProgram} */ program, uniformName = 'uPoliticalLut', unit = 7) {
    if (!gl || !program) return false;
    const t = ensureTexture();
    if (!t) return false;
    if (lastBoundUnit !== unit || lastBoundTex !== t) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      lastBoundUnit = unit;
      lastBoundTex = t;
    }
    let map = uniformCache.get(program);
    if (!map) { map = new Map(); uniformCache.set(program, map); }
    let loc = map.get(uniformName);
    if (loc === undefined) {
      loc = gl.getUniformLocation(program, uniformName);
      map.set(uniformName, loc);
    }
    if (loc !== null) gl.uniform1i(loc, unit);
    return true;
  }

  function dispose() {
    if (gl && tex) {
      gl.deleteTexture(tex);
      tex = null;
    }
    lastBoundUnit = -1;
    lastBoundTex = null;
    lastSig = '';
  }

  return {
    get mode() { return mode; },
    get sig() { return lastSig; },
    get uploads() { return uploads; },
    get rgba() { return rgba; },
    get regions() { return regions; },
    getTexture: () => tex,
    setMode,
    cycleMode,
    sync,
    bindToProgram,
    getRegionRgba,
    dispose,
  };
}
