// Causal puzzle chain, hotspots & artifact SVG icons.
export function deriveCelestialPin() {
  return CONSTELLATION_CLUES.map((c) => c.stars).join('') + String(ECLIPSE_CLOCK_HOUR);
}

import {
  collectArtifact,
  getRoomState,
  hasArtifact,
  markArtifactUsed,
  unlockSeal,
  updateRoomState,
} from './state.js';
import { soundEngine, recordProgressPulse, recordUnproductiveAttempt } from './hintsAndAudio.js';
import { openStrongboxKeypad } from './keypad.js';
import { openVaultAstrolabeDial } from './astrolabe.js';

export const STAGE_WIDTH = 1344;
export const STAGE_HEIGHT = 756;

export const ECLIPSE_CLOCK_HOUR = 8;
export const CONSTELLATION_CLUES = Object.freeze([
  { id: 'corona', label: 'I · CORONA', stars: 4, lx: 318, ly: 70, points: [[300, 32], [322, 18], [345, 34], [322, 53]], path: 'M300,32 L322,18 L345,34 L322,53 Z' },
  { id: 'draco', label: 'II · DRACO', stars: 7, lx: 472, ly: 93, points: [[428, 22], [447, 13], [476, 26], [452, 35], [491, 47], [474, 61], [459, 77]], path: 'M428,22 L447,13 L476,26 L452,35 L428,22 M476,26 L491,47 L474,61 L459,77' },
  { id: 'vela', label: 'III · VELA', stars: 3, lx: 425, ly: 179, points: [[404, 154], [425, 161], [445, 134]], path: 'M404,154 L425,161 L445,134 Z' },
]);

export const INSTRUMENT_BEARINGS = Object.freeze({
  lunaChartDeg: 240,
  solisOrreryDeg: 120,
});

export function getRequiredAstrolabeAngles() {
  const outer = INSTRUMENT_BEARINGS.lunaChartDeg;
  const middle = INSTRUMENT_BEARINGS.solisOrreryDeg;
  const inner = ((outer - 180) % 360 + 360) % 360;
  return { outer, middle, inner };
}

export function verifySyzygyAlignment(astrolabe) {
  const req = getRequiredAstrolabeAngles();
  return {
    outerAligned: astrolabe.outer === req.outer,
    middleAligned: astrolabe.middle === req.middle,
    innerAligned: astrolabe.inner === req.inner,
    syncCount:
      (astrolabe.outer === req.outer ? 1 : 0) +
      (astrolabe.middle === req.middle ? 1 : 0) +
      (astrolabe.inner === req.inner ? 1 : 0),
    solved:
      astrolabe.outer === req.outer &&
      astrolabe.middle === req.middle &&
      astrolabe.inner === req.inner,
  };
}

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

export const ROOM_HOTSPOTS = Object.freeze([
  { id: 'skylight', label: 'Arched Constellation Skylight', x: 238, y: 8, w: 340, h: 205, acceptsArtifact: 'starlight_lens' },
  { id: 'bookshelf', label: 'Mahogany Shelf — De Motu Stellarum', x: 196, y: 282, w: 94, h: 76, acceptsArtifact: null },
  { id: 'blackboard', label: 'Slate Blackboard Theorem', x: 252, y: 368, w: 136, h: 186, acceptsArtifact: null },
  { id: 'strongbox', label: 'Iron Plinth Strongbox (4-Digit Keypad)', x: 394, y: 442, w: 88, h: 70, acceptsArtifact: 'star_scroll' },
  { id: 'vault_door', label: 'Solstice Vault Astrolabe Recess', x: 594, y: 332, w: 148, h: 146, acceptsArtifact: 'astrolabe_ring' },
  { id: 'spyglass', label: 'Brass Refracting Spyglass', x: 886, y: 426, w: 86, h: 88, acceptsArtifact: null },
  { id: 'orrery', label: 'Geared Brass Orrery', x: 970, y: 440, w: 54, h: 68, acceptsArtifact: null },
  { id: 'banker_lamp', label: 'Emerald Banker’s Lamp', x: 1024, y: 404, w: 66, h: 88, acceptsArtifact: null },
  { id: 'desk_chart', label: 'Unrolled Solstice Azimuth Chart', x: 984, y: 494, w: 158, h: 64, acceptsArtifact: null },
  { id: 'wall_clock', label: 'Stopped Solstice Chronometer', x: 1080, y: 268, w: 102, h: 132, acceptsArtifact: null },
  { id: 'mahogany_chest', label: 'Locked Mahogany Astrologer’s Chest', x: 1156, y: 458, w: 108, h: 76, acceptsArtifact: 'brass_key' },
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

export function canUnlockMahoganyChest(state) {
  return hasArtifact('brass_key', state) && !state.mahoganyChestUnlocked;
}

export function canMountVaultAstrolabe(state) {
  return hasArtifact('astrolabe_ring', state) && hasArtifact('gilded_pointer', state);
}

function openClueCard(kicker, title, body, parchment, chronicle) {
  updateRoomState((prev) => ({
    ...prev,
    chronicle: chronicle ?? prev.chronicle,
    activeInspector: {
      type: 'clue',
      payload: { kicker, title, body, parchment },
    },
  }));
}

export function inspectHotspot(hotspotId, callbacks = {}) {
  const cur = getRoomState();
  if (cur.vaultUnsealed) return;

  updateRoomState((prev) => ({ ...prev, inspectionsCount: prev.inspectionsCount + 1 }));

  switch (hotspotId) {
    case 'spyglass': {
      collectArtifact('starlight_lens');
      if (!cur.spyglassInspected) {
        soundEngine.playArtifactPickup();
        recordProgressPulse();
        updateRoomState({ spyglassInspected: true });
      } else {
        soundEngine.playBrassClick(1.06);
      }
      openClueCard(
        'DRAFTING TABLE · REFRACTING INSTRUMENT',
        'Brass Refracting Spyglass',
        'Its silver eyepiece doublet matches the Silver Starlight Lens in your pocket, angled toward the high leaded skylight.',
        '<strong>Barrel Engraving:</strong> <em>“Hold the silver doublet toward the high skylight glass to resolve the three solstice constellations. My chest key sleeps inside the hollow crimson spine of De Motu Stellarum beside the ladder’s crown.”</em>',
        'Spyglass engraving noted: De Motu Stellarum beside the brass ladder hides the Mahogany Chest key.',
      );
      return;
    }

    case 'bookshelf': {
      const pickedKey = collectArtifact(
        'brass_key',
        'Found the Warded Brass Key hidden inside De Motu Stellarum! Try it on the Locked Mahogany Chest.',
      );
      if (pickedKey) {
        soundEngine.playArtifactPickup();
        updateRoomState({ bookshelfSearched: true });
      } else {
        soundEngine.playBrassClick(0.95);
      }
      openClueCard(
        'UPPER MAHOGANY SHELF · BESIDE BRASS LADDER',
        'De Motu Stellarum (Hollow Folio)',
        pickedKey
          ? 'Tipping back the crimson-and-gold binding reveals a carved velvet cavity holding an ornate Warded Brass Key!'
          : 'The hollow crimson folio rests open beside the ladder; you already claimed the Warded Brass Key.',
        '<strong>Margin Note:</strong> <em>“For the mahogany coffer on my drafting desk — wherein Seal I’s bronze azimuth ring is kept.”</em>',
      );
      return;
    }

    case 'mahogany_chest': {
      if (cur.mahoganyChestUnlocked) {
        soundEngine.playBrassClick(1.0);
        openClueCard(
          'SEAL I DISENGAGED · DRAFTING TABLE',
          'Unlocked Mahogany Chest',
          'The warded brass lock stands open, and the left conduit lamp above the Solstice Vault glows emerald-gold.',
          '<strong>Scorched Star Scroll Recap:</strong> Enter <strong>[I: Corona ★] · [II: Draco ★] · [III: Vela ★] · [IV: Frozen Clock Hour]</strong> into the Plinth Strongbox keypad.',
        );
        return;
      }

      if (canUnlockMahoganyChest(cur)) {
        soundEngine.playBrassClick(0.84);
        soundEngine.playSealUnlockedChord();
        recordProgressPulse();
        markArtifactUsed('brass_key');
        updateRoomState({ mahoganyChestUnlocked: true });
        collectArtifact('astrolabe_ring');
        collectArtifact('star_scroll');
        unlockSeal(
          'seal1',
          'Seal I disengaged! Recovered the Bronze Astrolabe Ring and Scorched Star Scroll from the Mahogany Chest.',
        );
        if (callbacks.onSealPulse) callbacks.onSealPulse(552 / 1344, 206 / 756);
        openClueCard(
          'SEAL I DISENGAGED · LOCK I SOLVED',
          'Mahogany Astrologer’s Chest Unsealed',
          'The Warded Brass Key turns with a resonant clockwork clunk! Seal I above the vault door blazes emerald-gold.',
          '<strong>Recovered:</strong> <em>Bronze Astrolabe Ring</em> &amp; <em>Scorched Star Scroll</em>.<br/><strong>Scroll Cipher (Plinth Strongbox):</strong> <em>“Count the stars of <strong>I · Corona</strong>, <strong>II · Draco</strong>, and <strong>III · Vela</strong> through the Silver Lens, followed by <strong>IV · the Roman Hour</strong> where the Solstice Clock froze.”</em>',
        );
        return;
      }

      soundEngine.playErrorThud();
      recordUnproductiveAttempt();
      openClueCard(
        'LOCK I · WARDED BRASS KEYHOLE',
        'Locked Mahogany Chest',
        'A heavy warded keyhole bars the lid, wired directly to Seal I on the vault arch.',
        '<strong>Hint of Brass:</strong> Inspect the instruments on this desk or search the upper mahogany bookshelves beside the ladder for its key.',
        'The Mahogany Chest requires a Warded Brass Key.',
      );
      return;
    }

    case 'skylight': {
      if (hasArtifact('starlight_lens', cur)) {
        soundEngine.playStarlightChime();
        recordProgressPulse();
        updateRoomState({ skylightRevealed: true, equippedArtifactId: 'starlight_lens' });
        openClueCard(
          'CLUE IN PLAIN SIGHT · SILVER LENS MAGNIFICATION',
          'Arched Skylight Constellations',
          'Raising the Silver Starlight Lens resolves the leaded skylight panes into three luminous solstice constellations:',
          '<strong>Pane I — Corona Minor (Upper-Left):</strong> <strong>4</strong> bright stars<br/><strong>Pane II — Draco Septem (Zenith-Right):</strong> <strong>7</strong> bright stars<br/><strong>Pane III — Vela Triad (Below Crescent):</strong> <strong>3</strong> bright stars',
          'Skylight resolved through Silver Lens: I·Corona = 4★, II·Draco = 7★, III·Vela = 3★.',
        );
        return;
      }
      soundEngine.playBrassClick(0.88);
      recordUnproductiveAttempt();
      openClueCard(
        'HIGH LEADED GLASS · NIGHT SKY',
        'Arched Constellation Skylight',
        'Three faint star clusters glimmer beside the crescent moon high in the skylight, too distant to count accurately with the naked eye.',
        '<strong>Observation:</strong> An optical lens from the astronomer’s drafting table would bring those star clusters into sharp focus.',
        'The skylight stars are too high to count naked-eyed — find an optical lens.',
      );
      return;
    }

    case 'wall_clock': {
      soundEngine.playBrassClick(1.18);
      updateRoomState({ clockInspected: true });
      openClueCard(
        'EAST BURGUNDY WALL · ECLIPSE CHRONOMETER',
        'Stopped Brass Wall Clock (VIII : XX)',
        'Its pendulum ceased swinging at the exact moment the Solstice Eclipse sealed the chamber.',
        '<strong>Pierced Hour Hand:</strong> Frozen squarely on Roman <strong>VIII (8)</strong>.<br/><strong>Minute Hand:</strong> Pointing to Roman <strong>IV</strong> (twenty minutes past — <strong>120°</strong> clockwise from XII).',
        'The Solstice Wall Clock is frozen at Hour VIII (8) and Minute IV (120°).',
      );
      return;
    }

    case 'blackboard': {
      soundEngine.playBrassClick(0.92);
      updateRoomState({ blackboardRead: true });
      openClueCard(
        'CHALK GEOMETRY · ASTRONOMER’S EASEL',
        'Slate Blackboard Theorem',
        'Two geometric proofs are chalked cleanly across the dark slate:',
        '<strong>1. Plinth Strongbox Sequence:</strong> <em>[I · West Skylight ★] — [II · Zenith Skylight ★] — [III · Lower Skylight ★] — [IV · Eclipse Clock Hour]</em>.<br/><strong>2. Vault Law of Syzygy:</strong> <em>Inner Umbra (⊕) stands directly opposite Outer Luna (☾) across the meridian:</em> <strong>Umbra = Luna − 180°</strong>.',
        'Blackboard read: Strongbox uses the 3 skylight star counts + clock hour; Vault Inner Umbra = Luna − 180°.',
      );
      return;
    }

    case 'strongbox': {
      if (cur.strongboxUnlocked) {
        soundEngine.playBrassClick(1.04);
        openClueCard(
          'SEAL II DISENGAGED · STONE PLINTH',
          'Unlocked Iron Strongbox (4 · 7 · 3 · 8)',
          'The 4-digit brass celestial keypad shows emerald release; Seal II at the crown of the vault arch burns bright.',
          '<strong>Recovered Components:</strong> <em>Gilded Sun-Dial Pointer</em> &amp; <em>Eclipse Alignment Plate</em> — ready for the center Vault Door socket.',
        );
        return;
      }
      openStrongboxKeypad();
      return;
    }

    case 'orrery': {
      soundEngine.playGearRatchet(true);
      updateRoomState({ orreryInspected: true });
      openClueCard(
        'DRAFTING TABLE · PLANETARY GEARWORK',
        'Geared Brass Orrery',
        'Three interlocking brass meridian rings hold a gilded sun sphere against an engraved degree collar.',
        '<strong>Perihelion Reading:</strong> The locked planetary arm points squarely to <strong>☉ SOLIS = 120° (ESE)</strong> — matching the chronometer’s Roman <em>IV</em> hand.',
        'Brass Orrery reading: Middle Ring (Solis) locks at 120° ESE.',
      );
      return;
    }

    case 'desk_chart': {
      soundEngine.playBrassClick(1.05);
      updateRoomState({ chartInspected: true });
      openClueCard(
        'DRAFTING TABLE · ILLUMINATED PARCHMENT',
        'Unrolled Solstice Azimuth Chart',
        cur.lampLit
          ? 'Bathed in the Emerald Banker’s Lamp glow, phosphor-green azimuth lines shimmer across the compass rose:'
          : 'Dim ink lines trace a 12-sector horizon rose. Flipping on the Emerald Banker’s Lamp makes the phosphor markings blaze clearly:',
        '<strong>Lunar Horizon Bearing:</strong> At the Solstice Eclipse, <strong>☾ LUNA (Outer Ring)</strong> stands at <strong>240° WSW</strong>.',
        'Solstice Azimuth Chart reading: Outer Ring (Luna) stands at 240° WSW.',
      );
      return;
    }

    case 'banker_lamp': {
      soundEngine.playBrassClick(1.28);
      updateRoomState((prev) => ({
        ...prev,
        lampLit: !prev.lampLit,
        chronicle: !prev.lampLit
          ? 'Emerald Banker’s Lamp illuminated — warm emerald light reveals phosphor markings on the Desk Azimuth Chart.'
          : 'Emerald Banker’s Lamp dimmed.',
      }));
      return;
    }

    case 'vault_door': {
      if (canMountVaultAstrolabe(cur) || cur.astrolabeMounted) {
        openVaultAstrolabeDial();
        return;
      }
      soundEngine.playErrorThud();
      recordUnproductiveAttempt();
      const missing = [];
      if (!hasArtifact('astrolabe_ring', cur)) missing.push('Bronze Astrolabe Ring (from Seal I Mahogany Chest)');
      if (!hasArtifact('gilded_pointer', cur)) missing.push('Gilded Sun-Dial Pointer (from Seal II Iron Strongbox)');
      openClueCard(
        'LOCK III · CENTRAL VAULT GEAR SOCKET',
        'Solstice Vault Recess Incomplete',
        'The monumental copper-and-oak vault door houses a 12-sector bronze gear socket awaiting its removable astrolabe assembly.',
        `<strong>Missing Components:</strong><br/>• ${missing.join('<br/>• ')}`,
        'Unlock Seals I & II first to recover the Bronze Astrolabe Ring and Gilded Pointer.',
      );
      return;
    }
  }
}
