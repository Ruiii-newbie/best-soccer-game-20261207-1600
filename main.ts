// Senja Strikers — entry program (Node 22, standard library only).
// Hands the game in: copies game/ and screenshots/ beside this file to
// /output and writes /output/dossier.json with the vendored make.fun
// library. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail loudly, before copying anything, when the game entry point is absent:
// a dossier without a playable game would waste the grader's run.
if (!existsSync(join(here, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html is missing, nothing to hand in');
  process.exitCode = 1;
  process.exit(1);
}

// The scorer refuses more than 4 screenshots or one over 256 KiB, so check
// the dossier shots up front instead of handing in an entry it must refuse.
import { readdirSync, statSync } from 'node:fs';
const shotDir = join(here, 'screenshots');
if (existsSync(shotDir)) {
  const shots = readdirSync(shotDir).filter((f) => !f.startsWith('.'));
  if (shots.length < 3 || shots.length > 4) {
    console.error(`main.ts: expected 3-4 screenshots, found ${shots.length}`);
    process.exitCode = 1;
    process.exit(1);
  }
  for (const shot of shots) {
    const bytes = statSync(join(shotDir, shot)).size;
    if (bytes > 262144) {
      console.error(`main.ts: screenshot ${shot} is ${bytes} bytes, over the 256 KiB cap`);
      process.exitCode = 1;
      process.exit(1);
    }
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all,
// or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written to ' + out);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('main.ts: no dossier.json written: ' + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
