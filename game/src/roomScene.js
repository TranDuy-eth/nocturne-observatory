// Diegetic SVG overlays, swung doors, sightlines & canvas VFX.
export function renderRoomScene(svgElement, state) {
  if (!svgElement) return;
  const layers = [
    renderSkylightConstellations(state),
    renderPerspectiveWallClock(),
    renderBlackboardAndProps(state),
  ];

  if (state.vaultUnsealed) {
    layers.push(renderSunriseGodRays());
    layers.push(renderSwungVaultDoorLeaves());
    layers.push(renderVaultConduitSeals(state, true));
  } else {
    layers.push(renderVaultConduitSeals(state, false));
    if (state.activeInspector?.type === 'astrolabe') {
      layers.push(renderAstrolabeDiegeticSightlines(state));
    }
  }

  svgElement.innerHTML = layers.join('');
}

import { CONSTELLATION_CLUES, INSTRUMENT_BEARINGS, verifySyzygyAlignment } from './puzzles.js';

const ROMAN_HOURS = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

export function renderPerspectiveWallClock() {
  const ticks = [];
  for (let i = 0; i < 60; i++) {
    const rad = ((i * 6 - 90) * Math.PI) / 180;
    const isHour = i % 5 === 0;
    const r1 = isHour ? 37.8 : 40.2;
    const r2 = 43.2;
    ticks.push(
      `<line x1="${(Math.cos(rad) * r1).toFixed(1)}" y1="${(Math.sin(rad) * r1).toFixed(1)}" x2="${(Math.cos(rad) * r2).toFixed(1)}" y2="${(Math.sin(rad) * r2).toFixed(1)}" stroke="#2c1d0f" stroke-width="${isHour ? 1.7 : 0.75}" stroke-opacity="0.88"/>`,
    );
  }

  const numerals = ROMAN_HOURS.map((num, idx) => {
    const rad = ((idx * 30 - 90) * Math.PI) / 180;
    const rx = (Math.cos(rad) * 30.8).toFixed(1);
    const ry = (Math.sin(rad) * 30.8 + 2.8).toFixed(1);
    const highlight = idx === 8 || idx === 4;
    return `<text x="${rx}" y="${ry}" text-anchor="middle" font-family="Georgia, serif" font-size="${highlight ? 8.2 : 6.9}" font-weight="${highlight ? '700' : '600'}" fill="${highlight ? '#160c04' : '#352514'}">${num}</text>`;
  }).join('');

  return `<g id="diegetic-wall-clock" transform="translate(1128.5, 335) scale(0.82, 1)">
    <circle cx="0" cy="0" r="43.5" fill="none" stroke="#4f371b" stroke-width="1" stroke-opacity="0.65"/>
    <circle cx="0" cy="0" r="24" fill="none" stroke="#7d5d33" stroke-width="0.65" stroke-dasharray="2 2" stroke-opacity="0.5"/>
    ${ticks.join('')}
    ${numerals}
    <g transform="rotate(240)">
      <line x1="0" y1="5" x2="0" y2="-22" stroke="#181007" stroke-width="3.4" stroke-linecap="round"/>
      <line x1="0" y1="4" x2="0" y2="-20" stroke="#cf9d42" stroke-width="1.4" stroke-linecap="round"/>
      <circle cx="0" cy="-14" r="2.4" fill="#f6d58a" stroke="#181007" stroke-width="0.9"/>
    </g>
    <g transform="rotate(120)">
      <line x1="0" y1="6" x2="0" y2="-33" stroke="#160f07" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="0" y1="4" x2="0" y2="-31" stroke="#e5b964" stroke-width="1" stroke-linecap="round"/>
    </g>
    <circle cx="0" cy="0" r="3.6" fill="#d8a650" stroke="#1c1208" stroke-width="1.1"/>
  </g>
  <g transform="translate(1128.5, 405)">
    <rect x="-40" y="-8" width="80" height="16" rx="3" fill="rgba(16,12,8,0.92)" stroke="#e0b25a" stroke-width="1.2"/>
    <text x="0" y="3.4" text-anchor="middle" font-family="Consolas, monospace" font-size="9.5" font-weight="700" fill="#fae09e" letter-spacing="0.8">VIII : XX</text>
  </g>`;
}

export function renderSkylightConstellations(state) {
  const magnified =
    !state.vaultUnsealed &&
    (state.skylightRevealed || state.equippedArtifactId === 'starlight_lens');

  return `<g id="diegetic-skylight">
    ${CONSTELLATION_CLUES.map((cluster) => {
      const lineOpacity = magnified ? 0.94 : 0.28;
      const lineColor = magnified ? '#6ef7ff' : '#dbe8ff';
      const starsSvg = cluster.points
        .map(
          ([x, y]) =>
            `<circle cx="${x}" cy="${y}" r="${magnified ? 4.4 : 2.3}" fill="${magnified ? '#a6ffff' : '#eef5ff'}" fill-opacity="${magnified ? 0.42 : 0.26}"/>` +
            `<circle cx="${x}" cy="${y}" r="${magnified ? 2.2 : 1.35}" fill="#ffffff"/>`,
        )
        .join('');
      const tagSvg = magnified
        ? `<g transform="translate(${cluster.lx}, ${cluster.ly})">
            <rect x="-46" y="-9.5" width="92" height="17" rx="4" fill="rgba(8,16,28,0.9)" stroke="#62ecff" stroke-width="1.2"/>
            <text x="0" y="2.8" text-anchor="middle" font-family="Consolas, monospace" font-size="8.8" font-weight="700" fill="#c4fcff">${cluster.label} (${cluster.stars}★)</text>
          </g>`
        : '';
      return `<path d="${cluster.path}" fill="none" stroke="${lineColor}" stroke-width="${magnified ? 1.8 : 0.9}" stroke-opacity="${lineOpacity}" stroke-dasharray="${magnified ? 'none' : '2 2'}"/>${starsSvg}${tagSvg}`;
    }).join('')}
  </g>`;
}

export function renderBlackboardAndProps(state) {
  const keyStillHidden = !state.inventory.includes('brass_key');
  const chestOpen = state.mahoganyChestUnlocked;
  const boxOpen = state.strongboxUnlocked;

  return `<g id="diegetic-room-props">
    <!-- High-contrast chalk theorem seated cleanly inside the slate easel frame -->
    <g opacity="0.93" transform="translate(274, 405) rotate(2.5)">
      <text x="2" y="0" font-family="Georgia, serif" font-size="8.4" font-weight="700" fill="#f2f7fc" letter-spacing="0.25">SOLSTICE CIPHER</text>
      <text x="2" y="13" font-family="Consolas, monospace" font-size="6.4" font-weight="700" fill="#e1ecf7">I·CORONA II·DRACO</text>
      <text x="2" y="23" font-family="Consolas, monospace" font-size="6.4" font-weight="700" fill="#e1ecf7">III·VELA  IV·HR</text>
      <line x1="2" y1="29" x2="78" y2="30" stroke="#e1ecf7" stroke-width="0.9" stroke-opacity="0.72"/>
      <text x="4" y="96" font-family="Consolas, monospace" font-size="8.4" font-weight="700" fill="#f7fcff">⊕ = ☾ − 180°</text>
      <text x="6" y="109" font-family="Georgia, serif" font-size="7.6" fill="#dfeaf4">Syzygy Law</text>
    </g>

    ${
      keyStillHidden
        ? `<g transform="translate(226, 339)">
            <rect x="-4.5" y="-12" width="9" height="26" rx="1.2" fill="#6f1c24" stroke="#cfa04a" stroke-width="0.9"/>
            <circle cx="5" cy="-12" r="3.9" fill="none" stroke="#ffd984" stroke-width="1.8"/>
            <circle cx="5" cy="-12" r="6.8" fill="rgba(255,222,138,0.24)"/>
          </g>`
        : ''
    }

    <!-- Strongbox 12-key brass keypad & warm amber / emerald status LED -->
    <g transform="translate(449, 476)">
      <rect x="-15" y="-17.5" width="30" height="35" rx="3.2" fill="#1a140d" stroke="#e5b85f" stroke-width="1.6"/>
      <rect x="-11" y="-13.5" width="22" height="7" rx="1.4" fill="#090c12" stroke="#9e762d" stroke-width="0.9"/>
      <circle cx="0" cy="-10" r="2.7" fill="${boxOpen ? '#4ef0b8' : '#ffb84d'}"/>
      <circle cx="0" cy="-10" r="5" fill="${boxOpen ? 'rgba(78,240,184,0.34)' : 'rgba(255,184,77,0.32)'}"/>
      ${[-7, 0, 7]
        .map((dx) =>
          [-2, 3.6, 9.2, 14.2]
            .map((dy) => `<rect x="${dx - 2.3}" y="${dy - 2.1}" width="4.6" height="3.2" rx="0.65" fill="#ebc26c"/>`)
            .join(''),
        )
        .join('')}
    </g>

    <!-- Mahogany Chest lock jewel -->
    <g transform="translate(1188, 493)">
      <circle cx="0" cy="0" r="6.4" fill="rgba(20,14,8,0.78)" stroke="#ebbf66" stroke-width="1.4"/>
      <circle cx="0" cy="0" r="3" fill="${chestOpen ? '#4ef0b8' : '#f29f4b'}"/>
    </g>
  </g>`;
}

export function renderVaultConduitSeals(state, isUnsealed = false) {
  const s1 = isUnsealed || state.seals.seal1;
  const s2 = isUnsealed || state.seals.seal2;
  const s3 = isUnsealed || state.seals.seal3;
  const mounted =
    !isUnsealed &&
    (state.astrolabeMounted ||
      (state.inventory.includes('astrolabe_ring') && state.inventory.includes('gilded_pointer') && s2));

  const sealNode = (x, y, r, unlocked, roman) => `
    <g transform="translate(${x}, ${y})">
      <circle cx="0" cy="0" r="${r + 6.5}" fill="${unlocked ? 'rgba(78,240,184,0.32)' : 'rgba(235,77,86,0.22)'}"/>
      <circle cx="0" cy="0" r="${r}" fill="#11161f" stroke="${unlocked ? '#72ffd6' : '#e6b75e'}" stroke-width="2.2"/>
      <circle cx="0" cy="0" r="${r * 0.58}" fill="${unlocked ? '#4ef0b8' : '#df4954'}"/>
      <rect x="-25" y="${r + 5}" width="50" height="14" rx="3.2" fill="rgba(9,12,18,0.92)" stroke="${unlocked ? '#54f2bd' : '#c99740'}" stroke-width="1"/>
      <text x="0" y="${r + 14.8}" text-anchor="middle" font-family="Consolas, monospace" font-size="8.9" font-weight="700" fill="${unlocked ? '#a8ffe3' : '#fae09e'}">${roman}</text>
    </g>`;

  const centralSocket = isUnsealed
    ? ''
    : `<g transform="translate(668, 404)">
        <circle cx="0" cy="0" r="64" fill="none" stroke="${s3 ? '#52f0ba' : '#e8be6b'}" stroke-width="1.5" stroke-dasharray="4 6" stroke-opacity="0.78"/>
        ${
          mounted
            ? `<g transform="rotate(${state.astrolabe.outer})">
                <circle cx="0" cy="0" r="54" fill="none" stroke="#f0c671" stroke-width="3.2"/>
                <polygon points="0,-60 4.5,-49 -4.5,-49" fill="#52f0ba"/>
              </g>
              <g transform="rotate(${state.astrolabe.middle})">
                <circle cx="0" cy="0" r="38" fill="none" stroke="#45cfa8" stroke-width="2.6"/>
                <circle cx="0" cy="-38" r="3.4" fill="#f5d58c"/>
              </g>
              <g transform="rotate(${state.astrolabe.inner})">
                <polygon points="0,-25 4,0 0,18 -4,0" fill="#ffd984" stroke="#5b3d0e" stroke-width="1"/>
              </g>`
            : `<circle cx="0" cy="0" r="22" fill="rgba(12,15,22,0.58)" stroke="#e0b055" stroke-width="1.6" stroke-dasharray="3 3"/>`
        }
        <circle cx="0" cy="0" r="5" fill="${s3 ? '#52f0ba' : '#e0b055'}" stroke="#1b140b" stroke-width="1.2"/>
      </g>`;

  return `<g id="diegetic-vault-door">
    <path d="M552,206 Q604,234 652,186" fill="none" stroke="${s1 ? '#52f0ba' : '#7b5830'}" stroke-width="${s1 ? 3.5 : 1.6}" stroke-opacity="${s1 ? 0.94 : 0.48}"/>
    <path d="M790,206 Q738,234 690,186" fill="none" stroke="${s3 ? '#52f0ba' : '#7b5830'}" stroke-width="${s3 ? 3.5 : 1.6}" stroke-opacity="${s3 ? 0.94 : 0.48}"/>
    ${sealNode(552, 206, 10.5, s1, 'SEAL I')}
    ${sealNode(671, 174, 13.5, s2, 'SEAL II')}
    ${sealNode(790, 206, 10.5, s3, 'SEAL III')}
    ${centralSocket}
  </g>`;
}

export function renderSunriseGodRays() {
  return `<g id="vault-sunrise-rays" pointer-events="none">
    <defs>
      <linearGradient id="sunBeamFloor" x1="50%" y1="0%" x2="50%" y2="100%">
        <stop offset="0%" stop-color="#ffe7a3" stop-opacity="0.48"/>
        <stop offset="48%" stop-color="#ffcf78" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#ffcf78" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="sunBeamArch" x1="50%" y1="15%" x2="50%" y2="100%">
        <stop offset="0%" stop-color="#fff4c4" stop-opacity="0.22"/>
        <stop offset="55%" stop-color="#ffd585" stop-opacity="0.14"/>
        <stop offset="100%" stop-color="#ffd585" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <!-- Soft golden volumetric god-rays spilling from the aurora balcony across the marble compass rose -->
    <polygon points="562,250 782,250 935,745 415,745" fill="url(#sunBeamArch)"/>
    <polygon points="548,584 796,584 912,750 434,750" fill="url(#sunBeamFloor)"/>
    <ellipse cx="672" cy="588" rx="134" ry="11" fill="#ffe099" fill-opacity="0.42"/>
  </g>`;
}

export function renderSwungVaultDoorLeaves() {
  // 3D-foreshortened bronze-geared double door leaves swung outward flanking the stone arch
  // Left leaf: hinged at x=538 (stone jamb inner edge), extends outward to x=470 (stays clear of strongbox at x<=466)
  // Right leaf: hinged at x=806 (stone jamb inner edge), extends outward to x=874 (stays clear of spyglass at x>=886)
  const drawLeaf = (side) => {
    const isLeft = side === 'left';
    const xHinge = isLeft ? 536 : 808;
    const xOuter = isLeft ? 464 : 880;
    const dir = isLeft ? -1 : 1;
    const xMid = (xHinge + xOuter) / 2;
    const xSplit = xHinge + dir * 2;
    const gearX = isLeft ? 484 : 860;
    const hingeYs = [292, 412, 528];
    const strapYs = [318, 498];

    // True quarter-arch split profile: hinged edge starts just below SEAL I/III (y=260),
    // curving gracefully upward to the tall center-seam peak at the outer edge (y=214).
    const archPath = `M ${xHinge} 262 Q ${xHinge + dir * 32} 224 ${xOuter} 214 L ${xOuter} 608 L ${xHinge} 588 Z`;
    const innerTrimPath = `M ${xHinge + dir * 7} 268 Q ${xHinge + dir * 34} 233 ${xOuter - dir * 6} 223 L ${xOuter - dir * 6} 598 L ${xHinge + dir * 7} 581 Z`;
    const teethPath = [-46, -28, -9, 9, 28, 46]
      .map((dy) => {
        const y = 406 + dy;
        const t = dy / 64;
        const tx = (xOuter - dir * 12) - dir * Math.sqrt(Math.max(0, 1 - t * t)) * 41;
        return `<rect x="${(tx - 3.2).toFixed(1)}" y="${(y - 3.2).toFixed(1)}" width="6.4" height="6.4" rx="1" fill="#e8ba62" stroke="#1e150a" stroke-width="0.9"/>`;
      })
      .join('');

    return `<g class="vault-leaf-${side}">
      <defs>
        <linearGradient id="leafWood-${side}" x1="${isLeft ? '0%' : '100%'}" y1="0%" x2="${isLeft ? '100%' : '0%'}" y2="0%">
          <stop offset="0%" stop-color="#3a2415"/>
          <stop offset="52%" stop-color="#6b4426"/>
          <stop offset="100%" stop-color="#4e311a"/>
        </linearGradient>
        <linearGradient id="leafRim-${side}" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#6ca898"/>
          <stop offset="50%" stop-color="#3b6e61"/>
          <stop offset="100%" stop-color="#27473f"/>
        </linearGradient>
      </defs>

      <!-- Ground contact shadow cast onto marble floor -->
      <polygon points="${xHinge},588 ${xOuter},614 ${xOuter + dir * 14},622 ${xHinge},595" fill="rgba(8,9,12,0.52)"/>

      <!-- Outer thickness edge facing viewer -->
      <polygon points="${xOuter},214 ${xOuter + dir * 8},217 ${xOuter + dir * 8},611 ${xOuter},608" fill="#23180f" stroke="#d19d47" stroke-width="1.2"/>

      <!-- Main swung wooden & teal-trimmed leaf -->
      <path d="${archPath}" fill="url(#leafWood-${side})" stroke="#d9a64f" stroke-width="2.2"/>

      <!-- Riveted verdigris-teal perimeter frame -->
      <path d="${archPath}" fill="none" stroke="url(#leafRim-${side})" stroke-width="10" stroke-linejoin="round" opacity="0.9"/>
      <path d="${innerTrimPath}" fill="none" stroke="#1b140d" stroke-width="1.6"/>

      <!-- Vertical oak planks -->
      ${[0.28, 0.52, 0.74]
        .map((t) => {
          const px = xHinge + (xOuter - xHinge) * t;
          const topY = 262 - 48 * Math.pow(t, 0.72);
          return `<line x1="${px.toFixed(1)}" y1="${topY.toFixed(1)}" x2="${px.toFixed(1)}" y2="${(588 + t * 20).toFixed(1)}" stroke="rgba(26,15,8,0.68)" stroke-width="1.4"/>`;
        })
        .join('')}

      <!-- Forged iron & brass horizontal strap bands -->
      ${strapYs
        .map(
          (sy) => `<polygon points="${xHinge},${sy - 8} ${xOuter},${sy + 4} ${xOuter},${sy + 20} ${xHinge},${sy + 8}" fill="#4a5850" stroke="#c89a45" stroke-width="1.2"/>
          <circle cx="${(xHinge + dir * 16).toFixed(1)}" cy="${sy + 2}" r="2.7" fill="#f3cb78" stroke="#1e150b" stroke-width="0.8"/>
          <circle cx="${xMid.toFixed(1)}" cy="${sy + 6}" r="2.7" fill="#f3cb78" stroke="#1e150b" stroke-width="0.8"/>
          <circle cx="${(xOuter - dir * 14).toFixed(1)}" cy="${sy + 11}" r="2.7" fill="#f3cb78" stroke="#1e150b" stroke-width="0.8"/>`,
        )
        .join('')}

      <!-- Split bronze astrolabe gear ring with protruding teeth -->
      ${teethPath}
      <path d="M ${xOuter - dir * 12} 342 A 38 64 0 0 ${isLeft ? 1 : 0} ${xOuter - dir * 12} 470"
        fill="rgba(20,16,12,0.56)" stroke="#e5b85f" stroke-width="7"/>
      <path d="M ${xOuter - dir * 14} 354 A 28 52 0 0 ${isLeft ? 1 : 0} ${xOuter - dir * 14} 458"
        fill="none" stroke="#50efb8" stroke-width="2.4" stroke-dasharray="5 5"/>
      <circle cx="${gearX}" cy="406" r="6" fill="#171e29" stroke="#f6d181" stroke-width="2"/>

      <!-- Brass barrel hinges anchored to the stone arch jamb -->
      ${hingeYs
        .map(
          (hy) => `<rect x="${Math.min(xSplit, xSplit - dir * 7).toFixed(1)}" y="${hy - 13}" width="8" height="26" rx="2" fill="#d9a64c" stroke="#1f150a" stroke-width="1.2"/>
          <line x1="${xSplit - dir * 3}" y1="${hy - 11}" x2="${xSplit - dir * 3}" y2="${hy + 11}" stroke="#fff0be" stroke-width="1" opacity="0.65"/>`,
        )
        .join('')}

      <!-- Warm golden sunrise rim catchlight on the inner edge of the swung door -->
      <line x1="${xHinge}" y1="262" x2="${xHinge}" y2="588" stroke="#ffe7a6" stroke-width="2.4" opacity="0.78"/>
    </g>`;
  };

  return `<g id="swung-vault-doors">${drawLeaf('left')}${drawLeaf('right')}</g>`;
}

export function renderAstrolabeDiegeticSightlines(state) {
  const alignment = verifySyzygyAlignment(state.astrolabe);
  const lunaColor = alignment.outerAligned ? '#66ffd0' : '#ffe396';
  const solisColor = alignment.middleAligned ? '#66ffd0' : '#7effdf';
  const umbraColor = alignment.innerAligned ? '#66ffd0' : '#ffc878';

  const badge = (cx, cy, w, text, color) => `
    <g transform="translate(${cx}, ${cy})">
      <rect x="${-w / 2}" y="-14" width="${w}" height="28" rx="6" fill="rgba(6,9,15,0.96)" stroke="${color}" stroke-width="2"/>
      <text x="0" y="4.8" text-anchor="middle" font-family="Consolas, monospace" font-size="12.8" font-weight="700" fill="${color}" letter-spacing="0.2">${text}</text>
    </g>`;

  return `<g id="astrolabe-diegetic-sightlines">
    <!-- Glow anchor halos on the actual room clue props -->
    <circle cx="322" cy="462" r="14" fill="none" stroke="${umbraColor}" stroke-width="2" stroke-dasharray="4 3"/>
    <circle cx="998" cy="468" r="14" fill="none" stroke="${solisColor}" stroke-width="2" stroke-dasharray="4 3"/>
    <circle cx="1058" cy="524" r="16" fill="none" stroke="${lunaColor}" stroke-width="2" stroke-dasharray="4 3"/>

    <!-- Sightline 1: Chalkboard Syzygy Law -> Vault Center (668, 404) -->
    <path d="M 336 456 Q 485 330 612 396" fill="none" stroke="${umbraColor}" stroke-width="2.6" stroke-dasharray="6 4" stroke-linecap="round"/>
    <circle cx="612" cy="396" r="4.8" fill="${umbraColor}"/>

    <!-- Sightline 2: Geared Orrery / Clock IV -> Vault Center (668, 404) -->
    <path d="M 1112 365 Q 1068 418 1006 458" fill="none" stroke="${solisColor}" stroke-width="2" stroke-dasharray="4 4" opacity="0.9"/>
    <path d="M 984 464 Q 846 376 726 394" fill="none" stroke="${solisColor}" stroke-width="2.6" stroke-dasharray="6 4" stroke-linecap="round"/>
    <circle cx="726" cy="394" r="4.8" fill="${solisColor}"/>

    <!-- Sightline 3: Desk Celestial Chart -> Vault Center (668, 404) -->
    <path d="M 1040 526 Q 852 574 714 446" fill="none" stroke="${lunaColor}" stroke-width="2.6" stroke-dasharray="6 4" stroke-linecap="round"/>
    <circle cx="714" cy="446" r="4.8" fill="${lunaColor}"/>

    <!-- High-contrast compact dark-brass callout pills pinned cleanly near each prop -->
    ${badge(298, 330, 246, '⊕ UMBRA = ☾ − 180° → 60°', umbraColor)}
    ${badge(864, 330, 194, `☉ SOLIS · ${INSTRUMENT_BEARINGS.solisOrreryDeg}° ESE`, solisColor)}
    ${badge(834, 566, 194, `☾ LUNA · ${INSTRUMENT_BEARINGS.lunaChartDeg}° WSW`, lunaColor)}
  </g>`;
}

export class AtmosphereRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.pulses = [];
    this.motes = Array.from({ length: 44 }, (_, idx) => ({
      x: (idx * 173 + 47) % 1280,
      y: (idx * 97 + 31) % 720,
      r: 1.0 + (idx % 4) * 0.55,
      vx: ((idx % 5) - 2) * 0.11,
      vy: -0.12 - (idx % 4) * 0.06,
      phase: idx * 0.7,
    }));
  }

  triggerSealPulseWave(normX = 0.5, normY = 0.53, color = 'rgba(80, 239, 184, 0.85)') {
    this.pulses.push({ x: normX * 1280, y: normY * 720, radius: 14, alpha: 0.9, color });
  }

  renderAtmosphereFrame(state, timeSec) {
    const ctx = this.ctx;
    if (!ctx) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (state.lampLit) {
      const lampGrad = ctx.createRadialGradient(1004, 430, 8, 1004, 470, 200);
      lampGrad.addColorStop(0, 'rgba(130, 255, 195, 0.19)');
      lampGrad.addColorStop(0.45, 'rgba(245, 206, 120, 0.09)');
      lampGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = lampGrad;
      ctx.fillRect(780, 240, 440, 380);
    }

    if (state.vaultUnsealed) {
      const dawnGrad = ctx.createRadialGradient(640, 360, 18, 640, 420, 360);
      dawnGrad.addColorStop(0, 'rgba(255, 232, 168, 0.25)');
      dawnGrad.addColorStop(0.55, 'rgba(116, 242, 204, 0.08)');
      dawnGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = dawnGrad;
      ctx.fillRect(260, 120, 760, 600);
    }

    for (const m of this.motes) {
      m.x = (m.x + m.vx + w) % w;
      m.y = (m.y + m.vy + h) % h;
      const twinkle = 0.35 + 0.45 * Math.sin(timeSec * 1.9 + m.phase);
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = state.vaultUnsealed
        ? `rgba(255, 232, 168, ${(twinkle * 0.85).toFixed(3)})`
        : `rgba(218, 234, 255, ${(twinkle * 0.65).toFixed(3)})`;
      ctx.fill();
    }

    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.radius += 5.4;
      p.alpha *= 0.94;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.strokeStyle = p.color.replace(/[\d.]+\)$/, `${p.alpha.toFixed(3)})`);
      ctx.lineWidth = 2.6;
      ctx.stroke();
      if (p.alpha < 0.03) this.pulses.splice(i, 1);
    }
  }
}
