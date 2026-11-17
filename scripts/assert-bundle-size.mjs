/**
 * Fails the web build when its JavaScript grows past the budget (CLAUDE.md §29).
 *
 * @remarks
 * - **Why.** Every byte here is downloaded, parsed and run before the first
 *   screen on recipely.net, and nothing else noticed when a dependency or an
 *   eager import added a megabyte.
 * - **The budget sits just above today's size** (measured 2026-10-24: 7.74 MB
 *   raw, 1.89 MB gzip). Growing past it is a decision: raise the number in the
 *   same PR, with the reason in its description, as with coverage minimums.
 *   Raised 2026-11-14 from 1.95 to 1.98 MB gzip for the premium paywall (its screen,
 *   purchase flow and copy in 14 languages), then to 8.10 MB raw / 2.00 MB gzip
 *   for the limit dialog, the edit-screen language combo and the Siri hand-off
 *   that landed beside it (measured 8.02 MB raw, 1.98 MB gzip). Raised
 *   2026-11-17 to 8.20 MB raw for the chef (its drawing and animation data)
 *   and the "Your chef" wardrobe screen in 14 languages (measured 8.11 MB raw).
 * - **2026-11-17: languages load on demand on the web** (`locale-catalogues.web.ts`).
 *   Fourteen catalogues were ~1.3 MB of everyone's download and every feature
 *   added fourteen translations, so the budget failed three times in a day. The
 *   budget now measures what a visitor loads — the entry bundle plus the largest
 *   single on-demand chunk — measured 6.38 MB raw / 1.62 MB gzip for the entry;
 *   the budget keeps ~10% headroom above entry plus one language.
 *
 * Usage: node scripts/assert-bundle-size.mjs dist
 */
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const BUDGET = { rawBytes: 7_200_000, gzipBytes: 1_850_000 };

const dist = process.argv[2] ?? 'dist';
const jsDir = path.join(dist, '_expo/static/js/web');
if (!fs.existsSync(jsDir)) {
  console.error(`assert-bundle-size: ${jsDir} not found — run the web export first`);
  process.exit(1);
}

// A visitor downloads the entry bundle plus ONE on-demand chunk (their language),
// so the budget is the entry plus the largest of the others, not the sum of all.
const sizes = fs
  .readdirSync(jsDir)
  .filter((file) => file.endsWith('.js'))
  .map((name) => {
    const bytes = fs.readFileSync(path.join(jsDir, name));
    return { name, raw: bytes.length, gzip: gzipSync(bytes, { level: 9 }).length };
  });
const entries = sizes.filter((file) => file.name.startsWith('index-'));
const lazy = sizes.filter((file) => !file.name.startsWith('index-'));
const sum = (list, key) => list.reduce((total, file) => total + file[key], 0);
const largest = (key) => lazy.reduce((max, file) => Math.max(max, file[key]), 0);
const raw = sum(entries, 'raw') + largest('raw');
const gzip = sum(entries, 'gzip') + largest('gzip');

const mb = (n) => `${(n / 1_000_000).toFixed(2)} MB`;
const over = [];
if (raw > BUDGET.rawBytes) over.push(`raw ${mb(raw)} > ${mb(BUDGET.rawBytes)}`);
if (gzip > BUDGET.gzipBytes) over.push(`gzip ${mb(gzip)} > ${mb(BUDGET.gzipBytes)}`);
if (over.length > 0) {
  console.error(`assert-bundle-size: the web JavaScript a visitor loads is over budget (${over.join(', ')}). Find what grew, or raise BUDGET with the reason (CLAUDE.md §29).`);
  process.exit(1);
}
console.log(`assert-bundle-size: ${mb(raw)} raw, ${mb(gzip)} gzip — within budget`);
