// Concentric bronze astrolabe dial with detent inertia.
export function renderAstrolabeDial(state, onClose, onEscaped) {
  const panel = document.createElement('section');
  panel.className = 'inspector-card astrolabe-dial-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Solstice Vault Bronze Astrolabe Dial');

  const { outer, middle, inner, selectedRing } = state.astrolabe;
  const alignment = verifySyzygyAlignment(state.astrolabe);
  const ringSpecs = [
    { key: 'outer', label: '☾ LUNA', deg: outer, aligned: alignment.outerAligned },
    { key: 'middle', label: '☉ SOLIS', deg: middle, aligned: alignment.middleAligned },
    { key: 'inner', label: '⊕ UMBRA', deg: inner, aligned: alignment.innerAligned },
  ];

  panel.innerHTML = `
    <div class="inspector-header astrolabe-compact-hdr">
      <div>
        <span class="inspector-kicker">LOCK III · VAULT RECESS</span>
        <h2 class="inspector-title">Concentric Bronze Astrolabe</h2>
      </div>
      <div class="astrolabe-hdr-right">
        <span class="sync-gauge ${alignment.syncCount === 3 ? 'is-synced' : ''}" id="astrolabe-sync-gauge">
          SYNC ${alignment.syncCount}/3
        </span>
        <button type="button" class="inspector-close" aria-label="Close astrolabe">✕</button>
      </div>
    </div>

    <div class="astrolabe-compact-body">
      <div class="astrolabe-wheel-stage">
        ${buildAstrolabeWheelSvg(state.astrolabe, alignment)}
      </div>

      <div class="astrolabe-side-controls">
        <div class="ring-controls-stack">
          ${ringSpecs
            .map(
              (r) => `
            <div class="ring-selector-card ${selectedRing === r.key ? 'is-selected' : ''} ${r.aligned ? 'is-aligned' : ''}" data-ring-select="${r.key}">
              <div class="ring-row-top">
                <span class="ring-name">${r.label}</span>
                <span class="ring-deg">${r.deg}°</span>
              </div>
              <div class="ring-step-btns">
                <button type="button" class="ring-step-btn" data-ring="${r.key}" data-step="-1" aria-label="Rotate ${r.label} counter-clockwise">◀</button>
                <button type="button" class="ring-step-btn" data-ring="${r.key}" data-step="1" aria-label="Rotate ${r.label} clockwise">▶</button>
              </div>
            </div>`,
            )
            .join('')}
        </div>

        <button type="button" class="action-btn-primary astrolabe-engage-btn" id="btn-engage-astrolabe">
          ENGAGE BOLTS ↵
        </button>
      </div>
    </div>
  `;

  // Apply spring-damped angular inertia recoil from previous angles on next frame
  const prevSnapshot = { ...lastRenderedAngles };
  lastRenderedAngles = { outer, middle, inner };
  requestAnimationFrame(() => {
    for (const key of RING_ORDER) {
      const rotor = panel.querySelector(`[data-rotor="${key}"]`);
      if (!rotor) continue;
      const fromDeg = prevSnapshot[key];
      const toDeg = state.astrolabe[key];
      if (fromDeg !== toDeg) {
        rotor.style.transition = 'none';
        rotor.style.transform = `rotate(${fromDeg}deg)`;
        rotor.getBoundingClientRect();
        rotor.style.transition = 'transform 260ms cubic-bezier(0.22, 1.38, 0.36, 1)';
        rotor.style.transform = `rotate(${toDeg}deg)`;
      } else {
        rotor.style.transform = `rotate(${toDeg}deg)`;
      }
    }
  });

  panel.querySelector('.inspector-close').addEventListener('click', onClose);
  panel.querySelector('#btn-engage-astrolabe').addEventListener('click', () => {
    engageVaultAstrolabeBolts(onEscaped);
  });

  panel.querySelectorAll('[data-ring-select]').forEach((cardEl) => {
    cardEl.addEventListener('click', (ev) => {
      if (ev.target.closest('.ring-step-btn')) return;
      selectAstrolabeRing(cardEl.dataset.ringSelect);
    });
  });

  panel.querySelectorAll('.ring-step-btn').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      btn.classList.remove('is-detent-kick');
      void btn.offsetWidth;
      btn.classList.add('is-detent-kick');
      stepActiveRingBySector(Number(btn.dataset.step), btn.dataset.ring);
    });
  });

  const svgWheel = panel.querySelector('#astrolabe-wheel-svg');
  let draggingRing = null;

  const angleAndRadiusFromPointer = (clientX, clientY) => {
    const rect = svgWheel.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = ((clientX - cx) / rect.width) * 360;
    const dy = ((clientY - cy) / rect.height) * 360;
    const dist = Math.hypot(dx, dy);
    const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    return { dist, angleDeg };
  };

  svgWheel.addEventListener('pointerdown', (ev) => {
    const { dist, angleDeg } = angleAndRadiusFromPointer(ev.clientX, ev.clientY);
    draggingRing = dist > 103 ? 'outer' : dist > 64 ? 'middle' : 'inner';
    svgWheel.setPointerCapture(ev.pointerId);
    rotateAstrolabeRing(draggingRing, angleDeg);
  });

  svgWheel.addEventListener('pointermove', (ev) => {
    if (!draggingRing) return;
    const { angleDeg } = angleAndRadiusFromPointer(ev.clientX, ev.clientY);
    rotateAstrolabeRing(draggingRing, angleDeg);
  });

  svgWheel.addEventListener('pointerup', () => {
    draggingRing = null;
  });

  return panel;
}

import { getRoomState, markArtifactUsed, unlockSeal, updateRoomState } from './state.js';
import { getRequiredAstrolabeAngles, verifySyzygyAlignment } from './puzzles.js';
import { soundEngine, recordProgressPulse, recordUnproductiveAttempt } from './hintsAndAudio.js';

const RING_ORDER = ['outer', 'middle', 'inner'];
const COMPASS_DIRS = ['0°N', '30°', '60°', '90°E', '120°', '150°', '180°S', '210°', '240°', '270°W', '300°', '330°'];
let lastRenderedAngles = { outer: 240, middle: 120, inner: 30 };

export function normalizeSectorDegrees(deg) {
  const snapped = Math.round(deg / 30) * 30;
  return ((snapped % 360) + 360) % 360;
}

export function openVaultAstrolabeDial() {
  markArtifactUsed('astrolabe_ring');
  markArtifactUsed('gilded_pointer');
  const cur = getRoomState();
  lastRenderedAngles = { ...cur.astrolabe };
  soundEngine.playGearRatchet(true);
  updateRoomState({
    astrolabeMounted: true,
    activeInspector: { type: 'astrolabe' },
  });
}

export function selectAstrolabeRing(ringKey) {
  if (!RING_ORDER.includes(ringKey)) return;
  soundEngine.playBrassClick(1.08);
  updateRoomState((prev) => ({
    ...prev,
    astrolabe: { ...prev.astrolabe, selectedRing: ringKey },
  }));
}

export function rotateAstrolabeRing(ringKey, targetDeg) {
  const cur = getRoomState();
  if (cur.vaultUnsealed) return;
  const nextDeg = normalizeSectorDegrees(targetDeg);
  if (cur.astrolabe[ringKey] === nextDeg) return;

  const req = getRequiredAstrolabeAngles();
  soundEngine.playGearRatchet(nextDeg === req[ringKey]);

  updateRoomState((prev) => ({
    ...prev,
    astrolabe: {
      ...prev.astrolabe,
      [ringKey]: nextDeg,
      selectedRing: ringKey,
    },
  }));
}

export function stepActiveRingBySector(deltaSectors, explicitRing = null) {
  const cur = getRoomState();
  const ringKey = explicitRing ?? cur.astrolabe.selectedRing;
  const nextDeg = normalizeSectorDegrees(cur.astrolabe[ringKey] + deltaSectors * 30);
  rotateAstrolabeRing(ringKey, nextDeg);
}

export function engageVaultAstrolabeBolts(onVaultEscaped) {
  const cur = getRoomState();
  const { outer, middle, inner } = cur.astrolabe;
  const alignment = verifySyzygyAlignment(cur.astrolabe);

  if (alignment.solved) {
    soundEngine.playVaultEscapeFanfare();
    recordProgressPulse();
    unlockSeal(
      'seal3',
      'Syzygy achieved (240° · 120° · 60°)! Both bronze vault leaves swing open onto the Solstice Dawn balcony.',
    );
    updateRoomState({
      vaultUnsealed: true,
      activeInspector: { type: 'victory' },
    });
    if (onVaultEscaped) onVaultEscaped();
    return true;
  }

  soundEngine.playErrorThud();
  recordUnproductiveAttempt();
  updateRoomState({
    chronicle: `Vault bolts bind at (${outer}° · ${middle}° · ${inner}°). Follow the diegetic sightlines: Luna 240°, Solis 120°, Umbra = Luna − 180°.`,
  });
  return false;
}

export function handleAstrolabeKeydown(event, onVaultEscaped) {
  const cur = getRoomState();
  const idx = RING_ORDER.indexOf(cur.astrolabe.selectedRing);
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    stepActiveRingBySector(-1);
    return true;
  }
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    stepActiveRingBySector(1);
    return true;
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault();
    selectAstrolabeRing(RING_ORDER[(idx + 2) % 3]);
    return true;
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    selectAstrolabeRing(RING_ORDER[(idx + 1) % 3]);
    return true;
  }
  if (event.key === 'Enter') {
    event.preventDefault();
    engageVaultAstrolabeBolts(onVaultEscaped);
    return true;
  }
  return false;
}

function buildAstrolabeWheelSvg(astrolabe, alignment) {
  const { outer, middle, inner, selectedRing } = astrolabe;
  const bezelLabels = COMPASS_DIRS.map((lbl, i) => {
    const rad = ((i * 30 - 90) * Math.PI) / 180;
    const x = (180 + Math.cos(rad) * 160).toFixed(1);
    const y = (180 + Math.sin(rad) * 160 + 3.4).toFixed(1);
    const tick1X = (180 + Math.cos(rad) * 134).toFixed(1);
    const tick1Y = (180 + Math.sin(rad) * 134).toFixed(1);
    const tick2X = (180 + Math.cos(rad) * 140).toFixed(1);
    const tick2Y = (180 + Math.sin(rad) * 140).toFixed(1);
    const spokeX = (180 + Math.cos(rad) * 132).toFixed(1);
    const spokeY = (180 + Math.sin(rad) * 132).toFixed(1);
    return `<line x1="180" y1="180" x2="${spokeX}" y2="${spokeY}" stroke="rgba(229,186,104,0.16)" stroke-width="1"/>
      <line x1="${tick1X}" y1="${tick1Y}" x2="${tick2X}" y2="${tick2Y}" stroke="#e5ba68" stroke-width="2.2"/>
      <text x="${x}" y="${y}" text-anchor="middle" font-family="Consolas, monospace" font-size="11.6" font-weight="700" fill="#fae2a8">${lbl}</text>`;
  }).join('');

  const ringNotches = (r, color) =>
    Array.from({ length: 12 }, (_, i) => {
      const rad = ((i * 30 - 90) * Math.PI) / 180;
      return `<line x1="${(Math.cos(rad) * (r - 5)).toFixed(1)}" y1="${(Math.sin(rad) * (r - 5)).toFixed(1)}" x2="${(Math.cos(rad) * (r + 5)).toFixed(1)}" y2="${(Math.sin(rad) * (r + 5)).toFixed(1)}" stroke="${color}" stroke-width="1.6" stroke-opacity="0.65"/>`;
    }).join('');

  return `<svg id="astrolabe-wheel-svg" viewBox="0 0 360 360" aria-label="Three-ring bronze astrolabe wheel">
    <defs>
      <radialGradient id="dialCore" cx="50%" cy="50%" r="55%">
        <stop offset="0%" stop-color="#1b2434"/>
        <stop offset="100%" stop-color="#0b0e15"/>
      </radialGradient>
    </defs>

    <circle cx="180" cy="180" r="174" fill="url(#dialCore)" stroke="#a67c35" stroke-width="2.5"/>
    ${bezelLabels}

    <g class="ring-rotor" data-rotor="outer" style="transform: rotate(${outer}deg);">
      <g transform="translate(180, 180)">
        <circle cx="0" cy="0" r="122" fill="none" stroke="${alignment.outerAligned ? '#4ef0b8' : '#d6a34f'}" stroke-width="${selectedRing === 'outer' ? 18 : 14}" stroke-opacity="0.92"/>
        ${ringNotches(122, '#16120b')}
        <polygon points="0,-137 9,-115 -9,-115" fill="${alignment.outerAligned ? '#66ffd0' : '#fff0c4'}" stroke="#1b1409" stroke-width="1.4"/>
        <text x="0" y="-97" text-anchor="middle" font-family="Consolas, monospace" font-size="11" font-weight="700" fill="${alignment.outerAligned ? '#7dffd6' : '#f5d287'}">☾ LUNA</text>
      </g>
    </g>

    <g class="ring-rotor" data-rotor="middle" style="transform: rotate(${middle}deg);">
      <g transform="translate(180, 180)">
        <circle cx="0" cy="0" r="84" fill="none" stroke="${alignment.middleAligned ? '#4ef0b8' : '#3ea996'}" stroke-width="${selectedRing === 'middle' ? 17 : 13}" stroke-opacity="0.92"/>
        ${ringNotches(84, '#0c1818')}
        <polygon points="0,-98 8,-77 -8,-77" fill="${alignment.middleAligned ? '#66ffd0' : '#ffd984'}" stroke="#111a1b" stroke-width="1.4"/>
        <text x="0" y="-60" text-anchor="middle" font-family="Consolas, monospace" font-size="10.5" font-weight="700" fill="${alignment.middleAligned ? '#7dffd6' : '#b7fff0'}">☉ SOLIS</text>
      </g>
    </g>

    <g class="ring-rotor" data-rotor="inner" style="transform: rotate(${inner}deg);">
      <g transform="translate(180, 180)">
        <circle cx="0" cy="0" r="46" fill="rgba(26,33,48,0.92)" stroke="${alignment.innerAligned ? '#4ef0b8' : '#e6bb68'}" stroke-width="${selectedRing === 'inner' ? 5.5 : 3.5}"/>
        <polygon points="0,-57 9,-8 0,34 -9,-8" fill="${alignment.innerAligned ? '#66ffd0' : '#f5cf7b'}" stroke="#2a1c08" stroke-width="1.5"/>
        <text x="0" y="21" text-anchor="middle" font-family="Consolas, monospace" font-size="10" font-weight="700" fill="#fff2cc">⊕</text>
      </g>
    </g>

    <circle cx="180" cy="180" r="10" fill="#182130" stroke="#f5d58c" stroke-width="2.5"/>
  </svg>`;
}
