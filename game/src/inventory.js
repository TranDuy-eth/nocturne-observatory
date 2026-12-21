// Obsidian-and-brass 6-slot artifact inventory dock with [1]-[6] hotkeys and active tool pairing.

import { ARTIFACTS, getArtifactById, renderArtifactSvgIcon } from './roomData.js';
import { equipArtifact, updateRoomState } from './state.js';
import { soundEngine } from './audio.js';

export function getEquippedArtifact(state) {
  if (!state.equippedArtifactId) return null;
  return getArtifactById(state.equippedArtifactId);
}

export function handleInventorySlotAction(slotIndex, state) {
  const artifactId = state.inventory[slotIndex];
  if (!artifactId) return null;
  const artifact = getArtifactById(artifactId);
  if (!artifact) return null;

  soundEngine.playBrassClick(1.12);
  const willEquip = state.equippedArtifactId !== artifactId;
  equipArtifact(artifactId);

  updateRoomState({
    chronicle: willEquip
      ? `Equipped ${artifact.name}: ${artifact.description}`
      : `Stowed ${artifact.name}.`,
  });

  return artifact;
}

export function renderInventoryDock(slotsContainer, equippedBadgeEl, state, onSlotClick) {
  if (!slotsContainer) return;

  const equipped = getEquippedArtifact(state);
  if (equippedBadgeEl) {
    if (equipped) {
      equippedBadgeEl.textContent = `ACTIVE: ${equipped.name.toUpperCase()} [CLICK TARGET]`;
      equippedBadgeEl.classList.add('has-item');
    } else {
      equippedBadgeEl.textContent = `RECOVERED ${state.inventory.length} / ${ARTIFACTS.length} · [1-6] EQUIP`;
      equippedBadgeEl.classList.remove('has-item');
    }
  }

  slotsContainer.innerHTML = '';
  for (let i = 0; i < ARTIFACTS.length; i++) {
    const artifactId = state.inventory[i] ?? null;
    const artifact = artifactId ? getArtifactById(artifactId) : null;
    const isEquipped = Boolean(artifactId && state.equippedArtifactId === artifactId);
    const isUsed = Boolean(artifactId && state.usedArtifacts.includes(artifactId));

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('role', 'listitem');
    btn.dataset.slotIndex = String(i);
    if (artifact) btn.dataset.artifactId = artifact.id;

    btn.className = [
      'inv-slot',
      artifact ? 'is-collected' : 'is-empty',
      isEquipped ? 'is-equipped' : '',
    ]
      .filter(Boolean)
      .join(' ');

    btn.title = artifact
      ? `${artifact.name} — ${artifact.description}`
      : `Empty Artifact Slot [${i + 1}]`;

    btn.innerHTML = `
      <span class="inv-hotkey">${isUsed ? '✓' : i + 1}</span>
      <span class="inv-icon-wrap">${renderArtifactSvgIcon(artifactId)}</span>
      <span class="inv-item-label">${artifact ? artifact.shortName : 'Unclaimed'}</span>
    `;

    if (artifact) {
      btn.addEventListener('click', () => onSlotClick(i));
    } else {
      btn.disabled = true;
    }
    slotsContainer.appendChild(btn);
  }
}
