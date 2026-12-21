// Tactile 4-digit Brass Celestial Keypad for Lock II (Iron Plinth Strongbox, code 4738).

import {
  collectArtifact,
  getRoomState,
  TARGET_KEYPAD_CODE,
  unlockSeal,
  updateRoomState,
} from './state.js';
import { soundEngine } from './audio.js';
import { recordProgressPulse, recordUnproductiveAttempt } from './hints.js';

const SLOT_LABELS = ['I · CORONA', 'II · DRACO', 'III · VELA', 'IV · HOUR'];

export function openStrongboxKeypad() {
  soundEngine.playBrassClick(0.95);
  updateRoomState({
    keypadError: false,
    activeInspector: { type: 'keypad' },
  });
}

export function pressKeypadDigit(digitChar) {
  const cur = getRoomState();
  if (cur.strongboxUnlocked) return;
  if (!/^[0-9]$/.test(digitChar)) return;
  if (cur.keypadInput.length >= 4) return;

  soundEngine.playBrassClick(0.92 + Number(digitChar) * 0.03);
  updateRoomState({
    keypadInput: cur.keypadInput + digitChar,
    keypadError: false,
  });
}

export function backspaceKeypadDigit() {
  const cur = getRoomState();
  if (cur.strongboxUnlocked) return;
  soundEngine.playBrassClick(0.76);
  updateRoomState({
    keypadInput: cur.keypadInput.slice(0, -1),
    keypadError: false,
  });
}

export function clearKeypadDigits() {
  const cur = getRoomState();
  if (cur.strongboxUnlocked) return;
  soundEngine.playBrassClick(0.72);
  updateRoomState({
    keypadInput: '',
    keypadError: false,
  });
}

export function submitKeypadSequence(onSealUnlocked) {
  const cur = getRoomState();
  if (cur.strongboxUnlocked) return true;

  if (cur.keypadInput === TARGET_KEYPAD_CODE) {
    soundEngine.playSealUnlockedChord();
    recordProgressPulse();
    updateRoomState({
      strongboxUnlocked: true,
      keypadError: false,
    });
    collectArtifact(
      'gilded_pointer',
      'Strongbox unlocked (4-7-3-8)! Recovered the Gilded Sun-Dial Pointer and Eclipse Alignment Plate.',
    );
    collectArtifact(
      'alignment_plate',
      'Seal II disengaged! Recovered the Gilded Pointer & Eclipse Alignment Plate for the center Vault Astrolabe.',
    );
    unlockSeal(
      'seal2',
      'Seal II disengaged! Mount the Bronze Ring and Gilded Pointer in the center Solstice Vault Door.',
    );
    updateRoomState({
      activeInspector: {
        type: 'clue',
        payload: {
          kicker: 'SEAL II DISENGAGED · IRON STRONGBOX OPEN',
          title: 'Plinth Strongbox Unsealed (4 · 7 · 3 · 8)',
          body: 'Four heavy iron tumblers drop into alignment. Inside the velvet-lined strongbox lie the two final components for the Solstice Vault:',
          parchment:
            '<strong>Recovered:</strong> <em>Gilded Sun-Dial Pointer</em> &amp; <em>Eclipse Alignment Plate</em>.<br/><strong>Three-Ring Syzygy Law:</strong> Align <strong>Outer Luna (240°)</strong> from the Desk Chart, <strong>Middle Solis (120°)</strong> from the Brass Orrery, and <strong>Inner Umbra</strong> directly opposite Luna (<strong>240° − 180° = 60°</strong>).',
        },
      },
    });
    if (onSealUnlocked) onSealUnlocked(0.5, 0.23);
    return true;
  }

  soundEngine.playErrorThud();
  recordUnproductiveAttempt();
  updateRoomState({
    keypadError: true,
    chronicle:
      'Strongbox bolt resists that sequence. Check the 3 Skylight star counts (with the Silver Lens) plus the Stopped Wall Clock hour.',
  });
  return false;
}

export function handleKeypadKeydown(event, onSealUnlocked) {
  if (/^[0-9]$/.test(event.key)) {
    event.preventDefault();
    pressKeypadDigit(event.key);
    return true;
  }
  if (event.key === 'Backspace') {
    event.preventDefault();
    backspaceKeypadDigit();
    return true;
  }
  if (event.key === 'Delete') {
    event.preventDefault();
    clearKeypadDigits();
    return true;
  }
  if (event.key === 'Enter') {
    event.preventDefault();
    submitKeypadSequence(onSealUnlocked);
    return true;
  }
  return false;
}

export function renderKeypadInspectorDom(state, onClose, onSealUnlocked) {
  const card = document.createElement('div');
  card.className = 'inspector-card keypad-card-placement';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'Iron Strongbox 4-Digit Celestial Keypad');

  const slotsHtml = SLOT_LABELS.map((roman, idx) => {
    const ch = state.keypadInput[idx] ?? '_';
    const filled = idx < state.keypadInput.length;
    return `<div class="keypad-digit-slot ${filled ? 'is-filled' : ''} ${state.keypadError ? 'is-error' : ''}">
      <span class="slot-roman">${roman}</span>
      <span class="slot-value">${ch}</span>
    </div>`;
  }).join('');

  const layout = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'UNLOCK'];

  card.innerHTML = `
    <div class="inspector-header">
      <div>
        <span class="inspector-kicker">LOCK II · PLINTH IRON STRONGBOX</span>
        <h2 class="inspector-title">Brass Celestial Keypad</h2>
      </div>
      <button type="button" class="inspector-close" aria-label="Close keypad">✕</button>
    </div>

    <div class="keypad-window" id="keypad-display-slots">${slotsHtml}</div>

    <div class="keypad-grid">
      ${layout
        .map((token) => {
          if (token === 'CLR') {
            return `<button type="button" class="brass-key-btn key-action-clear" data-key="CLR">CLEAR</button>`;
          }
          if (token === 'UNLOCK') {
            return `<button type="button" class="brass-key-btn key-action-enter" data-key="ENTER">UNLOCK ↵</button>`;
          }
          return `<button type="button" class="brass-key-btn" data-key="${token}">${token}</button>`;
        })
        .join('')}
    </div>

    <div class="keypad-cipher-strip">
      <strong>Scroll Order:</strong> [I: Corona ★] · [II: Draco ★] · [III: Vela ★] · [IV: Eclipse Clock Hour].
      <br/><em>Keyboard:</em> <strong>0–9</strong>, <strong>Backspace</strong>, <strong>Enter</strong>.
    </div>
  `;

  card.querySelector('.inspector-close').addEventListener('click', onClose);
  card.querySelectorAll('.brass-key-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.key;
      if (k === 'CLR') clearKeypadDigits();
      else if (k === 'ENTER') submitKeypadSequence(onSealUnlocked);
      else pressKeypadDigit(k);
    });
  });

  return card;
}
