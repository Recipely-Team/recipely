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
 *   Gzip raised the same day to 2.05 MB for the design sync (two-column web
 *   Profile, Activity cards) and the always-on Premium row (measured 2.00 MB).
 *
 * Usage: node scripts/assert-bundle-size.mjs dist
 */
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const BUDGET = { rawBytes: 8_200_000, gzipBytes: 2_050_000 };

const dist = process.argv[2] ?? 'dist';
const jsDir = path.join(dist, '_expo/static/js/web');
if (!fs.existsSync(jsDir)) {
  console.error(`assert-bundle-size: ${jsDir} not found — run the web export first`);
  process.exit(1);
}

let raw = 0;
let gzip = 0;
for (const name of fs.readdirSync(jsDir).filter((file) => file.endsWith('.js'))) {
  const bytes = fs.readFileSync(path.join(jsDir, name));
  raw += bytes.length;
  gzip += gzipSync(bytes, { level: 9 }).length;
}

const mb = (n) => `${(n / 1_000_000).toFixed(2)} MB`;
const over = [];
if (raw > BUDGET.rawBytes) over.push(`raw ${mb(raw)} > ${mb(BUDGET.rawBytes)}`);
if (gzip > BUDGET.gzipBytes) over.push(`gzip ${mb(gzip)} > ${mb(BUDGET.gzipBytes)}`);
if (over.length > 0) {
  console.error(`assert-bundle-size: the web JavaScript is over budget (${over.join(', ')}). Find what grew, or raise BUDGET with the reason (CLAUDE.md §29).`);
  process.exit(1);
}
console.log(`assert-bundle-size: ${mb(raw)} raw, ${mb(gzip)} gzip — within budget`);
