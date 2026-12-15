// Twinlight Atelier — entry point for the make.fun spot-the-difference
// bounty (Node 22, standard library only).
//
// The game itself is the static site under game/ (index.html plus ES
// modules, no build step, no network). This program hands the entry
// in: it copies game/ and screenshots/ from beside this file into the
// output directory (/output in the grader, MAKEFUN_OUTPUT_DIR locally)
// and writes dossier.json there with buildDossier from the vendored
// make.fun library, exactly as the kit starter does.
//
// Every path is resolved from import.meta.url, never from the process
// working directory, so it runs identically from any cwd:
//   MAKEFUN_OUTPUT_DIR=/tmp/spot-out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps, as in the kit starter: only text_max_bytes
// shapes the dossier bytes; the rest refuse an entry the scorer would
// refuse (more than 4 screenshots or one over 256 KiB, oversized or
// overlong game/ paths).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`Twinlight Atelier: game, screenshots and dossier.json written to ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: buildDossier refuses this entry (${err.message})`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
