// Reactive state container and deterministic ?shot=1..4 preset hydration for The Nocturne Observatory.

export const TARGET_KEYPAD_CODE = '4738';
export const TARGET_ASTROLABE_DEGREES = Object.freeze({
  outer: 240,  // Luna azimuth (WSW on Desk Celestial Chart)
  middle: 120, // Solis perihelion (Brass Orrery & IV Clock Hand)
  inner: 60,   // Umbra syzygy (Luna - 180 deg = 60 deg)
});

export function createInitialRoomState(nowMs = Date.now()) {
  return {
    startedAtMs: nowMs,
    elapsedSeconds: 0,
    lastProgressAtMs: nowMs,
    unproductiveActions: 0,
    hintsUsed: 0,
    hintTierForStage: 0,
    inspectionsCount: 0,
    soundEnabled: true,
    lampLit: true,
    skylightRevealed: false,
    bookshelfSearched: false,
    spyglassInspected: false,
    blackboardRead: false,
    clockInspected: false,
    orreryInspected: false,
    chartInspected: false,
    mahoganyChestUnlocked: false,
    strongboxUnlocked: false,
    astrolabeMounted: false,
    vaultUnsealed: false,
    seals: {
      seal1: false,
      seal2: false,
      seal3: false,
    },
    inventory: ['starlight_lens'],
    usedArtifacts: [],
    equippedArtifactId: null,
    keypadInput: '',
    keypadError: false,
    astrolabe: {
      outer: 30,
      middle: 210,
      inner: 300,
      selectedRing: 'outer',
    },
    activeInspector: null, // null | { type: 'clue' | 'keypad' | 'astrolabe' | 'victory', payload?: any }
    chronicle:
      'Three celestial seals bar the Solstice Vault (MDCCCXCVII). Every instrument in this chamber answers another.',
  };
}

let state = createInitialRoomState();
const listeners = new Set();

export function getRoomState() {
  return state;
}

export function subscribeState(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function updateRoomState(patchOrUpdater) {
  const next =
    typeof patchOrUpdater === 'function'
      ? patchOrUpdater(state)
      : { ...state, ...patchOrUpdater };
  state = next;
  for (const fn of listeners) fn(state);
  return state;
}

export function resetRoomState(nowMs = Date.now()) {
  state = createInitialRoomState(nowMs);
  for (const fn of listeners) fn(state);
  return state;
}

export function countUnlockedSeals(current = state) {
  return (
    (current.seals.seal1 ? 1 : 0) +
    (current.seals.seal2 ? 1 : 0) +
    (current.seals.seal3 ? 1 : 0)
  );
}

export function hasArtifact(artifactId, current = state) {
  return current.inventory.includes(artifactId);
}

export function collectArtifact(artifactId, chronicleMessage, nowMs = Date.now()) {
  if (state.inventory.includes(artifactId)) return false;
  updateRoomState((prev) => ({
    ...prev,
    inventory: [...prev.inventory, artifactId],
    equippedArtifactId: prev.equippedArtifactId ?? artifactId,
    lastProgressAtMs: nowMs,
    unproductiveActions: 0,
    hintTierForStage: 0,
    chronicle: chronicleMessage ?? prev.chronicle,
  }));
  return true;
}

export function equipArtifact(artifactId) {
  updateRoomState((prev) => ({
    ...prev,
    equippedArtifactId: prev.equippedArtifactId === artifactId ? null : artifactId,
  }));
}

export function markArtifactUsed(artifactId) {
  updateRoomState((prev) => ({
    ...prev,
    usedArtifacts: prev.usedArtifacts.includes(artifactId)
      ? prev.usedArtifacts
      : [...prev.usedArtifacts, artifactId],
  }));
}

export function unlockSeal(sealKey, chronicleMessage, nowMs = Date.now()) {
  updateRoomState((prev) => ({
    ...prev,
    seals: { ...prev.seals, [sealKey]: true },
    lastProgressAtMs: nowMs,
    unproductiveActions: 0,
    hintTierForStage: 0,
    chronicle: chronicleMessage ?? prev.chronicle,
  }));
}

export function applyShotState(shotParam, nowMs = Date.now()) {
  const base = createInitialRoomState(nowMs);

  if (shotParam === '1' || shotParam === 'start') {
    state = {
      ...base,
      elapsedSeconds: 14,
    };
  } else if (shotParam === '2' || shotParam === 'keypad') {
    state = {
      ...base,
      elapsedSeconds: 98,
      inspectionsCount: 6,
      spyglassInspected: true,
      bookshelfSearched: true,
      blackboardRead: true,
      clockInspected: true,
      skylightRevealed: true,
      mahoganyChestUnlocked: true,
      seals: { seal1: true, seal2: false, seal3: false },
      inventory: ['starlight_lens', 'brass_key', 'astrolabe_ring', 'star_scroll'],
      usedArtifacts: ['brass_key'],
      equippedArtifactId: 'starlight_lens',
      keypadInput: '473',
      activeInspector: { type: 'keypad' },
      chronicle:
        'Starlight Lens reveals Corona (4★), Draco (7★), and Vela (3★); the Solstice Clock stands frozen at Hour VIII.',
    };
  } else if (shotParam === '3' || shotParam === 'astrolabe') {
    state = {
      ...base,
      elapsedSeconds: 184,
      inspectionsCount: 12,
      spyglassInspected: true,
      bookshelfSearched: true,
      blackboardRead: true,
      clockInspected: true,
      skylightRevealed: true,
      orreryInspected: true,
      chartInspected: true,
      mahoganyChestUnlocked: true,
      strongboxUnlocked: true,
      astrolabeMounted: true,
      seals: { seal1: true, seal2: true, seal3: false },
      inventory: [
        'starlight_lens',
        'brass_key',
        'astrolabe_ring',
        'star_scroll',
        'gilded_pointer',
        'alignment_plate',
      ],
      usedArtifacts: ['brass_key', 'astrolabe_ring', 'gilded_pointer'],
      equippedArtifactId: 'alignment_plate',
      keypadInput: '4738',
      astrolabe: {
        outer: 240,
        middle: 120,
        inner: 30,
        selectedRing: 'inner',
      },
      activeInspector: { type: 'astrolabe' },
      chronicle:
        'Outer Luna (240°) and Middle Solis (120°) locked in detent. Deduce Inner Umbra (Luna − 180°) to unseal the vault.',
    };
  } else if (shotParam === '4' || shotParam === 'escaped' || shotParam === 'end') {
    state = {
      ...base,
      elapsedSeconds: 226,
      inspectionsCount: 15,
      spyglassInspected: true,
      bookshelfSearched: true,
      blackboardRead: true,
      clockInspected: true,
      skylightRevealed: true,
      orreryInspected: true,
      chartInspected: true,
      mahoganyChestUnlocked: true,
      strongboxUnlocked: true,
      astrolabeMounted: true,
      vaultUnsealed: true,
      seals: { seal1: true, seal2: true, seal3: true },
      inventory: [
        'starlight_lens',
        'brass_key',
        'astrolabe_ring',
        'star_scroll',
        'gilded_pointer',
        'alignment_plate',
      ],
      usedArtifacts: ['brass_key', 'astrolabe_ring', 'gilded_pointer'],
      equippedArtifactId: null,
      keypadInput: '4738',
      astrolabe: {
        outer: 240,
        middle: 120,
        inner: 60,
        selectedRing: 'inner',
      },
      activeInspector: { type: 'victory' },
      chronicle:
        'Syzygy achieved (240° · 120° · 60°)! All three golden vault bolts retract — the Solstice Dawn awaits beyond.',
    };
  } else {
    return null;
  }

  for (const fn of listeners) fn(state);
  return state;
}
