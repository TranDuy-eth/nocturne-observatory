// 100% offline procedural Web Audio API foley synthesizer for weighted clockwork, brass, and vault bolts.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
  }

  ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone({ freq = 440, endFreq = null, duration = 0.09, type = 'triangle', gain = 0.12, delay = 0 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    }
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.008);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.015);
  }

  playBrassClick(pitchScale = 1) {
    this.playTone({ freq: 920 * pitchScale, endFreq: 310 * pitchScale, duration: 0.048, type: 'triangle', gain: 0.11 });
    this.playTone({ freq: 1840 * pitchScale, endFreq: 640 * pitchScale, duration: 0.025, type: 'sine', gain: 0.05 });
  }

  playArtifactPickup() {
    this.playTone({ freq: 523.25, duration: 0.11, type: 'sine', gain: 0.11, delay: 0 });
    this.playTone({ freq: 659.25, duration: 0.13, type: 'sine', gain: 0.11, delay: 0.06 });
    this.playTone({ freq: 783.99, duration: 0.18, type: 'triangle', gain: 0.1, delay: 0.12 });
  }

  playStarlightChime() {
    [784, 987.77, 1174.66, 1567.98].forEach((freq, idx) => {
      this.playTone({ freq, duration: 0.24, type: 'sine', gain: 0.075, delay: idx * 0.055 });
    });
  }

  playGearRatchet(aligned = false) {
    this.playTone({ freq: 240, endFreq: 135, duration: 0.055, type: 'sawtooth', gain: 0.075 });
    if (aligned) {
      this.playTone({ freq: 880, duration: 0.14, type: 'sine', gain: 0.1, delay: 0.03 });
    }
  }

  playErrorThud() {
    this.playTone({ freq: 185, endFreq: 98, duration: 0.16, type: 'sawtooth', gain: 0.11, delay: 0 });
    this.playTone({ freq: 150, endFreq: 82, duration: 0.18, type: 'sawtooth', gain: 0.11, delay: 0.12 });
  }

  playSealUnlockedChord() {
    [392.0, 493.88, 587.33, 783.99].forEach((freq, idx) => {
      this.playTone({ freq, duration: 0.36, type: 'triangle', gain: 0.1, delay: idx * 0.07 });
    });
  }

  playVaultEscapeFanfare() {
    // Low bronze bolt retraction followed by warm Solstice major chord
    this.playTone({ freq: 118, endFreq: 62, duration: 0.42, type: 'sawtooth', gain: 0.12, delay: 0 });
    [261.63, 329.63, 392.0, 523.25, 659.25].forEach((freq, idx) => {
      this.playTone({ freq, duration: 0.65, type: 'triangle', gain: 0.095, delay: 0.18 + idx * 0.09 });
    });
  }
}

export const soundEngine = new SoundEngine();
