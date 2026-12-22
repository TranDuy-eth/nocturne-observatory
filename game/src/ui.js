// Inventory dock, hotspots, HUD & victory plaque.
export function renderInventoryDock(slotsEl, badgeEl, state, onClick) {
  if (!slotsEl) return;

  const equipped = getEquippedArtifact(state);
  if (badgeEl) {
    if (equipped) {
      badgeEl.textContent = `ACTIVE: ${equipped.name.toUpperCase()} [CLICK TARGET]`;
      badgeEl.classList.add('has-item');
    } else {
      badgeEl.textContent = `RECOVERED ${state.inventory.length} / ${ARTIFACTS.length} · [1-6] EQUIP`;
      badgeEl.classList.remove('has-item');
    }
  }

  slotsEl.innerHTML = '';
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
      btn.addEventListener('click', () => onClick(i));
    } else {
      btn.disabled = true;
    }
    slotsEl.appendChild(btn);
  }
}

import {
  ARTIFACTS,
  getArtifactById,
  renderArtifactSvgIcon,
  ROOM_HOTSPOTS,
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from './puzzles.js';
import { countUnlockedSeals, equipArtifact, updateRoomState } from './state.js';
import { isRoomStalled, soundEngine } from './hintsAndAudio.js';
import { renderBrassKeypad } from './keypad.js';
import { renderAstrolabeDial } from './astrolabe.js';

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

export function formatDurationClock(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export class UIController {
  constructor(elements, callbacks) {
    this.el = elements;
    this.cb = callbacks;
    this.toastTimer = null;
    this.lastInspectorSig = '';
    this.mountHotspots();
  }

  mountHotspots() {
    const layer = this.el.hotspotLayer;
    if (!layer) return;
    layer.innerHTML = '';

    for (const spot of ROOM_HOTSPOTS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'room-hotspot';
      btn.dataset.hotspotId = spot.id;
      btn.setAttribute('aria-label', spot.label);
      btn.style.left = `${((spot.x / STAGE_WIDTH) * 100).toFixed(3)}%`;
      btn.style.top = `${((spot.y / STAGE_HEIGHT) * 100).toFixed(3)}%`;
      btn.style.width = `${((spot.w / STAGE_WIDTH) * 100).toFixed(3)}%`;
      btn.style.height = `${((spot.h / STAGE_HEIGHT) * 100).toFixed(3)}%`;

      btn.addEventListener('mouseenter', () => this.showTooltip(spot));
      btn.addEventListener('mouseleave', () => this.hideTooltip());
      btn.addEventListener('focus', () => this.showTooltip(spot));
      btn.addEventListener('blur', () => this.hideTooltip());
      btn.addEventListener('click', () => {
        this.hideTooltip();
        this.cb.onHotspotClick(spot.id);
      });

      layer.appendChild(btn);
    }
  }

  showTooltip(spot) {
    const tip = this.el.tooltip;
    if (!tip) return;
    tip.textContent = spot.label;
    const cx = ((spot.x + spot.w / 2) / STAGE_WIDTH) * 100;
    const topPct = (Math.max(54, spot.y - 10) / STAGE_HEIGHT) * 100;
    tip.style.left = `${Math.min(86, Math.max(14, cx))}%`;
    tip.style.top = `${topPct}%`;
    tip.style.transform = 'translate(-50%, -100%)';
    tip.classList.remove('is-hidden');
  }

  hideTooltip() {
    if (this.el.tooltip) this.el.tooltip.classList.add('is-hidden');
  }

  showChronicleToast(message, durationMs = 3200) {
    const banner = this.el.toastBanner;
    if (!banner) return;
    banner.textContent = message;
    banner.classList.remove('is-hidden');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      banner.classList.add('is-hidden');
    }, durationMs);
  }

  closeInspector() {
    soundEngine.playBrassClick(0.78);
    updateRoomState({ activeInspector: null });
  }

  renderClueCardDom(payload) {
    const card = document.createElement('div');
    card.className = 'inspector-card clue-card-placement';
    card.setAttribute('role', 'dialog');
    card.innerHTML = `
      <div class="inspector-header">
        <div>
          <span class="inspector-kicker">${payload.kicker}</span>
          <h2 class="inspector-title">${payload.title}</h2>
        </div>
        <button type="button" class="inspector-close" aria-label="Close inspection">✕</button>
      </div>
      <p class="inspector-body-text">${payload.body}</p>
      <div class="clue-parchment">${payload.parchment}</div>
      <button type="button" class="action-btn-primary">CONTINUE OBSERVATION</button>
    `;
    const dismiss = () => this.closeInspector();
    card.querySelector('.inspector-close').addEventListener('click', dismiss);
    card.querySelector('.action-btn-primary').addEventListener('click', dismiss);
    return card;
  }

  renderVictoryPlaqueDom(state) {
    const card = document.createElement('aside');
    card.className = 'inspector-card victory-plaque-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', 'Solstice Vault Unsealed Victory Summary');
    card.innerHTML = `
      <span class="victory-badge">SEALS 3/3 · ESCAPED</span>
      <h2 class="inspector-title victory-title">The Solstice Dawn</h2>
      <div class="victory-stats">
        <div class="victory-stat-box">
          <span class="stat-val">${formatDurationClock(state.elapsedSeconds)}</span>
          <span class="stat-lbl">TIME</span>
        </div>
        <div class="victory-stat-box">
          <span class="stat-val">${state.inspectionsCount}</span>
          <span class="stat-lbl">CHECKS</span>
        </div>
        <div class="victory-stat-box">
          <span class="stat-val">${state.hintsUsed}</span>
          <span class="stat-lbl">HINTS</span>
        </div>
      </div>
      <ul class="victory-checklist">
        <li>✓ I · Mahogany Chest</li>
        <li>✓ II · Strongbox (4738)</li>
        <li>✓ III · Syzygy (240°·120°·60°)</li>
      </ul>
      <button type="button" class="action-btn-primary victory-btn" id="btn-play-again">PLAY AGAIN [R]</button>
    `;
    card.querySelector('#btn-play-again').addEventListener('click', () => this.cb.onReset());
    return card;
  }

  syncHudAndInspectors(state, nowMs = Date.now()) {
    // 100% same-room continuity: keep #room-backdrop-closed ALWAYS visible!
    this.el.backdropClosed.classList.remove('is-hidden');
    this.el.vaultPortalWindow.classList.toggle('is-hidden', !state.vaultUnsealed);
    this.el.hotspotLayer.classList.toggle('is-hidden', state.vaultUnsealed);

    this.el.hotspotLayer.querySelectorAll('.room-hotspot').forEach((btn) => {
      const id = btn.dataset.hotspotId;
      const spot = ROOM_HOTSPOTS.find((s) => s.id === id);
      const resolved =
        (id === 'spyglass' && state.spyglassInspected) ||
        (id === 'bookshelf' && state.inventory.includes('brass_key')) ||
        (id === 'mahogany_chest' && state.mahoganyChestUnlocked) ||
        (id === 'skylight' && state.skylightRevealed) ||
        (id === 'strongbox' && state.strongboxUnlocked);
      btn.classList.toggle('is-resolved', resolved);
      btn.classList.toggle(
        'is-target-match',
        Boolean(spot?.acceptsArtifact && spot.acceptsArtifact === state.equippedArtifactId && !resolved),
      );
    });

    const unlockedCount = countUnlockedSeals(state);
    this.el.sealCountText.textContent = state.vaultUnsealed ? '3 / 3 OPEN' : `${unlockedCount} / 3`;
    this.el.sealPipsHud.querySelectorAll('.seal-pip').forEach((pip) => {
      const idx = pip.dataset.seal;
      pip.classList.toggle('is-unlocked', Boolean(state.seals[`seal${idx}`]));
    });

    const stalled = isRoomStalled(state, nowMs);
    this.el.btnHint.classList.toggle('hint-ready', stalled);
    this.el.hintBtnLabel.textContent = stalled ? 'HINT READY' : 'HINT · STALL-LOCKED';

    this.el.soundBtnLabel.textContent = state.soundEnabled ? 'SOUND ON' : 'MUTED';
    this.el.btnSound.setAttribute('aria-pressed', String(state.soundEnabled));

    this.el.chronicleText.textContent = state.chronicle;
    this.el.timerReadout.textContent = formatDurationClock(state.elapsedSeconds);

    const sig = JSON.stringify({
      ins: state.activeInspector,
      kp: state.keypadInput,
      kpErr: state.keypadError,
      ast: state.astrolabe,
      esc: state.vaultUnsealed,
    });
    if (sig === this.lastInspectorSig) return;
    this.lastInspectorSig = sig;

    const layer = this.el.inspectorLayer;
    layer.innerHTML = '';
    if (!state.activeInspector) {
      layer.classList.remove('is-active');
      return;
    }

    layer.classList.toggle(
      'is-active',
      state.activeInspector.type !== 'victory' && state.activeInspector.type !== 'astrolabe',
    );

    if (state.activeInspector.type === 'clue') {
      layer.appendChild(this.renderClueCardDom(state.activeInspector.payload));
    } else if (state.activeInspector.type === 'keypad') {
      layer.appendChild(
        renderBrassKeypad(state, () => this.closeInspector(), this.cb.onSealPulse),
      );
    } else if (state.activeInspector.type === 'astrolabe') {
      layer.appendChild(
        renderAstrolabeDial(state, () => this.closeInspector(), this.cb.onVaultEscaped),
      );
    } else if (state.activeInspector.type === 'victory') {
      layer.appendChild(this.renderVictoryPlaqueDom(state));
    }
  }
}
