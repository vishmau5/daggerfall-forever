// @ts-check
// ZERO-MP3 PROCEDURAL TOWN ATMOSPHERE SOUNDSCAPE (Daggerfall Ultimate):
// Layered, distance-attenuated Web Audio API ambience for living towns:
//  - Crowd murmur bed (filtered pink-ish noise scaled by nearby NPC density & interior tavern warmth)
//  - Procedural medieval tavern bard lute/flute notes (pentatonic plucked tones when inside a tavern)
//  - Daytime blacksmith anvil hammer clangs (07:00-18:00, silent at night & storms)
//  - Guard boot cadences on cobblestone when guards patrol nearby
// Fails gracefully when AudioContext is unavailable or muted; pauses immediately on visibilitychange.

const LUTE_NOTES_HZ = Object.freeze([220.0, 246.94, 293.66, 329.63, 392.0, 440.0, 493.88, 587.33]);

/**
 * Create a lightweight procedural town atmosphere controller.
 */
export function createTownAtmosphereAudio() {
  let ctx = /** @type {AudioContext|null} */ (null);
  let murmurGain = /** @type {GainNode|null} */ (null);
  let murmurFilter = /** @type {BiquadFilterNode|null} */ (null);
  let started = false;
  let muted = false;
  let paused = false;
  let nextAnvilAt = 0;
  let nextBardAt = 0;
  let nextStepAt = 0;
  let noteIdx = 0;

  function ensureContext() {
    if (muted || paused) return null;
    if (!ctx) {
      const AC = /** @type {any} */ (globalThis.AudioContext || globalThis.webkitAudioContext);
      if (!AC) return null;
      try {
        ctx = new AC();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume?.().catch(() => {});
    }
    if (!started && ctx) {
      started = true;
      try {
        // 2-second looping warm noise buffer for crowd/tavern murmur
        const sr = ctx.sampleRate || 22050;
        const len = sr * 2;
        const buf = ctx.createBuffer(1, len, sr);
        const ch = buf.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.950 * b2 + white * 0.048;
          ch[i] = (b0 + b1 + b2) * 0.25;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;

        murmurFilter = ctx.createBiquadFilter();
        murmurFilter.type = 'bandpass';
        murmurFilter.frequency.value = 650;
        murmurFilter.Q.value = 0.9;

        murmurGain = ctx.createGain();
        murmurGain.gain.value = 0.0001;

        src.connect(murmurFilter);
        murmurFilter.connect(murmurGain);
        murmurGain.connect(ctx.destination);
        src.start();
      } catch {
        // Graceful fallback in restricted WebAudio environments
      }
    }
    return ctx;
  }

  /** Play a short procedural blacksmith hammer-on-anvil ring. */
  function playAnvilClang(/** @type {number} */ volume = 0.04) {
    const ac = ensureContext();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const osc2 = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'triangle';
    osc2.type = 'sine';
    osc.frequency.setValueAtTime(1180 + Math.random() * 90, t);
    osc2.frequency.setValueAtTime(2410 + Math.random() * 120, t);
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.32);
    osc.connect(g);
    osc2.connect(g);
    g.connect(ac.destination);
    osc.start(t);
    osc2.start(t);
    osc.stop(t + 0.34);
    osc2.stop(t + 0.34);
  }

  /** Play a soft plucked medieval tavern lute note. */
  function playBardNote(/** @type {number} */ volume = 0.035) {
    const ac = ensureContext();
    if (!ac) return;
    const t = ac.currentTime;
    const freq = LUTE_NOTES_HZ[(noteIdx++ * 3 + Math.floor(Math.random() * 2)) % LUTE_NOTES_HZ.length];
    const osc = ac.createOscillator();
    const filt = ac.createBiquadFilter();
    const g = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(1600, t);
    filt.frequency.exponentialRampToValueAtTime(420, t + 0.45);
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.5);
    osc.connect(filt);
    filt.connect(g);
    g.connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.52);
  }

  /** Play a subtle guard cobblestone boot tap. */
  function playGuardBoot(/** @type {number} */ volume = 0.025) {
    const ac = ensureContext();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.06);
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.07);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  /**
   * Throttled update (safe to call at ~2 Hz from town loop; zero per-frame allocations).
   * @param {{ nowS: number, crowdCount: number, nearGuards: number, inTavern: boolean, hour: number, storm: boolean }} s
   */
  function update(s) {
    if (muted || paused) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = s.nowS;
    // Scale murmur volume smoothly with NPC density & interior tavern warmth
    if (murmurGain && murmurFilter) {
      const targetVol = s.inTavern
        ? Math.min(0.09, 0.03 + s.crowdCount * 0.004)
        : Math.min(0.055, s.crowdCount * 0.0025 * (s.storm ? 0.35 : 1));
      const targetFreq = s.inTavern ? 520 : 780;
      murmurGain.gain.setTargetAtTime(Math.max(0.0001, targetVol), ac.currentTime, 0.4);
      murmurFilter.frequency.setTargetAtTime(targetFreq, ac.currentTime, 0.4);
    }
    // Tavern bard pentatonic lute notes
    if (s.inTavern && now >= nextBardAt) {
      nextBardAt = now + 0.55 + Math.random() * 0.5;
      playBardNote(0.032);
    }
    // Daytime blacksmith anvil clangs (07:00-18:00, not in storm or tavern)
    if (!s.inTavern && !s.storm && s.hour >= 7 && s.hour < 18 && s.crowdCount > 0 && now >= nextAnvilAt) {
      nextAnvilAt = now + 5.5 + Math.random() * 6.5;
      playAnvilClang(0.028);
    }
    // Guard cobblestone boot cadence when guards patrol nearby
    if (!s.inTavern && s.nearGuards > 0 && now >= nextStepAt) {
      nextStepAt = now + 0.65;
      playGuardBoot(Math.min(0.03, 0.012 * s.nearGuards));
    }
  }

  function setMuted(/** @type {boolean} */ m) {
    muted = !!m;
    if (muted && murmurGain && ctx) {
      murmurGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.1);
    }
  }

  function setPaused(/** @type {boolean} */ p) {
    paused = !!p;
    if (paused && ctx?.state === 'running') ctx.suspend?.().catch(() => {});
    else if (!paused && !muted && ctx?.state === 'suspended') ctx.resume?.().catch(() => {});
  }

  const onVis = () => {
    if (typeof document !== 'undefined') setPaused(!!document.hidden);
  };
  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', onVis);
  }

  return {
    update,
    playAnvilClang,
    playBardNote,
    playGuardBoot,
    setMuted,
    setPaused,
    isMuted: () => muted,
    dispose() {
      if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
        document.removeEventListener('visibilitychange', onVis);
      }
      try { ctx?.close?.(); } catch { /* ignore */ }
      ctx = null;
      murmurGain = null;
      murmurFilter = null;
      started = false;
    },
  };
}
