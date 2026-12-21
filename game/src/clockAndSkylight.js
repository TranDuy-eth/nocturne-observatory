// Sub-pixel calibrated diegetic SVG overlays on the 1344x756 painted observatory stage:
// 1. Perspective Wall Clock (VIII:XX brass hands & Roman chapter ring at 1128.5, 335)
// 2. Arched Skylight Constellations (Corona 4*, Draco 7*, Vela 3* — clue hidden in plain sight)
// 3. Slate Blackboard Chalk Theorem, Strongbox Brass Keypad Escutcheon, Chest Lock & 3 Vault Seals.

const ROMAN_HOURS = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

export function renderPerspectiveWallClock() {
  const ticks = [];
  for (let i = 0; i < 60; i++) {
    const rad = ((i * 6 - 90) * Math.PI) / 180;
    const isHour = i % 5 === 0;
    const r1 = isHour ? 38.2 : 40.4;
    const r2 = 43.2;
    ticks.push(
      `<line x1="${(Math.cos(rad) * r1).toFixed(1)}" y1="${(Math.sin(rad) * r1).toFixed(1)}" x2="${(Math.cos(rad) * r2).toFixed(1)}" y2="${(Math.sin(rad) * r2).toFixed(1)}" stroke="#352514" stroke-width="${isHour ? 1.5 : 0.7}" stroke-opacity="0.82"/>`,
    );
  }

  const numerals = ROMAN_HOURS.map((num, idx) => {
    const rad = ((idx * 30 - 90) * Math.PI) / 180;
    const rx = (Math.cos(rad) * 31.2).toFixed(1);
    const ry = (Math.sin(rad) * 31.2 + 2.8).toFixed(1);
    const highlight = idx === 8 || idx === 4;
    return `<text x="${rx}" y="${ry}" text-anchor="middle" font-family="Georgia, serif" font-size="${highlight ? 7.6 : 6.7}" font-weight="${highlight ? '700' : '600'}" fill="${highlight ? '#1d1106' : '#3a2917'}">${num}</text>`;
  }).join('');

  // Stopped at VIII:XX (8:20) -> Hour hand ~250 deg (or exact 240 deg on VIII), Minute hand at 120 deg (IV).
  return `<g id="diegetic-wall-clock" transform="translate(1128.5, 335) scale(0.82, 1)">
    <circle cx="0" cy="0" r="43.5" fill="none" stroke="#5a4120" stroke-width="0.9" stroke-opacity="0.55"/>
    <circle cx="0" cy="0" r="24" fill="none" stroke="#7d5d33" stroke-width="0.6" stroke-dasharray="2 2" stroke-opacity="0.45"/>
    ${ticks.join('')}
    ${numerals}
    <!-- Hour Hand pointing clearly to VIII (240 deg = 8) -->
    <g transform="rotate(240)">
      <line x1="0" y1="5" x2="0" y2="-22" stroke="#1e140a" stroke-width="3.2" stroke-linecap="round"/>
      <line x1="0" y1="4" x2="0" y2="-20" stroke="#c8963e" stroke-width="1.3" stroke-linecap="round"/>
      <circle cx="0" cy="-14" r="2.2" fill="#f3cf82" stroke="#1e140a" stroke-width="0.9"/>
    </g>
    <!-- Minute Hand pointing clearly to IV (120 deg = 20m / 120 deg azimuth) -->
    <g transform="rotate(120)">
      <line x1="0" y1="6" x2="0" y2="-33" stroke="#1a1209" stroke-width="2.3" stroke-linecap="round"/>
      <line x1="0" y1="4" x2="0" y2="-31" stroke="#dfb05c" stroke-width="0.9" stroke-linecap="round"/>
    </g>
    <circle cx="0" cy="0" r="3.4" fill="#d4a24c" stroke="#22160a" stroke-width="1.1"/>
  </g>
  <g transform="translate(1128.5, 405)">
    <rect x="-34" y="-6.5" width="68" height="13" rx="2.5" fill="rgba(22,16,11,0.82)" stroke="#b8893d" stroke-width="0.9"/>
    <text x="0" y="2.8" text-anchor="middle" font-family="Consolas, monospace" font-size="7.2" fill="#f2cf83" letter-spacing="0.6">VIII : XX</text>
  </g>`;
}

export function renderSkylightConstellations(state) {
  const magnified = state.skylightRevealed || state.equippedArtifactId === 'starlight_lens';

  const clusters = [
    {
      label: 'I · CORONA (4★)',
      lx: 318,
      ly: 70,
      points: [[300, 32], [322, 18], [345, 34], [322, 53]],
      path: 'M300,32 L322,18 L345,34 L322,53 Z',
    },
    {
      label: 'II · DRACO (7★)',
      lx: 472,
      ly: 93,
      points: [[428, 22], [447, 13], [476, 26], [452, 35], [491, 47], [474, 61], [459, 77]],
      path: 'M428,22 L447,13 L476,26 L452,35 L428,22 M476,26 L491,47 L474,61 L459,77',
    },
    {
      label: 'III · VELA (3★)',
      lx: 425,
      ly: 179,
      points: [[404, 154], [425, 161], [445, 134]],
      path: 'M404,154 L425,161 L445,134 Z',
    },
  ];

  return `<g id="diegetic-skylight">
    ${clusters
      .map((cluster) => {
        const lineOpacity = magnified ? 0.92 : 0.24;
        const lineColor = magnified ? '#6ef7ff' : '#d6e5ff';
        const starsSvg = cluster.points
          .map(
            ([x, y]) =>
              `<circle cx="${x}" cy="${y}" r="${magnified ? 4.2 : 2.1}" fill="${magnified ? '#a6ffff' : '#eef5ff'}" fill-opacity="${magnified ? 0.38 : 0.22}"/>` +
              `<circle cx="${x}" cy="${y}" r="${magnified ? 2.1 : 1.25}" fill="#ffffff"/>`,
          )
          .join('');
        const tagSvg = magnified
          ? `<g transform="translate(${cluster.lx}, ${cluster.ly})">
              <rect x="-42" y="-8.5" width="84" height="15" rx="4" fill="rgba(8,16,28,0.86)" stroke="#62ecff" stroke-width="1"/>
              <text x="0" y="2.2" text-anchor="middle" font-family="Consolas, monospace" font-size="8.2" font-weight="700" fill="#bafbff">${cluster.label}</text>
            </g>`
          : '';
        return `<path d="${cluster.path}" fill="none" stroke="${lineColor}" stroke-width="${magnified ? 1.6 : 0.8}" stroke-opacity="${lineOpacity}" stroke-dasharray="${magnified ? 'none' : '2 2'}"/>${starsSvg}${tagSvg}`;
      })
      .join('')}
  </g>`;
}

export function renderBlackboardAndProps(state) {
  const keyStillHidden = !state.inventory.includes('brass_key');
  const chestOpen = state.mahoganyChestUnlocked;
  const boxOpen = state.strongboxUnlocked;

  return `<g id="diegetic-room-props">
    <!-- Subtle chalk geometric notes on the Slate Blackboard (262,381 -> 379,535) -->
    <g opacity="0.68" transform="translate(274, 404) rotate(2)">
      <text x="0" y="0" font-family="Georgia, serif" font-size="9.5" fill="#dce6ef" letter-spacing="0.6">SOLSTICE CIPHER</text>
      <text x="2" y="16" font-family="Consolas, monospace" font-size="8.4" fill="#cad8e5">I·W  II·Z  III·S  IV·HR</text>
      <line x1="0" y1="23" x2="76" y2="24" stroke="#cbd8e4" stroke-width="0.7" stroke-opacity="0.6"/>
      <text x="4" y="98" font-family="Consolas, monospace" font-size="8.6" fill="#e6eff7">⊕ = ☾ − 180°</text>
      <text x="6" y="112" font-family="Georgia, serif" font-size="8" fill="#c9d7e4">Syzygy Law</text>
    </g>

    <!-- Glinting Warded Brass Key bow tucked behind De Motu Stellarum resting on shelf -->
    ${
      keyStillHidden
        ? `<g transform="translate(226, 339)">
            <rect x="-4.5" y="-12" width="9" height="26" rx="1.2" fill="#6f1c24" stroke="#cfa04a" stroke-width="0.9"/>
            <circle cx="5" cy="-12" r="3.8" fill="none" stroke="#ffd984" stroke-width="1.7"/>
            <circle cx="5" cy="-12" r="6.5" fill="rgba(255,222,138,0.2)"/>
          </g>`
        : ''
    }

    <!-- Iron Strongbox Brass 4-Digit Celestial Keypad Escutcheon (448, 476) -->
    <g transform="translate(449, 476)">
      <rect x="-13" y="-15" width="26" height="30" rx="3" fill="#231c13" stroke="#d4a34d" stroke-width="1.4"/>
      <rect x="-9.5" y="-11.5" width="19" height="6" rx="1.2" fill="#0b0f17" stroke="#8f6b29" stroke-width="0.8"/>
      <circle cx="0" cy="-8.5" r="2" fill="${boxOpen ? '#4ef0b8' : '#ea4d58'}"/>
      ${[-6, 0, 6]
        .map((dx) =>
          [-1, 5, 11]
            .map((dy) => `<rect x="${dx - 2}" y="${dy - 2}" width="4" height="3.4" rx="0.7" fill="#dfb360"/>`)
            .join(''),
        )
        .join('')}
    </g>

    <!-- Locked Mahogany Chest Brass Escutcheon Jewel (1188, 493) -->
    <g transform="translate(1188, 493)">
      <circle cx="0" cy="0" r="6" fill="rgba(25,18,10,0.65)" stroke="#e5b861" stroke-width="1.2"/>
      <circle cx="0" cy="0" r="2.8" fill="${chestOpen ? '#4ef0b8' : '#e64f59'}"/>
    </g>
  </g>`;
}

export function renderVaultConduitSeals(state) {
  const s1 = state.seals.seal1;
  const s2 = state.seals.seal2;
  const s3 = state.seals.seal3;
  const mounted = state.astrolabeMounted || (state.inventory.includes('astrolabe_ring') && state.inventory.includes('gilded_pointer') && s2);

  const sealNode = (x, y, r, unlocked, roman) => `
    <g transform="translate(${x}, ${y})">
      <circle cx="0" cy="0" r="${r + 5}" fill="${unlocked ? 'rgba(78,240,184,0.24)' : 'rgba(230,79,89,0.16)'}"/>
      <circle cx="0" cy="0" r="${r}" fill="#141922" stroke="${unlocked ? '#66ffd0' : '#d6a450'}" stroke-width="2"/>
      <circle cx="0" cy="0" r="${r * 0.56}" fill="${unlocked ? '#48edb5' : '#cf434e'}"/>
      <rect x="-22" y="${r + 5}" width="44" height="12" rx="3" fill="rgba(10,13,20,0.84)" stroke="${unlocked ? '#48edb5' : '#a87d39'}" stroke-width="0.8"/>
      <text x="0" y="${r + 13.8}" text-anchor="middle" font-family="Consolas, monospace" font-size="8.2" font-weight="700" fill="${unlocked ? '#98ffe0' : '#f2d399'}">${roman}</text>
    </g>`;

  return `<g id="diegetic-vault-door">
    <!-- Illuminated Conduit Pipes along the painted upper brass vault arch -->
    <path d="M552,206 Q604,234 652,186" fill="none" stroke="${s1 ? '#52f0ba' : '#6e4e2a'}" stroke-width="${s1 ? 3 : 1.4}" stroke-opacity="${s1 ? 0.88 : 0.4}"/>
    <path d="M790,206 Q738,234 690,186" fill="none" stroke="${s3 ? '#52f0ba' : '#6e4e2a'}" stroke-width="${s3 ? 3 : 1.4}" stroke-opacity="${s3 ? 0.88 : 0.4}"/>

    ${sealNode(552, 206, 10, s1, 'SEAL I')}
    ${sealNode(671, 175, 13, s2, 'SEAL II')}
    ${sealNode(790, 206, 10, s3, 'SEAL III')}

    <!-- Central Vault Astrolabe Gear Socket (668, 404, rOuter = 68, rSocket = 23) -->
    <g transform="translate(668, 404)">
      <circle cx="0" cy="0" r="64" fill="none" stroke="${s3 ? '#52f0ba' : '#e8be6b'}" stroke-width="1.4" stroke-dasharray="4 6" stroke-opacity="0.72"/>
      ${
        mounted
          ? `<g transform="rotate(${state.astrolabe.outer})">
              <circle cx="0" cy="0" r="54" fill="none" stroke="#f0c671" stroke-width="3"/>
              <polygon points="0,-59 4,-49 -4,-49" fill="#52f0ba"/>
            </g>
            <g transform="rotate(${state.astrolabe.middle})">
              <circle cx="0" cy="0" r="38" fill="none" stroke="#45cfa8" stroke-width="2.4"/>
              <circle cx="0" cy="-38" r="3.2" fill="#f5d58c"/>
            </g>
            <g transform="rotate(${state.astrolabe.inner})">
              <polygon points="0,-25 4,0 0,18 -4,0" fill="#ffd984" stroke="#5b3d0e" stroke-width="1"/>
            </g>`
          : `<circle cx="0" cy="0" r="22" fill="rgba(12,15,22,0.55)" stroke="#d9a84f" stroke-width="1.5" stroke-dasharray="3 3"/>`
      }
      <circle cx="0" cy="0" r="5" fill="${s3 ? '#52f0ba' : '#d9a84f'}" stroke="#1b140b" stroke-width="1.2"/>
    </g>
  </g>`;
}

export function renderDiegeticRoomSvg(svgElement, state) {
  if (!svgElement) return;
  if (state.vaultUnsealed) {
    svgElement.innerHTML = '';
    return;
  }
  svgElement.innerHTML = [
    renderSkylightConstellations(state),
    renderPerspectiveWallClock(),
    renderBlackboardAndProps(state),
    renderVaultConduitSeals(state),
  ].join('');
}
