// audio.js — fully synthesized WebAudio sound for Twinlight Atelier.
// No audio files: every chime, thud and fanfare is built from
// oscillators and filtered noise. The context is created lazily on the
// first user gesture so browsers never block it, and a soft ambient
// pad can sit under gameplay at very low gain.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.ambientNodes = null;
  }

  // Create/resume the context. Safe to call on every gesture.
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;
      // A gentle feedback delay gives the chimes a gallery-like space.
      this.echo = this.ctx.createDelay(0.6);
      this.echo.delayTime.value = 0.16;
      const feedback = this.ctx.createGain();
      feedback.gain.value = 0.24;
      const echoGain = this.ctx.createGain();
      echoGain.gain.value = 0.32;
      this.echo.connect(feedback).connect(this.echo);
      this.echo.connect(echoGain).connect(this.master);
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.9;
  }

  // One enveloped oscillator note. `when` is seconds from now.
  tone(freq, { type = 'sine', dur = 0.35, gain = 0.16, when = 0, slideTo = null, echo = true } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(env).connect(this.master);
    if (echo) env.connect(this.echo);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // Short burst of filtered noise (paper, brush, soft thud body).
  noise({ dur = 0.18, gain = 0.12, freq = 900, q = 0.8, when = 0 } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(gain, t0);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(env).connect(this.master);
    src.start(t0);
  }

  // Found it: a bright pentatonic chime that climbs with the combo.
  find(combo = 1) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const step = Math.min(scale.length - 2, Math.max(0, combo - 1));
    this.tone(scale[step], { type: 'sine', dur: 0.5, gain: 0.18 });
    this.tone(scale[step + 1], { type: 'triangle', dur: 0.55, gain: 0.13, when: 0.07 });
    this.tone(scale[step] * 2, { type: 'sine', dur: 0.32, gain: 0.05, when: 0.02 });
    this.noise({ dur: 0.09, gain: 0.035, freq: 5200, q: 1.4 });
  }

  // Wrong spot: a soft wooden thud, never harsh.
  miss() {
    this.tone(148, { type: 'sine', dur: 0.22, gain: 0.2, slideTo: 92, echo: false });
    this.noise({ dur: 0.12, gain: 0.07, freq: 420, q: 0.7 });
  }

  // Hint: a questioning two-note shimmer.
  hint() {
    this.tone(987.77, { type: 'sine', dur: 0.4, gain: 0.1 });
    this.tone(1318.51, { type: 'sine', dur: 0.5, gain: 0.09, when: 0.11 });
    this.tone(1567.98, { type: 'triangle', dur: 0.45, gain: 0.06, when: 0.22 });
  }

  // UI tick for buttons and scene cards.
  tick() {
    this.tone(740, { type: 'triangle', dur: 0.09, gain: 0.06, echo: false });
  }

  // Clock warning in the last ten seconds.
  warn() {
    this.tone(1174.66, { type: 'square', dur: 0.07, gain: 0.035, echo: false });
  }

  // Scene complete: a small major fanfare with a sparkle tail.
  sceneWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.tone(f, { type: 'triangle', dur: 0.6, gain: 0.15, when: i * 0.11 });
      this.tone(f * 2, { type: 'sine', dur: 0.4, gain: 0.045, when: i * 0.11 });
    });
    this.tone(1318.51, { type: 'sine', dur: 0.9, gain: 0.1, when: 0.46 });
    this.noise({ dur: 0.5, gain: 0.03, freq: 6800, q: 0.6, when: 0.4 });
  }

  // Campaign complete: longer version, resolving home.
  campaignWin() {
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 880.0, 1046.5, 1318.51];
    notes.forEach((f, i) => {
      this.tone(f, { type: 'triangle', dur: 0.65, gain: 0.15, when: i * 0.13 });
    });
    [261.63, 329.63, 392.0].forEach((f) => {
      this.tone(f, { type: 'sine', dur: 1.6, gain: 0.07, when: 1.05, echo: false });
    });
    this.noise({ dur: 0.8, gain: 0.035, freq: 7200, q: 0.5, when: 0.9 });
  }

  // Time out: two descending notes, sympathetic rather than punitive.
  timeOut() {
    this.tone(392.0, { type: 'triangle', dur: 0.45, gain: 0.13, echo: false });
    this.tone(311.13, { type: 'triangle', dur: 0.7, gain: 0.13, when: 0.24, echo: false });
  }

  // Very quiet two-oscillator pad under gameplay (starts on unlock).
  startAmbient() {
    if (!this.ctx || this.ambientNodes) return;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(0.016, this.ctx.currentTime + 2.5);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    const oscs = [130.81, 196.0, 261.63].map((f, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = i === 2 ? 'triangle' : 'sine';
      osc.frequency.value = f;
      osc.detune.value = i * 4 - 4;
      osc.connect(filter);
      osc.start();
      return osc;
    });
    // Slow breathing LFO on the filter.
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();
    filter.connect(gain).connect(this.master);
    this.ambientNodes = { oscs, lfo, gain };
  }

  stopAmbient() {
    if (!this.ctx || !this.ambientNodes) return;
    const { oscs, lfo, gain } = this.ambientNodes;
    gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.6);
    const stopAt = this.ctx.currentTime + 0.8;
    oscs.forEach((o) => o.stop(stopAt));
    lfo.stop(stopAt);
    this.ambientNodes = null;
  }
}
