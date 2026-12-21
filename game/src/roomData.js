// Calibrated 1344x756 room hotspots and bespoke multi-layered SVG artifact definitions.

export const STAGE_WIDTH = 1344;
export const STAGE_HEIGHT = 756;

export const ARTIFACTS = Object.freeze([
  {
    id: 'starlight_lens',
    slot: 1,
    name: 'Silver Starlight Lens',
    shortName: 'Starlight Lens',
    subtitle: 'Achromatic Skylight Doublet',
    description:
      'Pocketed from the observatory eyepiece case. Magnifies the high leaded skylight panes so faint constellation star-counts resolve clearly.',
  },
  {
    id: 'brass_key',
    slot: 2,
    name: 'Warded Brass Key',
    shortName: 'Warded Key',
    subtitle: 'Hollow-Folio Chest Key',
    description:
      'Recovered from the hollow spine of De Motu Stellarum beside the brass ladder. Fits the warded keyhole of the Mahogany Chest.',
  },
  {
    id: 'astrolabe_ring',
    slot: 3,
    name: 'Bronze Astrolabe Ring',
    shortName: 'Astrolabe Ring',
    subtitle: '12-Sector Azimuth Wheel',
    description:
      'Engraved in 30° sectors from 0° North to 330°. Seats into the circular gear socket at the center of the Solstice Vault door.',
  },
  {
    id: 'star_scroll',
    slot: 4,
    name: 'Scorched Star Scroll',
    shortName: 'Star Scroll',
    subtitle: 'Plinth Strongbox Cipher',
    description:
      'Names the 4-digit strongbox order: [I: Corona Stars] · [II: Draco Stars] · [III: Vela Stars] · [IV: Frozen Solstice Clock Hour].',
  },
  {
    id: 'gilded_pointer',
    slot: 5,
    name: 'Gilded Sun-Dial Pointer',
    shortName: 'Gilded Pointer',
    subtitle: 'Inner Umbra Needle',
    description:
      'Precision golden alidade recovered from the Iron Strongbox. Completes the inner Umbra ring of the Vault Astrolabe.',
  },
  {
    id: 'alignment_plate',
    slot: 6,
    name: 'Eclipse Alignment Plate',
    shortName: 'Syzygy Plate',
    subtitle: 'Three-Ring Vault Law',
    description:
      'Outer Luna = Desk Chart Lunar Azimuth (240°). Middle Solis = Brass Orrery Arm (120°). Inner Umbra = Opposite Luna (Luna − 180°).',
  },
]);

export function getArtifactById(artifactId) {
  return ARTIFACTS.find((item) => item.id === artifactId) ?? null;
}

// Coordinates calibrated directly on 1344x756 room-closed.jpg grid.
export const ROOM_HOTSPOTS = Object.freeze([
  {
    id: 'skylight',
    label: 'Arched Constellation Skylight',
    x: 238,
    y: 8,
    w: 340,
    h: 205,
    acceptsArtifact: 'starlight_lens',
  },
  {
    id: 'bookshelf',
    label: 'Mahogany Shelf — De Motu Stellarum',
    x: 196,
    y: 282,
    w: 94,
    h: 76,
    acceptsArtifact: null,
  },
  {
    id: 'blackboard',
    label: 'Slate Blackboard Theorem',
    x: 252,
    y: 368,
    w: 136,
    h: 186,
    acceptsArtifact: null,
  },
  {
    id: 'strongbox',
    label: 'Iron Plinth Strongbox (4-Digit Keypad)',
    x: 394,
    y: 442,
    w: 88,
    h: 70,
    acceptsArtifact: 'star_scroll',
  },
  {
    id: 'vault_door',
    label: 'Solstice Vault Astrolabe Recess',
    x: 594,
    y: 332,
    w: 148,
    h: 146,
    acceptsArtifact: 'astrolabe_ring',
  },
  {
    id: 'spyglass',
    label: 'Brass Refracting Spyglass',
    x: 886,
    y: 426,
    w: 86,
    h: 88,
    acceptsArtifact: null,
  },
  {
    id: 'orrery',
    label: 'Geared Brass Orrery',
    x: 970,
    y: 440,
    w: 54,
    h: 68,
    acceptsArtifact: null,
  },
  {
    id: 'banker_lamp',
    label: 'Emerald Banker’s Lamp',
    x: 1024,
    y: 404,
    w: 66,
    h: 88,
    acceptsArtifact: null,
  },
  {
    id: 'desk_chart',
    label: 'Unrolled Solstice Azimuth Chart',
    x: 984,
    y: 494,
    w: 158,
    h: 64,
    acceptsArtifact: null,
  },
  {
    id: 'wall_clock',
    label: 'Stopped Solstice Chronometer',
    x: 1080,
    y: 268,
    w: 102,
    h: 132,
    acceptsArtifact: null,
  },
  {
    id: 'mahogany_chest',
    label: 'Locked Mahogany Astrologer’s Chest',
    x: 1156,
    y: 458,
    w: 108,
    h: 76,
    acceptsArtifact: 'brass_key',
  },
]);

export function renderArtifactSvgIcon(artifactId) {
  switch (artifactId) {
    case 'starlight_lens':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <defs>
          <radialGradient id="gLens" cx="38%" cy="34%" r="65%">
            <stop offset="0%" stop-color="#e9ffff"/>
            <stop offset="45%" stop-color="#7ce7ff"/>
            <stop offset="100%" stop-color="#1b5978"/>
          </radialGradient>
        </defs>
        <circle cx="22" cy="21" r="14" fill="url(#gLens)" stroke="#d9e5f2" stroke-width="3"/>
        <circle cx="22" cy="21" r="10.5" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="1.2"/>
        <path d="M16 14 C18 12, 22 12, 25 14" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none"/>
        <path d="M32 31 L42 41" stroke="#cfa14e" stroke-width="5" stroke-linecap="round"/>
        <path d="M32 31 L42 41" stroke="#fbe3a8" stroke-width="2" stroke-linecap="round"/>
      </svg>`;

    case 'brass_key':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="15" cy="24" r="8.5" fill="none" stroke="#f0c775" stroke-width="3.4"/>
        <circle cx="15" cy="24" r="3.5" fill="none" stroke="#b98732" stroke-width="1.8"/>
        <path d="M23.5 24 L42 24 M34 24 L34 32 M39 24 L39 30 M34 29 L37 29" stroke="#f0c775" stroke-width="3.4" stroke-linecap="round"/>
        <circle cx="15" cy="15.5" r="1.6" fill="#fff2cc"/>
      </svg>`;

    case 'astrolabe_ring':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="17" fill="none" stroke="#d8a452" stroke-width="4.2"/>
        <circle cx="24" cy="24" r="11" fill="none" stroke="#45cfa8" stroke-width="2"/>
        <path d="M24 7 V12 M24 36 V41 M7 24 H12 M36 24 H41 M12 12 L15.5 15.5 M32.5 32.5 L36 36 M36 12 L32.5 15.5 M15.5 32.5 L12 36" stroke="#fbe3a8" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="24" cy="24" r="3.5" fill="#18202c" stroke="#f0c775" stroke-width="2"/>
      </svg>`;

    case 'star_scroll':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="11" y="9" width="26" height="30" rx="4" fill="#f3e4be" stroke="#9e7432" stroke-width="2.4"/>
        <rect x="8" y="7" width="32" height="5" rx="2.5" fill="#d8b979" stroke="#7d581e" stroke-width="1.6"/>
        <rect x="8" y="36" width="32" height="5" rx="2.5" fill="#d8b979" stroke="#7d581e" stroke-width="1.6"/>
        <path d="M16 18 H32 M16 24 H28 M16 30 H31" stroke="#5b3b14" stroke-width="2" stroke-linecap="round"/>
        <circle cx="31" cy="25" r="3.2" fill="#c83e48"/>
      </svg>`;

    case 'gilded_pointer':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <polygon points="24,6 30,23 24,42 18,23" fill="#f5cf7b" stroke="#8e6219" stroke-width="2"/>
        <polygon points="24,9 28,23 24,23" fill="#fff4d2"/>
        <circle cx="24" cy="23" r="4.5" fill="#1a2433" stroke="#fbe2a4" stroke-width="2.2"/>
      </svg>`;

    case 'alignment_plate':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="8" y="10" width="32" height="28" rx="5" fill="#23313d" stroke="#e5ba67" stroke-width="2.5"/>
        <circle cx="24" cy="24" r="9.5" fill="none" stroke="#52f0ba" stroke-width="2"/>
        <path d="M15 24 H33 M24 15 V33" stroke="#f2cf83" stroke-width="1.6"/>
        <circle cx="19" cy="28" r="2.2" fill="#f2cf83"/>
        <circle cx="29" cy="20" r="2.2" fill="#52f0ba"/>
      </svg>`;

    default:
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="11" fill="none" stroke="rgba(201,154,73,0.35)" stroke-dasharray="3 3" stroke-width="1.6"/>
      </svg>`;
  }
}
