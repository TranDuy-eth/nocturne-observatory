// Stall-gated hint engine & procedural Web Audio foley.
export function isRoomStalled(state, nowMs = Date.now()) {
  if (state.vaultUnsealed) return false;
  return (
    nowMs - state.lastProgressAtMs >= STALL_THRESHOLD_MS ||
    state.unproductiveActions >= UNPRODUCTIVE_ACTION_THRESHOLD
  );
}

import { updateRoomState } from './state.js';

export const STALL_THRESHOLD_MS = 45000;
export const UNPRODUCTIVE_ACTION_THRESHOLD = 3;

export function getStallReadinessRatio(state, nowMs = Date.now()) {
  if (state.vaultUnsealed) return 0;
  const idleRatio = Math.min(1, Math.max(0, (nowMs - state.lastProgressAtMs) / STALL_THRESHOLD_MS));
  const actionRatio = Math.min(1, state.unproductiveActions / UNPRODUCTIVE_ACTION_THRESHOLD);
  return Math.max(idleRatio, actionRatio);
}

export function recordProgressPulse(nowMs = Date.now()) {
  updateRoomState({
    lastProgressAtMs: nowMs,
    unproductiveActions: 0,
    hintTierForStage: 0,
  });
}

export function recordUnproductiveAttempt() {
  updateRoomState((prev) => ({
    ...prev,
    unproductiveActions: prev.unproductiveActions + 1,
  }));
}

export function buildContextualStageHints(state) {
  if (!state.seals.seal1) {
    if (!state.spyglassInspected && !state.inventory.includes('brass_key')) {
      return [
        'Examine the Brass Spyglass on the right drafting table — an engraving runs along its drawtube.',
        'The spyglass barrel engraving points to a hollow crimson volume beside the brass ladder’s upper rung.',
      ];
    }
    if (!state.inventory.includes('brass_key')) {
      return [
        'Check the upper mahogany shelf just right of the brass ladder’s top rung for a loose crimson folio.',
        'Pull back De Motu Stellarum on the mahogany shelf to claim the Warded Brass Key.',
      ];
    }
    return [
      'Equip or use the Warded Brass Key on the Locked Mahogany Chest resting on the far-right corner of the desk.',
      'Unlocking the Mahogany Chest disengages Seal I and reveals both the Bronze Astrolabe Ring and the Star Scroll.',
    ];
  }

  if (!state.seals.seal2) {
    if (!state.skylightRevealed) {
      return [
        'Equip the Silver Starlight Lens in your inventory and inspect the Arched Night Skylight above.',
        'Through the lens, three painted constellations reveal exact star counts: Corona (I), Draco (II), and Vela (III).',
      ];
    }
    return [
      'Combine the three Skylight star counts (I·Corona, II·Draco, III·Vela) with the Stopped Wall Clock’s Roman hour hand.',
      'Corona has 4 stars, Draco has 7, Vela has 3, and the Chronometer is frozen on Hour VIII (8) -> enter 4-7-3-8 on the Plinth Strongbox.',
    ];
  }

  return [
    'Mount the Bronze Ring and Gilded Pointer in the center Vault Door socket, then read the Desk Chart, Brass Orrery, and Blackboard.',
    'Align Outer Luna to 240° (Desk Chart), Middle Solis to 120° (Orrery), and Inner Umbra opposite Luna (240° − 180° = 60°), then press Engage.',
  ];
}

export function requestStalledHint(state, nowMs = Date.now()) {
  if (state.vaultUnsealed) {
    return { granted: false, message: 'All three seals stand open — the Solstice Dawn balcony is yours.' };
  }

  if (!isRoomStalled(state, nowMs)) {
    const remainingSec = Math.max(
      1,
      Math.ceil((STALL_THRESHOLD_MS - (nowMs - state.lastProgressAtMs)) / 1000),
    );
    return {
      granted: false,
      message: `Observatory leads are still fresh — Hint is stall-locked (${remainingSec}s or ${Math.max(1, UNPRODUCTIVE_ACTION_THRESHOLD - state.unproductiveActions)} more checks).`,
    };
  }

  const stageHints = buildContextualStageHints(state);
  const tier = Math.min(stageHints.length - 1, state.hintTierForStage);
  const hintText = stageHints[tier];

  updateRoomState((prev) => ({
    ...prev,
    hintsUsed: prev.hintsUsed + 1,
    hintTierForStage: Math.min(stageHints.length - 1, prev.hintTierForStage + 1),
    lastProgressAtMs: nowMs - Math.floor(STALL_THRESHOLD_MS * 0.45),
    unproductiveActions: 1,
    chronicle: `Astrologer’s Whisper: ${hintText}`,
  }));

  return { granted: true, message: hintText };
}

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
    this.playTone({ freq: 240, endFreq: 135, duration: 0.058, type: 'sawtooth', gain: 0.08 });
    this.playTone({ freq: 520, endFreq: 210, duration: 0.032, type: 'triangle', gain: 0.045, delay: 0.028 });
    if (aligned) {
      this.playTone({ freq: 880, duration: 0.16, type: 'sine', gain: 0.11, delay: 0.035 });
    }
  }

  playBoltRetract() {
    this.playTone({ freq: 165, endFreq: 84, duration: 0.19, type: 'sawtooth', gain: 0.11 });
    this.playTone({ freq: 660, duration: 0.18, type: 'triangle', gain: 0.09, delay: 0.08 });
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
    this.playTone({ freq: 118, endFreq: 62, duration: 0.42, type: 'sawtooth', gain: 0.12, delay: 0 });
    [261.63, 329.63, 392.0, 523.25, 659.25].forEach((freq, idx) => {
      this.playTone({ freq, duration: 0.65, type: 'triangle', gain: 0.095, delay: 0.18 + idx * 0.09 });
    });
  }
}

export const soundEngine = new SoundEngine();
