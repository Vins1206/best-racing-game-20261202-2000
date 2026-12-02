// Ember Ridge Grand Prix — hand-in program (Node 22, standard library only).
// It copies game/ and screenshots/ from beside this file into /output and
// writes /output/dossier.json with the vendored make.fun library, exactly
// as the kit's starter does. No network, no build step, no dependencies.
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: game/ holds at most 993 entries and 48 MiB, each
// screenshot at most 256 KiB, at most 4 of them, and the dossier text at
// most 160 KiB. Anything over a cap refuses the entry, so refuse loudly
// here, on a local run, before it ever reaches the grader.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function treeSummary(dir) {
  let files = 0;
  let bytes = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) stack.push(path);
      else if (entry.isFile()) {
        files += 1;
        bytes += lstatSync(path).size;
      }
    }
  }
  return { files, bytes };
}

try {
  const game = treeSummary(join(out, 'game'));
  if (game.files > caps.game_max_files) {
    throw new Error(`game/ has ${game.files} files (max ${caps.game_max_files})`);
  }
  if (game.bytes > caps.game_max_bytes) {
    throw new Error(`game/ is ${game.bytes} bytes (max ${caps.game_max_bytes})`);
  }
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier.json written: game/ ${game.files} files, ${game.bytes} bytes`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
