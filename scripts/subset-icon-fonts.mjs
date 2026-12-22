/**
 * Cuts the web's icon fonts down to the glyphs the app draws.
 *
 * @remarks
 * - **When.** Run it after adding an icon name the subset lacks —
 *   `scripts/__tests__/icon-font-subset.test.js` fails and names it.
 * - **Needs fontTools** (`pip install fonttools brotli`); only this script does,
 *   the build and CI read the committed `.woff2` files and glyph maps.
 * - Writes `assets/fonts/icons/*-subset.woff2` and each one's `*-glyphmap.json`
 *   (name → code point), which `metro.config.js` gives the web in place of the
 *   full map. Native builds keep the full fonts and maps.
 *
 * Usage: node scripts/subset-icon-fonts.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import usage from './icon-glyph-usage.cjs';

const { FAMILIES, ROOT, SUBSET_DIR, subsetGlyphMap, usedGlyphs } = usage;

const used = usedGlyphs();
fs.mkdirSync(SUBSET_DIR, { recursive: true });
for (const family of FAMILIES) {
  const names = used[family.key] ?? [];
  const glyphMap = subsetGlyphMap(family, names);
  const unicodes = Object.values(glyphMap).map((point) => `U+${point.toString(16).toUpperCase()}`).join(',');
  const output = path.join(SUBSET_DIR, family.subset);
  execFileSync('pyftsubset', [
    path.join(ROOT, family.font),
    `--unicodes=${unicodes}`,
    '--flavor=woff2',
    '--layout-features=',
    '--no-hinting',
    '--desubroutinize',
    `--output-file=${output}`,
  ]);
  fs.writeFileSync(path.join(SUBSET_DIR, family.subsetGlyphMap), `${JSON.stringify(glyphMap, null, 2)}\n`);
  console.log(`subset-icon-fonts: ${family.key} — ${String(names.length)} glyphs, ${String(fs.statSync(output).size)} bytes`);
}
