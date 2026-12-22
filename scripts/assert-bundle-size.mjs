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
 * - **2026-12-17: every page is its own file** (`route-context-lazy.js`). The budget
 *   measures the heaviest page plus the heaviest language: 5.18 MB raw / 1.26 MB
 *   gzip, against 6.64 / 1.67 for the single file before it.
 * - **2026-12-22: the web stops carrying native-only code** — React Native
 *   Firebase behind the no-op crash reporter, the full icon glyph maps: 4.69 MB
 *   raw / 1.14 MB gzip. Budget lowered to keep ~10% headroom.
 *
 * Usage: node scripts/assert-bundle-size.mjs dist
 */
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { appPages } from './app-page-scripts.mjs';

const BUDGET = { rawBytes: 5_150_000, gzipBytes: 1_250_000 };

const dist = process.argv[2] ?? 'dist';
const jsDir = path.join(dist, '_expo/static/js/web');
if (!fs.existsSync(jsDir)) {
  console.error(`assert-bundle-size: ${jsDir} not found — run the web export first`);
  process.exit(1);
}

// A visitor downloads the scripts of ONE page plus one language, so the budget is
// the heaviest page plus the heaviest language, not the sum of all.
const weigh = (file) => {
  const bytes = fs.readFileSync(path.join(dist, file));
  return { raw: bytes.length, gzip: gzipSync(bytes, { level: 9 }).length };
};
const sum = (files, key) => files.reduce((total, file) => total + file[key], 0);
const max = (files, key) => files.reduce((most, file) => Math.max(most, file[key]), 0);
const pages = appPages(dist).map(({ scripts }) => {
  const files = scripts.map(weigh);
  return { raw: sum(files, 'raw'), gzip: sum(files, 'gzip') };
});
const languages = fs.readdirSync(jsDir).filter((file) => /^[a-z]{2}-[0-9a-f]+\.js$/.test(file)).map((file) => weigh(path.join('_expo/static/js/web', file)));
if (pages.length === 0 || languages.length === 0) {
  console.error('assert-bundle-size: found no app pages or no language files — the export changed shape, fix this check');
  process.exit(1);
}
const raw = max(pages, 'raw') + max(languages, 'raw');
const gzip = max(pages, 'gzip') + max(languages, 'gzip');

const mb = (n) => `${(n / 1_000_000).toFixed(2)} MB`;
const over = [];
if (raw > BUDGET.rawBytes) over.push(`raw ${mb(raw)} > ${mb(BUDGET.rawBytes)}`);
if (gzip > BUDGET.gzipBytes) over.push(`gzip ${mb(gzip)} > ${mb(BUDGET.gzipBytes)}`);
if (over.length > 0) {
  console.error(`assert-bundle-size: the web JavaScript a visitor loads is over budget (${over.join(', ')}). Find what grew, or raise BUDGET with the reason (CLAUDE.md §29).`);
  process.exit(1);
}
console.log(`assert-bundle-size: ${mb(raw)} raw, ${mb(gzip)} gzip — within budget`);
