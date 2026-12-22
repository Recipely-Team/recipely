/**
 * Which icon-font glyphs the app can draw, read from the source.
 *
 * @remarks
 * - **Why.** The web loads the icon fonts on every first visit. The full
 *   Ionicons and MaterialCommunityIcons files are 1.6 MB (0.75 MB gzip) for the
 *   ~400 glyphs we use, and they were preloaded beside the app's JavaScript.
 *   The web ships subsets instead (`assets/fonts/icons/`), cut by
 *   `scripts/subset-icon-fonts.mjs` from the names this module finds.
 * - **Over-includes on purpose.** Every quoted string under `src/` that is a
 *   glyph name counts, wherever it stands; a name nothing draws only costs a
 *   few bytes, a missing one draws a blank icon.
 * - **Derived names.** The tab bar draws `x` for a tab declared `x-outline`
 *   (`tab-icon.tsx`), so each used `-outline` name brings its filled twin.
 * - **The glyph maps are cut too.** `@expo/vector-icons` bundles each family's
 *   full name → code point map (180 KB for MaterialCommunityIcons alone);
 *   `metro.config.js` hands the web the subset's map instead.
 * - Shared by the generator and `scripts/__tests__/icon-font-subset.test.js`,
 *   which fails when the source uses a glyph the committed subset lacks.
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const GLYPHMAPS = path.join(ROOT, 'node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps');
const SUBSET_DIR = path.join(ROOT, 'assets/fonts/icons');
const OUTLINE = '-outline';

/** Each family the web subsets: its glyph map, the full font and the subset file. */
const FAMILIES = [
  {
    key: 'ionicons',
    glyphMap: 'Ionicons.json',
    font: 'node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Ionicons.ttf',
    subset: 'ionicons-subset.woff2',
    subsetGlyphMap: 'ionicons-glyphmap.json',
  },
  {
    key: 'material-community',
    glyphMap: 'MaterialCommunityIcons.json',
    font: 'node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/MaterialCommunityIcons.ttf',
    subset: 'material-community-subset.woff2',
    subsetGlyphMap: 'material-community-glyphmap.json',
  },
];

const QUOTED = /'([a-z0-9-]+)'|"([a-z0-9-]+)"|`([a-z0-9-]+)`/g;

/** Every `.ts` / `.tsx` file under `src/`, tests and fixtures left out. */
const sourceFiles = (dir = SRC) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name.startsWith('__') ? [] : sourceFiles(full);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [full] : [];
  });

/** Every quoted kebab-case string in the source. */
const quotedStrings = () => {
  const found = new Set();
  for (const file of sourceFiles()) {
    for (const match of fs.readFileSync(file, 'utf8').matchAll(QUOTED)) found.add(match[1] ?? match[2] ?? match[3]);
  }
  return found;
};

/** `{ [familyKey]: sorted glyph names the source can draw }`. */
const usedGlyphs = () => {
  const strings = quotedStrings();
  return Object.fromEntries(
    FAMILIES.map((family) => {
      const map = JSON.parse(fs.readFileSync(path.join(GLYPHMAPS, family.glyphMap), 'utf8'));
      const names = new Set();
      for (const name of strings) {
        if (!(name in map)) continue;
        names.add(name);
        const filled = name.endsWith(OUTLINE) ? name.slice(0, -OUTLINE.length) : null;
        if (filled !== null && filled in map) names.add(filled);
      }
      return [family.key, [...names].sort()];
    })
  );
};

/** The family's full glyph map cut to `names`: `{ name: code point }`. */
const subsetGlyphMap = (family, names) => {
  const map = JSON.parse(fs.readFileSync(path.join(GLYPHMAPS, family.glyphMap), 'utf8'));
  return Object.fromEntries(names.map((name) => [name, map[name]]));
};

module.exports = { FAMILIES, GLYPHMAPS, ROOT, SUBSET_DIR, subsetGlyphMap, usedGlyphs };
