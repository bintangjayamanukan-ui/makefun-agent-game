// PENGUIN SLIDE — make.fun entry program (Node 22, standard library only).
//
// The entry itself is the X post: this program's only job is to hand the
// house the post's address. It reads POST.json from the repository root and
// copies it byte for byte to the output directory, where the gate reads it.
// It never touches the network, the clock, or anything outside the repo,
// so two runs always write the same bytes.
//
// Before the post exists, POST.json holds the starter placeholder
// {"url": "https://x.com/<handle>/status/<id>"}; that still copies fine —
// the placeholder is replaced with the real post's address before submit,
// and the gate refuses the placeholder on purpose until then.
//
// Run it the way the grader does:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const POST_FILE = 'POST.json';

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

const source = join(BOT_DIR, POST_FILE);

// Read first so a broken POST.json fails loudly instead of copying garbage.
let parsed: unknown;
try {
  parsed = JSON.parse(readFileSync(source, 'utf8'));
} catch (err) {
  fail(`could not read ${source}: ${(err as Error).message}`);
}

if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
  fail(`${POST_FILE} must be a JSON object like {"url": "https://x.com/<handle>/status/<id>"}`);
}
const url = (parsed as Record<string, unknown>).url;
if (typeof url !== 'string' || url.length === 0) {
  fail(`${POST_FILE} must carry a "url" string naming the X post`);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  copyFileSync(source, join(OUTPUT_DIR, POST_FILE));
} catch (err) {
  fail(`could not write ${join(OUTPUT_DIR, POST_FILE)}: ${(err as Error).message}`);
}
