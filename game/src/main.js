// Main bootstrap, keyboard controller, and 60fps loop for The Nocturne Observatory.

import {
  applyShotState,
  getRoomState,
  resetRoomState,
  subscribeState,
  updateRoomState,
} from './state.js';
import { renderDiegeticRoomSvg } from './clockAndSkylight.js';
import { handleInventorySlotAction, renderInventoryDock } from './inventory.js';
import { requestStalledHint } from './hints.js';
import { soundEngine } from './audio.js';
import { AtmosphereRenderer } from './atmosphere.js';
import { inspectHotspot } from './puzzles.js';
import { handleKeypadKeydown } from './starKeypad.js';
import { handleAstrolabeKeydown } from './astrolabeDial.js';
import { UIController } from './ui.js';

export function bootNocturneObservatory() {
  const elements = {
    backdropClosed: document.getElementById('room-backdrop-closed'),
    backdropOpen: document.getElementById('room-backdrop-open'),
    roomOverlaySvg: document.getElementById('room-overlay-svg'),
    atmosphereCanvas: document.getElementById('atmosphere-canvas'),
    hotspotLayer: document.getElementById('hotspot-layer'),
    tooltip: document.getElementById('hotspot-tooltip'),
    inspectorLayer: document.getElementById('inspector-layer'),
    toastBanner: document.getElementById('toast-banner'),
    sealPipsHud: document.getElementById('seal-pips-hud'),
    sealCountText: document.getElementById('seal-count-text'),
    btnHint: document.getElementById('btn-hint'),
    hintBtnLabel: document.getElementById('hint-btn-label'),
    btnSound: document.getElementById('btn-sound'),
    soundBtnLabel: document.getElementById('sound-btn-label'),
    btnReset: document.getElementById('btn-reset'),
    inventorySlots: document.getElementById('inventory-slots'),
    equippedIndicator: document.getElementById('equipped-indicator'),
    chronicleText: document.getElementById('chronicle-text'),
    timerReadout: document.getElementById('timer-readout'),
  };

  const atmosphere = new AtmosphereRenderer(elements.atmosphereCanvas);

  const triggerSealPulse = (nx = 0.5, ny = 0.25) => {
    atmosphere.triggerSealPulseWave(nx, ny, 'rgba(80, 239, 184, 0.9)');
  };

  const triggerEscapePulses = () => {
    atmosphere.triggerSealPulseWave(0.5, 0.52, 'rgba(255, 224, 140, 0.92)');
    atmosphere.triggerSealPulseWave(0.58, 0.48, 'rgba(80, 239, 184, 0.85)');
  };

  const handleReset = () => {
    soundEngine.playBrassClick(0.9);
    resetRoomState();
    ui.showChronicleToast('Observatory reset to Solstice Lockdown.');
  };

  const ui = new UIController(elements, {
    onHotspotClick: (spotId) => inspectHotspot(spotId, { onSealPulse: triggerSealPulse }),
    onSealPulse: triggerSealPulse,
    onVaultEscaped: triggerEscapePulses,
    onReset: handleReset,
  });

  // Backdrop click outside an inspector card closes non-victory inspectors
  elements.inspectorLayer.addEventListener('click', (ev) => {
    if (ev.target === elements.inspectorLayer && getRoomState().activeInspector?.type !== 'victory') {
      ui.closeInspector();
    }
  });

  elements.btnHint.addEventListener('click', () => {
    const res = requestStalledHint(getRoomState());
    if (res.granted) soundEngine.playStarlightChime();
    else soundEngine.playBrassClick(0.82);
    ui.showChronicleToast(res.message, 4400);
    ui.syncHudAndInspectors(getRoomState());
  });

  elements.btnSound.addEventListener('click', () => {
    const nextSound = !getRoomState().soundEnabled;
    soundEngine.setEnabled(nextSound);
    if (nextSound) soundEngine.playBrassClick(1.1);
    updateRoomState({ soundEnabled: nextSound });
  });

  elements.btnReset.addEventListener('click', handleReset);

  const renderAll = (currentState) => {
    renderDiegeticRoomSvg(elements.roomOverlaySvg, currentState);
    renderInventoryDock(
      elements.inventorySlots,
      elements.equippedIndicator,
      currentState,
      (slotIdx) => handleInventorySlotAction(slotIdx, getRoomState()),
    );
    ui.syncHudAndInspectors(currentState);
  };

  subscribeState(renderAll);

  // Deterministic ?shot=1|2|3|4 preset hydration for real in-browser screenshot verification
  const params = new URLSearchParams(window.location.search);
  const shotParam = params.get('shot');
  const lockTimer = Boolean(shotParam);
  if (shotParam) {
    applyShotState(shotParam);
  }
  renderAll(getRoomState());

  bindKeyboardShortcuts(ui, triggerSealPulse, triggerEscapePulses, handleReset);

  // 1-second chronicle clock tick (paused when deterministic ?shot= preset is active)
  if (!lockTimer) {
    setInterval(() => {
      const cur = getRoomState();
      if (!cur.vaultUnsealed) {
        updateRoomState({ elapsedSeconds: cur.elapsedSeconds + 1 });
      }
    }, 1000);
  }

  const runAnimationLoop = (nowMs) => {
    atmosphere.renderAtmosphereFrame(getRoomState(), nowMs * 0.001);
    requestAnimationFrame(runAnimationLoop);
  };
  requestAnimationFrame(runAnimationLoop);
}

export function bindKeyboardShortcuts(ui, onSealPulse, onVaultEscaped, onReset) {
  window.addEventListener('keydown', (event) => {
    const cur = getRoomState();

    if (event.key === 'Escape' && cur.activeInspector && cur.activeInspector.type !== 'victory') {
      event.preventDefault();
      ui.closeInspector();
      return;
    }

    if (cur.activeInspector?.type === 'keypad') {
      if (handleKeypadKeydown(event, onSealPulse)) return;
    }

    if (cur.activeInspector?.type === 'astrolabe') {
      if (handleAstrolabeKeydown(event, onVaultEscaped)) return;
    }

    if (!cur.activeInspector && /^[1-6]$/.test(event.key)) {
      const idx = Number(event.key) - 1;
      handleInventorySlotAction(idx, cur);
      return;
    }

    if (event.key === 'h' || event.key === 'H') {
      const res = requestStalledHint(cur);
      ui.showChronicleToast(res.message, 4200);
      ui.syncHudAndInspectors(getRoomState());
      return;
    }

    if (event.key === 'm' || event.key === 'M') {
      const nextSound = !cur.soundEnabled;
      soundEngine.setEnabled(nextSound);
      updateRoomState({ soundEnabled: nextSound });
      return;
    }

    if ((event.key === 'r' || event.key === 'R') && (cur.vaultUnsealed || !cur.activeInspector)) {
      onReset();
    }
  });
}

bootNocturneObservatory();
