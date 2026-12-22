/**
 * Cuts the web's icon fonts down to the glyphs the app draws.
 *
 * @remarks
 * - **When.** Run it after adding an icon name the subset lacks —
 *   `scripts/__tests__/icon-font-subset.test.js` fails and names it.
 * - **Needs fontTools** (`pip install fonttools brotli`); only this script does,
 *   the build and CI read the committed `.woff2` files and manifest.
 * - Writes `assets/fonts/icons/*-subset.woff2` and `subset-manifest.json`
 *   (the glyph names in each file). Native builds keep the full fonts.
 *
 * Usage: node scripts/subset-icon-fonts.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import usage from './icon-glyph-usage.cjs';

const { FAMILIES, MANIFEST, ROOT, SUBSET_DIR, codePoints, usedGlyphs } = usage;

const used = usedGlyphs();
fs.mkdirSync(SUBSET_DIR, { recursive: true });
for (const family of FAMILIES) {
  const names = used[family.key] ?? [];
  const unicodes = codePoints(family, names).map((point) => `U+${point.toString(16).toUpperCase()}`).join(',');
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
  console.log(`subset-icon-fonts: ${family.key} — ${String(names.length)} glyphs, ${String(fs.statSync(output).size)} bytes`);
}
fs.writeFileSync(MANIFEST, `${JSON.stringify(used, null, 2)}\n`);
