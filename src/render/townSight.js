// @ts-check
// TOWN-SIGHT (Daggerfall Ultimate, the Android app): WHAT A TOWN'S WALLS HIDE IS NOT DRAWN. A town is drawn by its squares (drawCells.js); one
// off the screen is left out at once, and one that stands wholly behind others is found by asking the chip: the square's box is drawn, unseen,
// over the finished picture's depth, and the chip says whether any of it showed (an occlusion query). The answer comes a frame or two later,
// so all of it leans to drawing:
//   - a square is hidden after HIDE_AFTER answers of "nothing", one after the other, and drawn again at the first that is not;
//   - the box asked of is wider than the square by where the eye can get to before the next answer;
//   - what is near the eye, just come onto the screen, or not asked of lately, is drawn;
//   - a jump of the eye (a door, a recall) forgets everything.
// The town's walkers are asked of by the patch of street they stand on. Only drawing is left out: everyone goes on walking and working, and a
// hidden wall or walker still throws its shadow. Foes, guards and other players are never hidden.
// `localStorage['dff.android.sight'] = '0'` (the Heat page's switch) draws everything.
import { aabbOutside } from './frustum.js';
import { appStorage } from '../systems/appStorage.js';

export const NEAR_M = 26;
export const HIDE_AFTER = 2;
/** Frames an answer stands for. */
export const STALE = 24;
export const ASK_MOST = 16;
/** Frames between two asks of a square: one seen, one hidden (looked at often - it is the one that may come out). */
export const ASK_SEEN = 12;
export const ASK_HIDDEN = 4;
/** The eye moving further than this in a frame has jumped. */
export const JUMP_M = 8;
/** A patch of street. */
export const PATCH_M = 12.8;

const VS = `#version 300 es
uniform mat4 uPv; uniform vec3 uLo; uniform vec3 uHi;
void main() {
  int c = int[36](0,1,3,0,3,2, 4,6,7,4,7,5, 0,4,5,0,5,1, 2,3,7,2,7,6, 0,2,6,0,6,4, 1,5,7,1,7,3)[gl_VertexID];
  vec3 k = vec3(c & 1, (c >> 1) & 1, (c >> 2) & 1);
  gl_Position = uPv * vec4(mix(uLo, uHi, k), 1.);
}`;
const FS = `#version 300 es
precision lowp float; out vec4 o; void main() { o = vec4(1.); }`;

const tell = { cells: 0, drawn: 0, hidden: 0, folk: 0 };
/** What the Perf report says of the last frame. */
export const sightTally = () => tell;

/** What is known of a square: `zero` "nothing"s in a row, `at` the frame of the last answer, `due` the next ask's, `ask` one is out. */
const blank = () => ({ zero: 0, at: -1e9, due: 0, ask: false, gen: 0, seen: -2 });

/** How far the point stands from the box. */
export function boxDistance(b, o, x, y, z) {
  const dx = Math.max(b[o] - x, 0, x - b[o + 3]), dy = Math.max(b[o + 1] - y, 0, y - b[o + 4]), dz = Math.max(b[o + 2] - z, 0, z - b[o + 5]);
  return Math.hypot(dx, dy, dz);
}

export class TownSight {
  /** @param {any} gl @param {{ on?: boolean }} [o] */
  constructor(gl, { on = wanted() } = {}) {
    this.gl = gl;
    this.on = on && !!gl?.createQuery;
    this.frame = 0;
    this.gen = 0;
    this.margin = 1.5;
    this.eye = null;
    this.out = []; // the questions out: { q, s, gen }
    this.free = [];
    this.wants = []; // this frame's: { s, box, late }
    this.patches = new Map();
    this._box = new Float32Array(6);
  }

  /** A frame begins. `planes` the view's, `eye` in the world, `shift` where the world's own origin stands (it moves under the player). */
  begin(planes, eye, shift, dt = 1 / 30) {
    this.live = this.on && !!planes;
    if (!this.live) { tell.cells = tell.drawn = tell.hidden = tell.folk = 0; return; }
    this.frame++;
    this.planes = planes;
    const at = [eye[0] - shift[0], eye[1] - shift[1], eye[2] - shift[2]];
    if (this.eye) {
      const step = Math.hypot(at[0] - this.eye[0], at[1] - this.eye[1], at[2] - this.eye[2]);
      if (step > JUMP_M) this.gen++; // every square asked of again
      const speed = Math.min(60, step / Math.max(dt, 1 / 120));
      this.margin = Math.max(1.5, speed * 0.35, this.margin * 0.95);
    }
    this.eye = at;
    this.cam = [eye[0], eye[1], eye[2]];
    this.shift = shift;
    this.wants.length = 0;
    tell.cells = tell.drawn = tell.hidden = tell.folk = 0;
    this._hear();
  }

  /** The chip's answers so far, oldest first. */
  _hear() {
    const { gl, out } = this;
    let n = 0;
    while (n < out.length) {
      const o = out[n];
      if (!gl.getQueryParameter(o.q, gl.QUERY_RESULT_AVAILABLE)) break;
      const any = gl.getQueryParameter(o.q, gl.QUERY_RESULT);
      const s = o.s;
      s.ask = false;
      if (s.gen === o.gen && o.gen === this.gen) {
        s.zero = any ? 0 : s.zero + 1;
        s.at = this.frame;
      }
      this.free.push(o.q);
      n++;
    }
    if (n) out.splice(0, n);
  }

  /** The whole box within the screen's four sides, with `g` to spare: only such a one can be said to be hidden - of one half off the screen the
   *  chip tells of the half that is on it, and a turn of the head brings the other. */
  _whole(b, g) {
    const p = this.planes;
    for (let i = 0; i < 16; i += 4) {
      const x = p[i] >= 0 ? b[0] - g : b[3] + g, y = p[i + 1] >= 0 ? b[1] - g : b[4] + g, z = p[i + 2] >= 0 ? b[2] - g : b[5] + g;
      if (p[i] * x + p[i + 1] * y + p[i + 2] * z + p[i + 3] < 0) return false;
    }
    return true;
  }

  /** Is this square to be drawn? Asked once a frame of each on the screen; it is put to be asked of when its time has come. */
  _shown(s, lo) {
    const near = boxDistance(lo, 0, ...this.cam) < Math.max(NEAR_M, this.margin + 6) || !this._whole(lo, this.margin);
    if (s.gen !== this.gen || s.seen < this.frame - 2) { s.gen = this.gen; s.zero = 0; s.at = -1e9; s.due = this.frame + 1; } // just come onto the screen
    s.seen = this.frame;
    if (near) { s.zero = 0; s.due = this.frame + 1; return true; } // near, or part of it off the screen
    const hidden = s.zero >= HIDE_AFTER && this.frame - s.at <= STALE;
    if (!s.ask && this.frame >= s.due) this.wants.push({ s, box: lo.slice(), late: this.frame - s.due + (hidden || s.zero ? 1000 : 0) });
    return !hidden;
  }

  /**
   * A town's squares this frame, `mesh` its batch and (x, y, z) where it stands: a byte a square, 0 not drawn - or null: the batch has none,
   * or everything is drawn.
   */
  mask(mesh, x, y, z) {
    const boxes = mesh?.cellBoxes;
    if (!this.live || !boxes) return null;
    const n = boxes.length / 6, m = (mesh._sight ??= { mask: new Uint8Array(n), was: new Uint8Array(n), s: Array.from({ length: n }, blank), gen: 0 });
    const b = this._box;
    let changed = !m.gen;
    for (let i = 0, o = 0; i < n; i++, o += 6) {
      b[0] = boxes[o] + x; b[1] = boxes[o + 1] + y; b[2] = boxes[o + 2] + z; b[3] = boxes[o + 3] + x; b[4] = boxes[o + 4] + y; b[5] = boxes[o + 5] + z;
      let on = 0;
      tell.cells++;
      if (!aabbOutside(this.planes, b)) {
        on = this._shown(m.s[i], b) ? 1 : 0;
        if (on) tell.drawn++;
        else tell.hidden++;
      }
      if (m.mask[i] !== on) { m.mask[i] = on; changed = true; }
    }
    if (changed) m.gen++;
    return m;
  }

  /** Is a walker standing at `p` (the world's) behind the walls? The patch of street they stand on is asked of, not they. */
  hides(p) {
    if (!this.live) return false;
    const x = p[0] - this.shift[0], z = p[2] - this.shift[2], cx = Math.floor(x / PATCH_M), cz = Math.floor(z / PATCH_M), cy = Math.floor((p[1] - this.shift[1]) / 4);
    const key = `${cx},${cy},${cz}`;
    let s = this.patches.get(key);
    if (!s) this.patches.set(key, (s = blank()));
    if (s.told !== this.frame) {
      s.told = this.frame;
      const b = this._box;
      b[0] = cx * PATCH_M + this.shift[0]; b[2] = cz * PATCH_M + this.shift[2]; b[3] = b[0] + PATCH_M; b[5] = b[2] + PATCH_M;
      b[1] = cy * 4 + this.shift[1] - 0.5; b[4] = b[1] + 7.5; // feet anywhere in the four metres, and a head over them
      s.hid = !aabbOutside(this.planes, b) && !this._shown(s, b);
    }
    if (s.hid) tell.folk++;
    return s.hid;
  }

  /** The questions, once every wall and the ground stand in the depth: true if the chip was spoken to (the caller tells its renderer so). */
  ask(pv) {
    if (!this.live) return false;
    if (this.frame % 256 === 0) for (const [k, s] of this.patches) if (this.frame - s.seen > 512 && !s.ask) this.patches.delete(k);
    if (!this.wants.length || this.out.length > ASK_MOST * 4) return false;
    const { gl } = this;
    if (!this.prog && !this._build()) { this.on = this.live = false; return false; }
    this.wants.sort((a, b) => b.late - a.late);
    gl.useProgram(this.prog);
    gl.bindVertexArray(this.vao);
    gl.uniformMatrix4fv(this.uPv, false, pv);
    gl.colorMask(false, false, false, false);
    gl.depthMask(false);
    const face = gl.isEnabled(gl.CULL_FACE);
    if (face) gl.disable(gl.CULL_FACE);
    const g = this.margin, n = Math.min(ASK_MOST, this.wants.length);
    for (let i = 0; i < n; i++) {
      const { s, box: b } = this.wants[i];
      gl.uniform3f(this.uLo, b[0] - g, b[1] - g, b[2] - g);
      gl.uniform3f(this.uHi, b[3] + g, b[4] + g, b[5] + g);
      const q = this.free.pop() ?? gl.createQuery();
      gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, q);
      gl.drawArrays(gl.TRIANGLES, 0, 36);
      gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);
      s.ask = true;
      s.due = this.frame + (s.zero ? ASK_HIDDEN : ASK_SEEN);
      this.out.push({ q, s, gen: s.gen });
    }
    if (face) gl.enable(gl.CULL_FACE);
    gl.depthMask(true);
    gl.colorMask(true, true, true, true);
    gl.bindVertexArray(null);
    return true;
  }

  _build() {
    const { gl } = this;
    const p = gl.createProgram();
    const shaders = [];
    for (const [k, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const sh = gl.createShader(k);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(p, sh);
      shaders.push(sh);
    }
    gl.linkProgram(p);
    for (const sh of shaders) { gl.detachShader(p, sh); gl.deleteShader(sh); }
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('[sight] not built:', gl.getProgramInfoLog(p)); gl.deleteProgram(p); return false; }
    this.prog = p;
    this.vao = gl.createVertexArray();
    this.uPv = gl.getUniformLocation(p, 'uPv');
    this.uLo = gl.getUniformLocation(p, 'uLo');
    this.uHi = gl.getUniformLocation(p, 'uHi');
    return true;
  }
}

function wanted() {
  try {
    return !!(/** @type {any} */ (globalThis).DffAndroid) && appStorage()?.getItem('dff.android.sight') !== '0';
  } catch {
    return false;
  }
}
/** Whether the towns are merged by their squares: the phone app, whatever the switch says now. */
export const cellsWanted = () => !!(/** @type {any} */ (globalThis).DffAndroid);
