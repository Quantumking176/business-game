// Lightweight Web Audio API sound effects (no external MP3 files needed)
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

  tone(freq, dur = 0.08, type = 'sine', vol = 0.14, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  dice() {
    for (let i = 0; i < 6; i++) {
      this.tone(180 + Math.random() * 240, 0.035, 'square', 0.06, i * 0.055);
    }
  }
  step() { this.tone(360, 0.04, 'triangle', 0.09); }
  cash() {
    this.tone(587, 0.08, 'sine', 0.13, 0);
    this.tone(880, 0.14, 'sine', 0.13, 0.07);
  }
  pay() {
    this.tone(330, 0.09, 'sawtooth', 0.08, 0);
    this.tone(247, 0.14, 'sawtooth', 0.08, 0.08);
  }
  buy() {
    this.tone(440, 0.07, 'triangle', 0.13, 0);
    this.tone(554, 0.07, 'triangle', 0.13, 0.06);
    this.tone(659, 0.14, 'triangle', 0.14, 0.12);
  }
  card() {
    this.tone(520, 0.05, 'triangle', 0.1, 0);
    this.tone(740, 0.08, 'triangle', 0.1, 0.05);
  }
  jail() {
    this.tone(220, 0.15, 'square', 0.1, 0);
    this.tone(165, 0.28, 'square', 0.11, 0.14);
  }
  win() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.15, i * 0.1));
  }
  click() { this.tone(620, 0.03, 'sine', 0.07); }
}

export const sfx = new SoundFX();
