// Causal puzzle chain & room hotspot interaction rules for The Nocturne Observatory.

import {
  collectArtifact,
  getRoomState,
  hasArtifact,
  markArtifactUsed,
  unlockSeal,
  updateRoomState,
} from './state.js';
import { soundEngine } from './audio.js';
import { recordProgressPulse, recordUnproductiveAttempt } from './hints.js';
import { openStrongboxKeypad } from './starKeypad.js';
import { openVaultAstrolabeDial } from './astrolabeDial.js';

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

  updateRoomState((prev) => ({
    ...prev,
    inspectionsCount: prev.inspectionsCount + 1,
  }));

  switch (hotspotId) {
    case 'spyglass': {
      const firstPickup = collectArtifact(
        'starlight_lens',
        'Recovered the Silver Starlight Lens from the spyglass! Barrel note mentions De Motu Stellarum beside the ladder.',
      );
      if (firstPickup) {
        soundEngine.playArtifactPickup();
        updateRoomState({ spyglassInspected: true });
      } else {
        soundEngine.playBrassClick(1.06);
      }
      openClueCard(
        'DRAFTING TABLE · REFRACTING INSTRUMENT',
        'Brass Refracting Spyglass',
        firstPickup
          ? 'The silver achromatic eyepiece unscrews smoothly into your palm — Silver Starlight Lens added to inventory.'
          : 'The eyepiece socket stands empty; you already carry the Silver Starlight Lens.',
        '<strong>Barrel Engraving:</strong> <em>“Hold the silver doublet toward the high skylight glass to resolve the three solstice constellations. My chest key sleeps inside the hollow crimson spine of De Motu Stellarum beside the ladder’s crown.”</em>',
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
        updateRoomState({
          skylightRevealed: true,
          equippedArtifactId: 'starlight_lens',
        });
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
