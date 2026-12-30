// Enhanced Web Audio API sound effects (zero external assets needed)
class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    try {
      this.muted = localStorage.getItem('biz_muted') === '1';
    } catch {}
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  setMuted(m) {
    this.muted = !!m;
    try { localStorage.setItem('biz_muted', this.muted ? '1' : '0'); } catch {}
  }

  tone(freq, dur = 0.08, type = 'sine', vol = 0.14, delay = 0, slideTo = null) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo != null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // Short wooden percussive click for dice bounces
  noiseBurst(dur = 0.04, freq = 1100, vol = 0.09, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const bufLen = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufLen, 2.2);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, t0);
    filter.Q.setValueAtTime(2.6, t0);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t0);
  }

  dice() {
    // Crisp wooden throw rattle synced with 1.48s multi-bounce physics (0.36, 0.62, 0.81, 0.94)
    this.noiseBurst(0.055, 920, 0.14, 0.04);
    this.noiseBurst(0.04, 1260, 0.11, 0.16);
    this.noiseBurst(0.05, 860, 0.15, 0.52);   // Bounce 1 impact
    this.noiseBurst(0.036, 1340, 0.12, 0.57);
    this.noiseBurst(0.042, 1020, 0.13, 0.91); // Bounce 2 impact
    this.noiseBurst(0.03, 1480, 0.09, 0.96);
    this.noiseBurst(0.032, 1180, 0.1, 1.19);  // Micro-hop 3
    this.noiseBurst(0.024, 1520, 0.07, 1.38); // Final settle click
  }

  step(idx = 0) {
    // Gentle ascending wooden board tap
    const base = 340 + (idx % 6) * 18;
    this.tone(base, 0.055, 'triangle', 0.1, 0, base * 0.65);
    this.noiseBurst(0.018, 950, 0.04, 0);
  }

  doubles() {
    [523, 659, 784].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.13, i * 0.055));
  }

  cash() {
    this.tone(660, 0.09, 'sine', 0.13, 0);
    this.tone(988, 0.18, 'sine', 0.14, 0.065);
    this.tone(1319, 0.22, 'triangle', 0.07, 0.12);
  }

  pay() {
    this.tone(330, 0.1, 'triangle', 0.1, 0, 260);
    this.tone(240, 0.18, 'sawtooth', 0.075, 0.07, 175);
  }

  buy() {
    this.tone(440, 0.08, 'triangle', 0.13, 0);
    this.tone(554, 0.08, 'triangle', 0.13, 0.06);
    this.tone(659, 0.16, 'triangle', 0.15, 0.12);
    this.tone(880, 0.24, 'sine', 0.08, 0.18);
  }

  build() {
    this.noiseBurst(0.03, 600, 0.11, 0);
    this.tone(260, 0.07, 'square', 0.06, 0, 420);
    this.tone(520, 0.12, 'triangle', 0.12, 0.06);
  }

  card() {
    // Crisp card whoosh + flip chime
    this.noiseBurst(0.11, 1800, 0.09, 0);
    this.tone(520, 0.07, 'triangle', 0.1, 0.08);
    this.tone(780, 0.14, 'triangle', 0.11, 0.14);
  }

  jail() {
    // Metallic clang bars
    this.noiseBurst(0.08, 2200, 0.15, 0);
    this.tone(220, 0.2, 'sawtooth', 0.1, 0, 140);
    this.tone(155, 0.35, 'square', 0.09, 0.12, 110);
  }

  win() {
    [523, 659, 784, 1046, 1319].forEach((f, i) =>
      this.tone(f, 0.28, 'triangle', 0.15, i * 0.095)
    );
  }

  bid() {
    this.tone(480, 0.06, 'triangle', 0.1, 0, 620);
  }

  click() {
    this.tone(640, 0.032, 'sine', 0.065, 0, 520);
  }
}

export const sfx = new SoundFX();
