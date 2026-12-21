// Entrypoint for "The Nocturne Observatory" (Node 22, standard library only).
// Copies game/ and screenshots/ into MAKEFUN_OUTPUT_DIR (or /output inside the grader)
// and writes deterministic dossier.json via vendor/makefun-game.ts.

import {
  closeSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const SCORER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function stageObservatoryBundle(sourceRoot: string, destinationRoot: string): void {
  mkdirSync(destinationRoot, { recursive: true });
  cpSync(join(sourceRoot, 'game'), join(destinationRoot, 'game'), { recursive: true });

  const targetShots = join(destinationRoot, 'screenshots');
  mkdirSync(targetShots, { recursive: true });
  const sourceShots = join(sourceRoot, 'screenshots');
  if (existsSync(sourceShots)) {
    cpSync(sourceShots, targetShots, { recursive: true });
  }
}

function collectBundleDiagnostics(dir: string, caps: DossierCaps): string[] {
  const issues: string[] = [];
  const fmt = (value: number): string => value.toLocaleString('en-US');
  const gameDir = join(dir, 'game');

  let gameExists = false;
  try {
    gameExists = lstatSync(gameDir).isDirectory();
  } catch {
    gameExists = false;
  }

  if (!gameExists) {
    issues.push('dossier: game/ directory is missing');
  } else {
    let entryCount = 0;
    let totalBytes = 0;
    let foundIndex = false;
    const queue = [''];

    while (queue.length > 0) {
      const relDir = queue.pop()!;
      const absDir = relDir === '' ? gameDir : join(gameDir, relDir);
      for (const item of readdirSync(absDir, { withFileTypes: true })) {
        const relPath = relDir === '' ? item.name : `${relDir}/${item.name}`;
        entryCount += 1;
        const pathLen = Buffer.byteLength(relPath);
        const maxPath = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
        if (pathLen > maxPath) {
          issues.push(`dossier cap: game/${relPath} path length ${fmt(pathLen)} exceeds ${fmt(maxPath)}`);
        }
        const st = lstatSync(join(gameDir, relPath));
        if (st.isDirectory()) {
          queue.push(relPath);
        } else if (st.isFile()) {
          totalBytes += st.size;
          if (relPath === 'index.html') {
            foundIndex = true;
            if (st.size > INDEX_HTML_MAX_BYTES) {
              issues.push(`dossier cap: game/index.html is ${fmt(st.size)} bytes`);
            }
          }
        } else {
          issues.push(`dossier: game/${relPath} must be a regular file or directory`);
        }
      }
    }

    if (!foundIndex) issues.push('dossier: game/index.html is missing');
    if (caps.game_max_files !== undefined && entryCount > caps.game_max_files) {
      issues.push(`dossier cap: game/ has ${fmt(entryCount)} entries (max ${fmt(caps.game_max_files)})`);
    }
    if (caps.game_max_bytes !== undefined && totalBytes > caps.game_max_bytes) {
      issues.push(`dossier cap: game/ totals ${fmt(totalBytes)} bytes (max ${fmt(caps.game_max_bytes)})`);
    }
  }

  const shotsDir = join(dir, 'screenshots');
  try {
    if (!lstatSync(shotsDir).isDirectory()) throw new Error('missing');
    const files = readdirSync(shotsDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
    const maxCount = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
    const maxBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
    if (files.length === 0) issues.push('dossier: screenshots/ contains no images');
    if (files.length > maxCount) issues.push(`dossier cap: screenshots/ has ${files.length} images (max ${maxCount})`);

    const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const file of files) {
      const fullPath = join(shotsDir, file);
      const size = lstatSync(fullPath).size;
      if (size > maxBytes) {
        issues.push(`dossier cap: screenshots/${file} is ${fmt(size)} bytes (max ${fmt(maxBytes)})`);
      }
      const header = Buffer.alloc(8);
      const fd = openSync(fullPath, 'r');
      try {
        readSync(fd, header, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isJpeg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
      if (!header.equals(pngSig) && !isJpeg) {
        issues.push(`dossier: screenshots/${file} is neither PNG nor JPEG`);
      }
    }
  } catch {
    issues.push('dossier: screenshots/ directory is missing');
  }

  return issues;
}

stageObservatoryBundle(repoRoot, outputDir);

try {
  const dossierBytes = buildDossier(outputDir, SCORER_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const details = collectBundleDiagnostics(outputDir, SCORER_CAPS);
  console.error(
    details.length > 0
      ? [`main.ts: buildDossier rejected output (${details.length}):`, ...details.map((d) => `  ${d}`), `(${err.message})`].join('\n')
      : `main.ts: buildDossier error: ${err.message}`,
  );
  process.exitCode = 1;
}
