// Heavy 3-Ring Concentric Bronze Astrolabe Dial (Lock III — Monumental Vault Door)
// Supports direct mouse drag rotation, [◀]/[▶] sector detents, and Arrow keys + Enter.

import {
  getRoomState,
  markArtifactUsed,
  TARGET_ASTROLABE_DEGREES,
  unlockSeal,
  updateRoomState,
} from './state.js';
import { soundEngine } from './audio.js';
import { recordProgressPulse, recordUnproductiveAttempt } from './hints.js';

const RING_ORDER = ['outer', 'middle', 'inner'];
const COMPASS_DIRS = ['0°N', '30°', '60°', '90°E', '120°', '150°', '180°S', '210°', '240°', '270°W', '300°', '330°'];

export function normalizeSectorDegrees(deg) {
  const snapped = Math.round(deg / 30) * 30;
  return ((snapped % 360) + 360) % 360;
}

export function openVaultAstrolabeDial() {
  markArtifactUsed('astrolabe_ring');
  markArtifactUsed('gilded_pointer');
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

  const hitsTarget = nextDeg === TARGET_ASTROLABE_DEGREES[ringKey];
  soundEngine.playGearRatchet(hitsTarget);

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
  const solved =
    outer === TARGET_ASTROLABE_DEGREES.outer &&
    middle === TARGET_ASTROLABE_DEGREES.middle &&
    inner === TARGET_ASTROLABE_DEGREES.inner;

  if (solved) {
    soundEngine.playVaultEscapeFanfare();
    recordProgressPulse();
    unlockSeal(
      'seal3',
      'Syzygy achieved (240° · 120° · 60°)! All three golden vault bolts retract — welcome to the Solstice Dawn.',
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
    chronicle: `Vault bolts bind at (${outer}° · ${middle}° · ${inner}°). Consult the Syzygy Star-Chart sheet beside the dial.`,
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

function buildAstrolabeWheelSvg(astrolabe) {
  const { outer, middle, inner, selectedRing } = astrolabe;
  const outerAligned = outer === TARGET_ASTROLABE_DEGREES.outer;
  const middleAligned = middle === TARGET_ASTROLABE_DEGREES.middle;
  const innerAligned = inner === TARGET_ASTROLABE_DEGREES.inner;

  const bezelLabels = COMPASS_DIRS.map((lbl, i) => {
    const rad = ((i * 30 - 90) * Math.PI) / 180;
    const x = (180 + Math.cos(rad) * 161).toFixed(1);
    const y = (180 + Math.sin(rad) * 161 + 3.2).toFixed(1);
    const tick1X = (180 + Math.cos(rad) * 134).toFixed(1);
    const tick1Y = (180 + Math.sin(rad) * 134).toFixed(1);
    const tick2X = (180 + Math.cos(rad) * 140).toFixed(1);
    const tick2Y = (180 + Math.sin(rad) * 140).toFixed(1);
    const spokeX = (180 + Math.cos(rad) * 132).toFixed(1);
    const spokeY = (180 + Math.sin(rad) * 132).toFixed(1);
    return `<line x1="180" y1="180" x2="${spokeX}" y2="${spokeY}" stroke="rgba(229,186,104,0.14)" stroke-width="1"/>
      <line x1="${tick1X}" y1="${tick1Y}" x2="${tick2X}" y2="${tick2Y}" stroke="#e5ba68" stroke-width="2"/>
      <text x="${x}" y="${y}" text-anchor="middle" font-family="Consolas, monospace" font-size="9.2" font-weight="700" fill="#f3d493">${lbl}</text>`;
  }).join('');

  const ringNotches = (r, color) =>
    Array.from({ length: 12 }, (_, i) => {
      const rad = ((i * 30 - 90) * Math.PI) / 180;
      const x1 = (Math.cos(rad) * (r - 5)).toFixed(1);
      const y1 = (Math.sin(rad) * (r - 5)).toFixed(1);
      const x2 = (Math.cos(rad) * (r + 5)).toFixed(1);
      const y2 = (Math.sin(rad) * (r + 5)).toFixed(1);
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="1.6" stroke-opacity="0.65"/>`;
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

    <!-- OUTER RING: LUNA (r = 122) -->
    <g transform="translate(180, 180) rotate(${outer})">
      <circle cx="0" cy="0" r="122" fill="none" stroke="${outerAligned ? '#4ef0b8' : '#d6a34f'}" stroke-width="${selectedRing === 'outer' ? 17 : 14}" stroke-opacity="0.9"/>
      ${ringNotches(122, '#16120b')}
      <polygon points="0,-137 9,-115 -9,-115" fill="${outerAligned ? '#66ffd0' : '#fff0c4'}" stroke="#1b1409" stroke-width="1.4"/>
      <text x="0" y="-98" text-anchor="middle" font-family="Consolas, monospace" font-size="10.5" font-weight="700" fill="${outerAligned ? '#7dffd6' : '#f5d287'}">☾ LUNA</text>
    </g>

    <!-- MIDDLE RING: SOLIS (r = 84) -->
    <g transform="translate(180, 180) rotate(${middle})">
      <circle cx="0" cy="0" r="84" fill="none" stroke="${middleAligned ? '#4ef0b8' : '#3ea996'}" stroke-width="${selectedRing === 'middle' ? 16 : 13}" stroke-opacity="0.92"/>
      ${ringNotches(84, '#0c1818')}
      <polygon points="0,-98 8,-77 -8,-77" fill="${middleAligned ? '#66ffd0' : '#ffd984'}" stroke="#111a1b" stroke-width="1.4"/>
      <text x="0" y="-61" text-anchor="middle" font-family="Consolas, monospace" font-size="10" font-weight="700" fill="${middleAligned ? '#7dffd6' : '#b7fff0'}">☉ SOLIS</text>
    </g>

    <!-- INNER RING: UMBRA POINTER (r = 46) -->
    <g transform="translate(180, 180) rotate(${inner})">
      <circle cx="0" cy="0" r="46" fill="rgba(26,33,48,0.9)" stroke="${innerAligned ? '#4ef0b8' : '#e6bb68'}" stroke-width="${selectedRing === 'inner' ? 5 : 3}"/>
      <polygon points="0,-57 9,-8 0,34 -9,-8" fill="${innerAligned ? '#66ffd0' : '#f5cf7b'}" stroke="#2a1c08" stroke-width="1.5"/>
      <text x="0" y="21" text-anchor="middle" font-family="Consolas, monospace" font-size="9" font-weight="700" fill="#fff2cc">⊕</text>
    </g>

    <circle cx="180" cy="180" r="10" fill="#182130" stroke="#f5d58c" stroke-width="2.5"/>
  </svg>`;
}

export function renderAstrolabeInspectorDom(state, onClose, onVaultEscaped) {
  const wrapper = document.createElement('div');
  wrapper.className = 'astrolabe-dual-wrapper';

  const { outer, middle, inner, selectedRing } = state.astrolabe;
  const ringSpecs = [
    { key: 'outer', label: 'OUTER · ☾ LUNA', deg: outer, target: TARGET_ASTROLABE_DEGREES.outer },
    { key: 'middle', label: 'MID · ☉ SOLIS', deg: middle, target: TARGET_ASTROLABE_DEGREES.middle },
    { key: 'inner', label: 'INNER · ⊕ UMBRA', deg: inner, target: TARGET_ASTROLABE_DEGREES.inner },
  ];

  wrapper.innerHTML = `
    <aside class="astrolabe-clue-sheet" aria-label="Deciphered Solstice Syzygy Star-Chart">
      <div>
        <span class="clue-sheet-kicker">SYNTHESIZED OBSERVATORY NOTES</span>
        <h3 class="clue-sheet-title">Solstice Syzygy Field Notes</h3>

        <div class="syzygy-row">
          <span class="syzygy-glyph">☾</span>
          <div class="syzygy-row-body">
            <span class="syzygy-row-heading">OUTER RING — LUNA AZIMUTH</span>
            Unrolled Desk Star-Chart (under emerald lamp) fixes the Crescent Moon at <strong>240° (WSW)</strong>.
          </div>
        </div>

        <div class="syzygy-row">
          <span class="syzygy-glyph">☉</span>
          <div class="syzygy-row-body">
            <span class="syzygy-row-heading">MIDDLE RING — SOLIS PERIHELION</span>
            Geared Brass Orrery arm &amp; Clock hand <em>IV</em> lock Solis at <strong>120° (ESE)</strong>.
          </div>
        </div>

        <div class="syzygy-row">
          <span class="syzygy-glyph">⊕</span>
          <div class="syzygy-row-body">
            <span class="syzygy-row-heading">INNER RING — LAW OF SYZYGY</span>
            Blackboard Theorem: <em>Umbra = Luna − 180°</em> (directly opposite Luna across the meridian: <strong>?° ⊕</strong>).
          </div>
        </div>

        <svg viewBox="0 0 300 94" style="width:100%;height:88px;margin-top:4px;border-radius:7px;background:rgba(29,22,12,0.08);border:1px solid rgba(126,89,31,0.28);" aria-hidden="true">
          <circle cx="60" cy="47" r="33" fill="none" stroke="#7d581e" stroke-width="1.3" stroke-dasharray="3 2"/>
          <line x1="60" y1="10" x2="60" y2="84" stroke="rgba(90,60,20,0.35)" stroke-width="1"/>
          <line x1="23" y1="47" x2="97" y2="47" stroke="rgba(90,60,20,0.35)" stroke-width="1"/>
          <!-- Opposition axis 240 deg (Luna) <-> ? deg (Umbra = Luna - 180) -->
          <line x1="31" y1="64" x2="89" y2="30" stroke="#5b220d" stroke-width="1.8" stroke-dasharray="4 2"/>
          <!-- Solis 120 deg vector -->
          <line x1="60" y1="47" x2="89" y2="64" stroke="#186852" stroke-width="2"/>
          <circle cx="31" cy="64" r="4" fill="#1b2232"/><text x="10" y="77" font-family="Consolas,monospace" font-size="8.5" font-weight="700" fill="#3a1c0a">240°☾</text>
          <circle cx="89" cy="30" r="4" fill="none" stroke="#8b3214" stroke-width="1.8"/><text x="94" y="27" font-family="Consolas,monospace" font-size="8.5" font-weight="700" fill="#5b220d">?° ⊕</text>
          <circle cx="89" cy="64" r="4" fill="#186852"/><text x="94" y="73" font-family="Consolas,monospace" font-size="8.5" font-weight="700" fill="#134e3d">120°☉</text>
          <text x="136" y="30" font-family="Georgia,serif" font-size="10.8" font-weight="700" fill="#3a200b">Meridian Deduction</text>
          <text x="136" y="47" font-family="Consolas,monospace" font-size="9.2" fill="#4e3314">☾ Luna  : 240° WSW</text>
          <text x="136" y="62" font-family="Consolas,monospace" font-size="9.2" fill="#134e3d">☉ Solis : 120° ESE</text>
          <text x="136" y="77" font-family="Consolas,monospace" font-size="9.2" font-weight="700" fill="#6b230d">⊕ Umbra : ?° (Luna−180°)</text>
        </svg>
      </div>

      <div style="font-size:11.5px;color:#543814;border-top:1px solid rgba(110,74,20,0.3);padding-top:7px;">
        <strong>Controls:</strong> Drag wheel rings, click <strong>◀ / ▶</strong>, or press <strong>Arrow Keys</strong> + <strong>Enter</strong>.
      </div>
    </aside>

    <section class="astrolabe-dial-panel" role="dialog" aria-label="Solstice Vault Bronze Astrolabe Dial">
      <div class="inspector-header" style="margin-bottom:6px;padding-bottom:7px;">
        <div>
          <span class="inspector-kicker">LOCK III · MONUMENTAL VAULT RECESS</span>
          <h2 class="inspector-title">Concentric Bronze Astrolabe</h2>
        </div>
        <button type="button" class="inspector-close" aria-label="Close astrolabe">✕</button>
      </div>

      <div class="astrolabe-wheel-stage">
        ${buildAstrolabeWheelSvg(state.astrolabe)}
      </div>

      <div class="ring-controls-grid">
        ${ringSpecs
          .map(
            (r) => `
          <div class="ring-selector-card ${selectedRing === r.key ? 'is-selected' : ''} ${r.deg === r.target ? 'is-aligned' : ''}" data-ring-select="${r.key}">
            <span class="ring-name">${r.label}</span>
            <span class="ring-deg">${r.deg}°</span>
            <div class="ring-step-btns">
              <button type="button" class="ring-step-btn" data-ring="${r.key}" data-step="-1" aria-label="Rotate ${r.label} counter-clockwise">◀</button>
              <button type="button" class="ring-step-btn" data-ring="${r.key}" data-step="1" aria-label="Rotate ${r.label} clockwise">▶</button>
            </div>
          </div>`,
          )
          .join('')}
      </div>

      <button type="button" class="action-btn-primary" id="btn-engage-astrolabe">
        ENGAGE SOLSTICE VAULT BOLTS ↵
      </button>
    </section>
  `;

  wrapper.querySelector('.inspector-close').addEventListener('click', onClose);
  wrapper.querySelector('#btn-engage-astrolabe').addEventListener('click', () => {
    engageVaultAstrolabeBolts(onVaultEscaped);
  });

  wrapper.querySelectorAll('[data-ring-select]').forEach((cardEl) => {
    cardEl.addEventListener('click', (ev) => {
      if (ev.target.closest('.ring-step-btn')) return;
      selectAstrolabeRing(cardEl.dataset.ringSelect);
    });
  });

  wrapper.querySelectorAll('.ring-step-btn').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      stepActiveRingBySector(Number(btn.dataset.step), btn.dataset.ring);
    });
  });

  // Direct mouse/pointer drag rotation on the SVG wheel
  const svgWheel = wrapper.querySelector('#astrolabe-wheel-svg');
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

  return wrapper;
}
