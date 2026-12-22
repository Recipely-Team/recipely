/**
 * The web's icon fonts hold every glyph the app draws.
 *
 * recipely.net preloaded the full Ionicons and MaterialCommunityIcons files on
 * every first visit — 0.75 MB gzip beside 1.1 MB of JavaScript, for ~400 glyphs
 * in use — and the page waited on them. The web now registers subsets
 * (`use-icon-fonts.ts`). A glyph name used in `src/` but missing from the subset
 * would draw a blank icon on the web only, so this fails first and names it.
 * Fix: `node scripts/subset-icon-fonts.mjs` (needs `pip install fonttools brotli`).
 */
const fs = require('node:fs');
const path = require('node:path');
const { FAMILIES, GLYPHMAPS, SUBSET_DIR, usedGlyphs } = require('../icon-glyph-usage.cjs');

const MAX_SUBSET_BYTES = 80_000;

describe('the web icon font subsets', () => {
  const used = usedGlyphs();
  const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

  it.each(FAMILIES.map((family) => [family.key, family]))('%s holds every glyph name the source uses', (key, family) => {
    const subset = read(path.join(SUBSET_DIR, family.subsetGlyphMap));
    const missing = used[key].filter((name) => !(name in subset));
    expect({ key, missing }).toEqual({ key, missing: [] });
  });

  it.each(FAMILIES.map((family) => [family.key, family]))('%s keeps the code points of the full font', (key, family) => {
    const full = read(path.join(GLYPHMAPS, family.glyphMap));
    const moved = Object.entries(read(path.join(SUBSET_DIR, family.subsetGlyphMap))).filter(([name, point]) => full[name] !== point);
    expect({ key, moved }).toEqual({ key, moved: [] });
  });

  it('ships small files, not the full fonts', () => {
    for (const family of FAMILIES) {
      expect(fs.statSync(path.join(SUBSET_DIR, family.subset)).size).toBeLessThan(MAX_SUBSET_BYTES);
    }
  });
});
