// Emberfall Sigils — make.fun entry point.
// Copies the static game and its screenshots beside this file into the
// output directory, then writes dossier.json via the kit's buildDossier.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(from: string, to: string): void {
  if (!existsSync(from)) {
    throw new DossierError(`entry is missing ${from} beside main.ts`);
  }
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true, force: true });
}

function requireScreenshots(root: string): void {
  // The dossier wants 3-4 screenshots; fail early with a clear message
  // rather than copying a tree the grader would refuse.
  for (const name of ['1-start.jpg', '2-combat.jpg', '3-map.jpg', '4-boss.jpg']) {
    if (!existsSync(join(root, 'screenshots', name))) {
      throw new DossierError(`entry is missing screenshots/${name}`);
    }
  }
}

function main(): void {
  const root = dirname(fileURLToPath(import.meta.url));
  const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  requireScreenshots(root);
  mkdirSync(out, { recursive: true });
  copyTree(join(root, 'game'), join(out, 'game'));
  copyTree(join(root, 'screenshots'), join(out, 'screenshots'));
  const dossier = buildDossier(out, CAPS);
  writeFileSync(join(out, 'dossier.json'), dossier);
}

try {
  main();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
  } else {
    console.error(`entry failed: ${err instanceof Error ? err.message : String(err)}`);
  }
  process.exitCode = 1;
}
