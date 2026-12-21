// Stall-gated contextual hint engine: stays silent while the player makes headway,
// unlocking layered astronomer whispers only once the room has genuinely stalled.

import { updateRoomState } from './state.js';

export const STALL_THRESHOLD_MS = 22000;
export const UNPRODUCTIVE_ACTION_THRESHOLD = 3;

export function getStallReadinessRatio(state, nowMs = Date.now()) {
  if (state.vaultUnsealed) return 0;
  const idleRatio = Math.min(1, Math.max(0, (nowMs - state.lastProgressAtMs) / STALL_THRESHOLD_MS));
  const actionRatio = Math.min(1, state.unproductiveActions / UNPRODUCTIVE_ACTION_THRESHOLD);
  return Math.max(idleRatio, actionRatio);
}

export function isRoomStalled(state, nowMs = Date.now()) {
  if (state.vaultUnsealed) return false;
  return (
    nowMs - state.lastProgressAtMs >= STALL_THRESHOLD_MS ||
    state.unproductiveActions >= UNPRODUCTIVE_ACTION_THRESHOLD
  );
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
      message: `Observatory leads are still fresh — Astrologer’s Hint unlocks once stalled (${remainingSec}s or ${Math.max(1, UNPRODUCTIVE_ACTION_THRESHOLD - state.unproductiveActions)} more checks).`,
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
