#!/usr/bin/env node
/**
 * Structural gate for the Recipely codebase. Enforces:
 *   A. One declaration per file (docs/architecture.md §1) and one hook per file (§8).
 *   B. Layer dependency direction (DDD layered architecture):
 *      core → nothing, domain → core, application → domain/core,
 *      presentation → application/domain/core. Infrastructure is reachable only
 *      from the composition root, `infrastructure/constants/*`, or via DI.
 *   C. Alias-only imports (`@layer/...`); `./` allowed only in barrel index.ts.
 *   D. No loose files at the base/widgets root (category folders only).
 *   E. app/ co-location convention (page code in body/items/sheets/hooks/model/).
 *   F. Smart-UI size guard (CLAUDE.md §18): no non-test .tsx, and no presentation hook, over 300 lines; a routed
 *      app/.../index.tsx over 200.
 *   G. Entity naming (CLAUDE.md §21): *Entity classes in *-entity.ts files.
 *   H. Responsive sizing (CLAUDE.md §6b): no absolute lineHeight, no bare
 *      <TextInput multiline> outside the AutoGrowTextInput pair.
 *   I. Folder file counts (CLAUDE.md §14c): warn past 10, block past 15.
 *   J. docs/PROJECT-MAP.md freshness (CLAUDE.md §15b).
 *   K. No unguarded console.* in shipped code (CLAUDE.md §22).
 *   L. No hand-rolled bottom sheets (CLAUDE.md §23) — sheets go through the
 *      shared BottomSheet, which presents as a dialog on the web shell.
 *   Q. The custom route context must admit every root `+file` expo-router reads
 *      from it (`+native-intent` carries `redirectSystemPath`).
 *   R. Every FlatList / SectionList passes `removeClippedSubviews={false}` — the
 *      prop re-parents views behind Fabric's back and crashes the app, and
 *      FlatList turns it ON by default on Android (CLAUDE.md §6c).
 *   S. The store hub draws no status bar — a drawn one got 1.0.43 rejected under
 *      App Store guideline 2.3.10 (fastlane/store-hub/README.md).
 *   U. Every assistant action offered to the model has a handler registered by
 *      some screen — a word nothing answers advertises a capability the
 *      assistant does not have (CLAUDE.md §5).
 *   V. Every action in CONFIRMED_ACTIONS raises a confirmation rather than
 *      acting — a declared safety list nothing reads is worse than none.
 *   W. No callback takes an OPTIONAL first parameter — an event prop would pass
 *      the gesture event into it and no type would object (CLAUDE.md §24).
 *   AA. Every routed screen has an analytics screen name — an unmapped route
 *      falls back to the platform's own name, which is one `MainActivity` for
 *      the whole app (CLAUDE.md §25).
 *   AH. No accessibilityLabel spelled as a string literal — a screen reader
 *      speaks it in English on every locale (CLAUDE.md §11).
 *   AI. No vocabulary value mapped to an English word in presentation — a
 *      `[Difficulty.Medium]: 'Medium'` map shows "Medium" on every locale
 *      (CLAUDE.md §11).
 *   AJ. No accessibility prop directly on a react-native-svg `<Svg>` — on the
 *      web it forwards them to the DOM `<svg>`, which React rejects as unknown
 *      attributes (CLAUDE.md §24).
 *   AL. Every routed page is declared on the stack that owns it, header hidden.
 *   AN. Every Firebase hosting target sends the web security headers on every path but /__/
 *      (nosniff, frame denial, referrer / permissions policy, COOP, HSTS).
 *   AM. Inline comments are one line (CLAUDE.md §3): no two consecutive indented
 *      `//` lines (eslint directives excepted) — a rationale belongs in the head doc block.
 *   AK. One page shape (CLAUDE.md §23d): no exported interface/type whose body
 *      has `total` and `pageSize`/`hasMore`, besides `Page<T>` / `PageDto<T>`.
 *   AO. Application imports no infrastructure module, not even from its di/
 *      wiring; storage keys sit behind `PreferenceStoreInterface` slots — build
 *      values such as `IS_DEV_BUILD` reach it through DI (CLAUDE.md §17).
 *   AP. No annotation applied twice to one Kotlin declaration under modules/ —
 *      kotlinc rejects it, and no JS gate compiles native code (CLAUDE.md §24).
 *   AQ. An ErrorState built from a Failure passes `severity=` — the default is
 *      the red danger surface (CLAUDE.md §24).
 *   AR. An assistant handler's `title` is a name, never a literal sentence — the
 *      transcript chip shows it, so English prose reached every locale (§11, §24).
 *   AS. No bare `router.back()` under app/ — a cold-started page has no back, so
 *      it dead-ends on iOS/web and quits on Android; use `useGoBackOrHome`
 *      (CLAUDE.md §24).
 *   AT. Release builds load HTTPS only: app.json never loosens App Transport
 *      Security nor sets usesCleartextTraffic (CLAUDE.md §24).
 *   AU. No Intl API Hermes lacks (PluralRules, RelativeTimeFormat, ListFormat,
 *      Segmenter, DisplayNames, Locale, DurationFormat) outside tests (§24).
 *   AV. (moved) A bare separator or character literal is refused by ESLint's
 *      `shared-kernel/use-kernel-chars`, which every app on the kernel shares.
 *   AW. No `useStore(authStore, (s) => s.state)` in presentation — select what is used
 *      (useSignedInUserId / useIsSignedIn / useSignedInUser, or s.state.status).
 *   AX. Every state a store can be in is a named type in a `states/` folder;
 *      no anonymous `| { status: typeof StoreStatus.X; … }` union members.
 *   AY. Every FlatList / SectionList sets windowSize, initialNumToRender and
 *      maxToRenderPerBatch (CLAUDE.md §6c, §29).
 *   AZ. A `useStore` selector returns a stored value; it never builds an
 *      array, object, Set or Map (CLAUDE.md §29).
 *   BA. `useNativeDriver: false` carries a `// JS driver: <why>` line (§29).
 *   BB. Every FlashList passes `keyExtractor` and none of the FlatList window
 *      props it ignores (CLAUDE.md §6c, §9).
 *   BD. Only `notification-service.ts` asks for notification permission — never
 *      code that runs on its own at launch (docs/regressions.md).
 *   BC. Only `HeroCardShell` reads `useTwoPaneSplit`: a screen that returns one
 *      tree stacked and another split remounts its form when the width changes.
 *   BE. A file that gives a react-native-svg element Reanimated animated props
 *      has a `.web.tsx` sibling: on the web those props land in the DOM style
 *      and throw, which took the whole web app down (docs/regressions.md).
 *   BF. Text and fields reach the screen only through `ReadableText` /
 *      `ReadableTextInput` (or `ThemedText` / `AutoGrowTextInput` built on them):
 *      no value import of react-native's `Text` / `TextInput` elsewhere, and an
 *      `Animated.Text` only when hidden from accessibility. Anything else is text
 *      the voice assistant cannot read (CLAUDE.md §30).
 *   BG. A presentation file that builds a recipe link (`recipeWebUrl`) also
 *      reads `canShare` / `isShareable`: a private or in-review recipe's link
 *      opens for nobody else, so it is never handed out.
 *   BH. No text below 12: `fontSizes.micro` (11) only in the badge discs and chart
 *      axes design-spec.md names, and no literal `fontSize` under 12 (CLAUDE.md §6b).
 *   BI. No `toLocaleLowerCase()` / `toLocaleUpperCase()` without a locale: the
 *      device default turns Turkish `İ` into `i` + a combining dot and `i` into
 *      `İ`, so the same word reads differently per phone (docs/regressions.md).
 *   BJ. No `marginLeft` / `paddingRight` / `left:` / `textAlign: 'left'`, no horizontal
 *      `FlatList` (use `HorizontalList`) and no raw back, forward or send arrow under `presentation/`: Arabic reads from the right,
 *      and those stay put while the rest of the screen mirrors. `start` / `end`
 *      and `DirectionalIcon` follow the language; `// physical: <why>` opts out.
 *   BK. Every `accessibilityRole` is one Android knows: an unknown one throws while
 *      the view is drawn and blanks the whole app, and TypeScript accepts any string.
 *   BL. Repositories are registered through `registerRepository`, which turns a mapper's
 *      exception into a `Failure`: thrown, it leaves the screen loading for good.
 *   BM. The camera and the gallery are opened through `launchPhotoPicker` only: Android can
 *      close the app behind them, and a direct call loses the photo without a word.
 *   T. Ads only on screens carrying publisher content, and the ad loader only
 *      in the widget that mounts a unit — never in a page and never in the web
 *      shell, which wraps every route. AdSense flagged both (CLAUDE.md §23e).
 *
 * KNOWN_DEBT entries are pre-existing violations tolerated until burned down.
 * Adding a NEW entry to KNOWN_DEBT requires explicit user approval in review.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
// Layer folders live under src/; all paths below (files, KNOWN_DEBT keys,
// reported violations) are relative to SRC so the layer logic stays src-free.
const SRC = path.join(ROOT, 'src');
const LAYERS = ['core', 'domain', 'application', 'infrastructure', 'presentation'];
/**
 * The folders a routed page may co-locate its parts in (CLAUDE.md §14). Named
 * once because two rules ask about it — E, which places files, and AA, which
 * walks the route tree and must not mistake a part for a page.
 */
const CO_LOCATION_FOLDERS = ['body', 'items', 'sheets', 'hooks', 'model', 'shared', '__tests__'];
const errors = [];

/** Pre-existing layer-rule violations. Burn down; never grow. */
const KNOWN_DEBT = new Set([]);

const ALLOWED_IMPORTS = {
  core: ['@core'],
  domain: ['@core', '@domain'],
  application: ['@core', '@domain', '@application'],
  infrastructure: ['@core', '@domain', '@infrastructure'],
  presentation: ['@core', '@domain', '@application', '@presentation'],
};

const files = [];
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(e.name) && !e.name.endsWith('.d.ts')) files.push(path.relative(SRC, p));
  }
};
for (const l of LAYERS) if (fs.existsSync(path.join(SRC, l))) walk(path.join(SRC, l));

const isTest = (f) => /__tests__|\.test\.tsx?$/.test(f);
const isBarrel = (f) => path.basename(f) === 'index.ts';

/** A .tsx past this many lines is printed as a warning; 300 blocks (rule F). */
const TSX_SOFT_LINE_LIMIT = 250;
const nearSizeLimit = [];
for (const file of files) {
  const src = fs.readFileSync(path.join(SRC, file), 'utf8');
  const layer = file.split(path.sep)[0];

  // --- B + C: import rules -------------------------------------------------
  const importRe = /from\s+['"]([^'"]+)['"]/g;
  for (const m of src.matchAll(importRe)) {
    const spec = m[1];
    if (spec.startsWith('../')) {
      errors.push(`${file}: relative parent import '${spec}' — use the @layer alias`);
    } else if (spec.startsWith('./') && !isBarrel(file)) {
      errors.push(`${file}: relative import '${spec}' — use the @layer alias`);
    }
    const target = LAYERS.map((l) => `@${l}`).find((a) => spec === a || spec.startsWith(a + '/'));
    if (!target) continue;
    if (layer === 'application' && target === '@infrastructure') {
      errors.push(`${file}: rule AO — application may not import '${spec}'; receive it through DI (CLAUDE.md §17)`);
      continue;
    }
    const allowed = ALLOWED_IMPORTS[layer] ?? [];
    if (allowed.includes(target)) continue;
    // Composition-root exception: DI wiring modules assemble across layers.
    if (/^(application|infrastructure)\/di\//.test(file)) continue;
    // Sanctioned exceptions to the layer line:
    if (target === '@infrastructure') {
      if (spec.startsWith('@infrastructure/constants/')) continue; // CLAUDE.md rule 5
      if (file.startsWith('presentation/bootstrap/')) continue; // composition root
      if (isTest(file)) continue; // tests may mock infrastructure modules
      if (KNOWN_DEBT.has(`${file} -> ${spec}`)) continue;
    }
    errors.push(`${file}: layer violation — ${layer} may not import '${spec}'`);
  }

  // --- A: one declaration per file ------------------------------------------
  if (isTest(file) || isBarrel(file)) continue;
  const declRe = /^export\s+(?:default\s+)?(interface|type|class|enum|abstract class|const|function)\s+([A-Za-z0-9_]+)/gm;
  const decls = [...src.matchAll(declRe)].map((m) => ({ kind: m[1].replace('abstract ', ''), name: m[2] }));
  const names = new Set(decls.map((d) => d.name));
  const classes = decls.filter((d) => d.kind === 'class');
  const comps = file.endsWith('.tsx')
    ? decls.filter(
        (d) =>
          (d.kind === 'const' || d.kind === 'function') &&
          /^[A-Z]/.test(d.name) &&
          !/^[A-Z0-9_]+$/.test(d.name) &&
          // React context objects (`const XContext = createContext(...)`) are not components.
          !new RegExp(`const\\s+${d.name}\\s*(:[^=]+)?=\\s*createContext`).test(src),
      )
    : [];
  const hooks = decls.filter((d) => (d.kind === 'const' || d.kind === 'function') && /^use[A-Z]/.test(d.name));

  let typeLike = decls.filter((d) => d.kind === 'interface' || d.kind === 'type' || d.kind === 'enum');
  // Exception: ComponentNameProps alongside exactly one component.
  if (comps.length === 1) typeLike = typeLike.filter((d) => d.name !== `${comps[0].name}Props`);
  // Exception: helper types alongside a class (docs/architecture.md §1, exception 3).
  if (classes.length >= 1) typeLike = [];
  // Exception: same-name const+type merge, and unions derived via `typeof <local const>`.
  typeLike = typeLike.filter((d) => {
    if (d.kind !== 'type') return true;
    // No `m` flag, and the start anchored with `\n` instead: with multiline on,
    // `$` matches the end of a LINE, so a lazy body match stopped at the first
    // newline and a two-line alias — `export type X =` then the union on the
    // next line — was read as having an empty body. It then failed the `typeof`
    // test it plainly passes and was reported as sharing a file with runtime
    // code. Prettier wraps at 100 characters, so a long derived union is
    // ordinarily two lines: the false positive was the common case, not a rare
    // one.
    const body = new RegExp(`(?:^|\\n)export\\s+type\\s+${d.name}\\b[^=]*=([\\s\\S]*?)(?:;|\\n(?=\\S)|$)`).exec(src)?.[1] ?? '';
    const derived = [...body.matchAll(/typeof\s+([A-Za-z0-9_]+)/g)].some((t) => names.has(t[1]));
    const merged = decls.some((o) => o !== d && o.kind === 'const' && o.name === d.name);
    return !derived && !merged;
  });

  const primaryCount = typeLike.length + classes.length + Math.max(comps.length, 0);
  if (primaryCount > 1) {
    errors.push(`${file}: one-declaration-per-file violation — ${[...typeLike, ...classes, ...comps].map((d) => `${d.kind} ${d.name}`).join(', ')}`);
  }
  if (hooks.length > 1) {
    errors.push(`${file}: one-hook-per-file violation — ${hooks.map((h) => h.name).join(', ')}`);
  }
  if (hooks.length >= 1 && comps.length >= 1) {
    errors.push(`${file}: hook and component share a file — extract ${hooks.map((h) => h.name).join(', ')}`);
  }
  if (typeLike.length >= 1 && (hooks.length >= 1 || (classes.length === 0 && decls.some((d) => (d.kind === 'const' || d.kind === 'function') && !typeLike.includes(d) && !comps.includes(d) && !/^[A-Z0-9_]+$/.test(d.name))))) {
    errors.push(`${file}: type/interface shares a file with runtime code — move ${typeLike.map((d) => `${d.kind} ${d.name}`).join(', ')} to its own file`);
  }

  // --- G: entity naming (CLAUDE.md §21) -------------------------------------
  // A class extending Entity must be named `*Entity` and live in a
  // `*-entity.ts` file, so entities are recognizable by name and file alike.
  const entityRe = /export\s+(?:default\s+)?(?:abstract\s+)?class\s+([A-Za-z0-9_]+)\s+extends\s+Entity\b/g;
  for (const m of src.matchAll(entityRe)) {
    const name = m[1];
    const base = path.basename(file).replace(/\.tsx?$/, '');
    if (!name.endsWith('Entity')) {
      errors.push(`${file}: '${name}' extends Entity but is not named '*Entity' (CLAUDE.md §21)`);
    }
    if (!base.endsWith('-entity')) {
      errors.push(`${file}: entity '${name}' must live in a '*-entity.ts' file (CLAUDE.md §21)`);
    }
  }

  // --- H: responsive sizing guard (CLAUDE.md §6b) ---------------------------
  // The two sizing mistakes that silently break at a large OS font scale or on
  // the web build, both invisible in a normal simulator run.
  if (file.startsWith('presentation' + path.sep) && !isTest(file)) {
    // React Native scales `fontSize` by the system font setting but never
    // `lineHeight`, so an absolute line box clips its own glyphs at large
    // accessibility sizes. Derive it instead.
    for (const m of src.matchAll(/^\s*lineHeight: (-?\d+(?:\.\d+)?)\b/gm)) {
      errors.push(
        `${file}: absolute lineHeight ${m[1]} — derive it with lineHeightFor() / useTextLineHeight() (CLAUDE.md §6b)`,
      );
    }
    // react-native-web renders `multiline` as a real <textarea>, which does not
    // grow with its content — it keeps its box and shows a scrollbar.
    const isAutoGrowWidget = path.basename(file).startsWith('auto-grow-text-input');
    if (!isAutoGrowWidget && /^\s*multiline\b/m.test(src)) {
      errors.push(
        `${file}: bare <TextInput multiline> — use AutoGrowTextInput from base/widgets/inputs (CLAUDE.md §6b)`,
      );
    }
  }

  // --- F: Smart-UI size guard (CLAUDE.md §18) --------------------------------
  // A .tsx over 300 lines is a blocking violation: split it into body/items/
  // sheets/hooks/model parts (or a hook) instead of growing the component.
  // Past 250 it is a warning: files were landing at 295-299 lines, split only
  // when the gate forced it, so the warning asks for the split while it is cheap.
  // Hooks too: a hook is where a screen's logic goes when the screen is split, so a
  // 495-line hook was the same smart UI with the markup removed.
  if (file.startsWith('presentation/') && /\/use-[^/]+\.ts$/.test(file)) {
    const lines = src.split('\n').length;
    if (lines > 300) {
      errors.push(`${file}: ${lines} lines — a hook stays under 300 lines too (CLAUDE.md §18); split it into the hooks it is made of`);
    }
  }
  if (file.endsWith('.tsx')) {
    const lines = src.split('\n').length;
    if (lines > TSX_SOFT_LINE_LIMIT && lines <= 300) nearSizeLimit.push(`${file} (${String(lines)})`);
    if (lines > 300) {
      errors.push(`${file}: ${lines} lines — .tsx files must stay under 300 lines (CLAUDE.md §18); split into parts`);
    } else if (/^presentation\/app\/(.+\/)?index\.tsx$/.test(file) && lines > 200) {
      errors.push(`${file}: ${lines} lines — a routed index.tsx is composition only and stays under 200 lines (CLAUDE.md §18); move logic into hooks/ or body/`);
    }
  }

  // --- D: widgets root must stay categorized --------------------------------
  if (/^presentation\/base\/widgets\/[^/]+\.(ts|tsx)$/.test(file)) {
    errors.push(`${file}: loose file at base/widgets root — place it in a category folder`);
  }

  // --- E: app/ co-location convention ----------------------------------------
  // The custom route context (presentation/navigation/route-context.js) only
  // registers index/_layout/+special/[param] files, so a flat app/<page>.tsx
  // would silently NOT become a route. Co-located page code must live in the
  // convention subfolders so tooling (web-export prune) can recognize it.
  if (file.startsWith('presentation/app/')) {
    const rel = file.slice('presentation/app/'.length);
    const base = path.basename(rel).replace(/\.(ts|tsx)$/, '');
    const isRouteFile = /^(index|_layout|_sitemap|\+[\w-]+|\[[^/\]]+\])(\.(android|ios|native|web))?$/.test(base) && rel.endsWith('.tsx');
    const inConventionFolder = new RegExp(`(^|/)(${CO_LOCATION_FOLDERS.join('|')})/`).test(rel);
    // An index/_layout file INSIDE a convention folder would still match the
    // route-context regex and silently register as a route — never allow it.
    if (inConventionFolder && /^(index|_layout|\+|\[)/.test(base)) {
      errors.push(`${file}: route-shaped filename inside a co-location folder would register as a route — rename it`);
    }
    if (!isRouteFile && !inConventionFolder) {
      errors.push(
        rel.includes('/')
          ? `${file}: co-located page code must live in body/, items/, sheets/, hooks/, model/, shared/, or __tests__/`
          : `${file}: flat file at the app root will not register as a route — use app/<segment>/index.tsx`,
      );
    }
  }
}

// --- I: folder file-count guard (CLAUDE.md §14c) ----------------------------
// A folder is a unit of meaning, not a bucket. Past ~10 sibling files nobody
// reads the folder any more, they grep it — and that is exactly how the old
// 46-file `base/theme/` and the 90-key `sizes` object happened.
//
// Two tiers on purpose. The soft limit is guidance for review, because some
// flat lists are FORCED by another rule (rule 1 puts one Failure subclass per
// file) and whether a split helps is a judgement about meaning, not something a
// file count can make. The hard limit is where a folder has stopped being
// scannable no matter what is in it.
const SOFT_FILE_LIMIT = 10;
const HARD_FILE_LIMIT = 15;
// Test and fixture folders mirror the shape of the code they cover; splitting
// them independently would only decouple them from that shape.
const COUNT_EXEMPT = /(^|\/)(__tests__|__fixtures__|__mocks__)(\/|$)/;

const folderCounts = new Map();
for (const file of files) {
  const dir = path.dirname(file);
  if (COUNT_EXEMPT.test(dir)) continue;
  folderCounts.set(dir, (folderCounts.get(dir) ?? 0) + 1);
}
const crowded = [];
for (const [dir, count] of folderCounts) {
  if (count > HARD_FILE_LIMIT) {
    errors.push(
      `${dir}/: ${String(count)} files — over the ${String(HARD_FILE_LIMIT)}-file hard limit (CLAUDE.md §14c); group the related ones into subfolders`,
    );
  } else if (count > SOFT_FILE_LIMIT) {
    crowded.push(`${dir}/ (${String(count)})`);
  }
}
if (crowded.length > 0 && process.env.CI !== 'true') {
  console.warn(
    `check:structure — ${String(crowded.length)} folder(s) past the ${String(SOFT_FILE_LIMIT)}-file soft limit; look for a grouping before adding another:\n` +
      crowded.sort().map((c) => '  · ' + c).join('\n'),
  );
}
if (nearSizeLimit.length > 0 && process.env.CI !== 'true') {
  console.warn(
    `check:structure — ${String(nearSizeLimit.length)} .tsx file(s) past ${String(TSX_SOFT_LINE_LIMIT)} lines; split before 300 blocks:\n` +
      nearSizeLimit.sort().map((c) => '  · ' + c).join('\n'),
  );
}

// --- K: no unguarded console.* in shipped code (CLAUDE.md §22) --------------
// Two problems with an unguarded call. In a dev build `console.error` /
// `console.warn` raise a LogBox panel over the running app, which is how a
// batch of leftover favorites tracing ended up looking like a production
// crash to the user. In a RELEASE build the call still executes — it just
// writes to logcat / Console.app instead — so anything passed to it leaks,
// and those calls were logging user ids and saved-recipe ids.
//
// The guard must be lexically visible: `__DEV__` on the same line, or an
// enclosing `if (__DEV__)` / `if (enableLogging)` opened within the previous
// two non-comment lines. That is a heuristic, not a parser — deliberately, so
// the rule stays readable. Nest deeper than that and you must repeat the
// guard on the call's own line.
{
  const GUARD = /__DEV__|enableLogging|isLoggingEnabled/;
  const isComment = (line) => /^\s*(\/\/|\/\*|\*)/.test(line);

  for (const file of files) {
    if (isTest(file)) continue;
    const lines = fs.readFileSync(path.join(SRC, file), 'utf8').split('\n');

    lines.forEach((line, i) => {
      if (isComment(line) || !/\bconsole\.(log|warn|error|info|debug)\s*\(/.test(line)) return;
      if (GUARD.test(line)) return;
      // Nearest two preceding lines that are not comments/blank.
      const preceding = [];
      for (let j = i - 1; j >= 0 && preceding.length < 2; j--) {
        if (lines[j].trim() === '' || isComment(lines[j])) continue;
        preceding.push(lines[j]);
      }
      if (preceding.some((p) => GUARD.test(p))) return;
      errors.push(
        `${file}:${String(i + 1)}: unguarded console.* — wrap it in \`if (__DEV__)\` or delete it (CLAUDE.md §22)`,
      );
    });
  }
}

// --- L: sheets come from the shared widget (CLAUDE.md §23) -----------------
// A bottom sheet is a touch idiom: on a desktop browser a panel glued to the
// bottom edge has nothing to reach for it, and its grabber promises a drag a
// mouse never performs. `base/widgets/sheets/bottom-sheet.tsx` is the one
// place that knows to present as a centred dialog on the web shell, so a
// hand-rolled `Modal` that slides up from the bottom bypasses the rule for
// every screen that copies it. Detected by the two things such a modal always
// carries: a slide animation, or a top-only corner radius on its panel.
{
  const SHEET_WIDGET = 'presentation/base/widgets/sheets/';

  for (const file of files) {
    if (isTest(file) || file.includes(SHEET_WIDGET)) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    if (!/<Modal[\s>]/.test(src)) continue;
    const slides = /animationType=["']slide["']/.test(src);
    const topOnlyRadius = /borderTopLeftRadius:/.test(src);
    if (!slides && !topOnlyRadius) continue;
    errors.push(
      `${file}: hand-rolled bottom sheet — render it through @presentation/base/widgets/sheets/bottom-sheet (CLAUDE.md §23)`,
    );
  }
}

// --- M: every Modal is status-bar translucent (CLAUDE.md §23b) --------------
// `edgeToEdgeEnabled` is on, and without this prop Android re-lays-out the
// window around the status bar as a modal opens — the screen underneath jumps
// by the inset height and back. It cost a "the layout shifts when I leave a
// draft" report: the exit dialog was a hand-rolled `Modal` that faded rather
// than slid, so rule L above never looked at it. Rule L asks whether a modal
// is a sheet in disguise; this one asks the question that applies to all of
// them, so nothing gets through by not looking like a sheet.
{
  for (const file of files) {
    if (isTest(file)) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    if (!/<Modal[\s>]/.test(src)) continue;
    if (/statusBarTranslucent/.test(src)) continue;
    errors.push(
      `${file}: <Modal> without statusBarTranslucent — the screen under it jumps on Android edge-to-edge (CLAUDE.md §23b)`,
    );
  }
}

// --- N: no background-audio capability in the Expo config (CLAUDE.md §23c) ---
// App Review rejected two builds under guideline 2.5.4 for declaring background
// audio with no feature behind it. The first fix deleted the key from
// `ios.infoPlist` and did nothing: expo-audio's config plugin defaults
// `enableBackgroundPlayback` to TRUE and re-adds it on every prebuild, so the
// app.json diff read correctly while the shipped Info.plist was unchanged.
//
// CI asserts on the generated Info.plist, which is the complete check — but the
// iOS jobs are opt-in on `dev`, so without this the regression would surface
// only at release. This one is cheap and immediate: the plugins that can add
// the capability must say, in app.json, that they are not adding it.
{
  const appJsonPath = path.join(ROOT, 'app.json');
  if (fs.existsSync(appJsonPath)) {
    const expoConfig = JSON.parse(fs.readFileSync(appJsonPath, 'utf8')).expo ?? {};
    const plugins = expoConfig.plugins ?? [];
    const optionsFor = (name) => {
      const entry = plugins.find((p) => (Array.isArray(p) ? p[0] : p) === name);
      if (entry === undefined) return null;
      return Array.isArray(entry) ? (entry[1] ?? {}) : {};
    };

    // Rule AH — `withIosSceneDelegate` must be the FIRST plugin, because expo
    // runs the LAST one first and this one has to run LAST.
    //
    // It removes the `factory.startReactNative(` call from AppDelegate.swift,
    // and that call is the anchor `@react-native-firebase/app` inserts
    // `FirebaseApp.configure()` above. Run it any earlier and Firebase finds no
    // anchor, calls `WarningAggregator.addWarningIOS(... 'Skipping Firebase
    // addition.')`, and returns the file unchanged — so the app ships with
    // Auth, Analytics and Crashlytics silently dead, through a green lint,
    // tsc, jest and check:structure and a build that succeeds.
    //
    // The plugin throws when the template stops matching it, but it cannot see
    // THIS failure: from where it stands the AppDelegate looks exactly right.
    // Ordering is decided in app.json, so app.json is where it is checked.
    const SCENE_DELEGATE_PLUGIN = './plugins/withIosSceneDelegate';
    const pluginNames = plugins.map((p) => (Array.isArray(p) ? p[0] : p));
    if (pluginNames.includes(SCENE_DELEGATE_PLUGIN) && pluginNames[0] !== SCENE_DELEGATE_PLUGIN) {
      errors.push(
        `app.json: "${SCENE_DELEGATE_PLUGIN}" must be the FIRST plugin so it runs LAST — it removes the factory.startReactNative( call that @react-native-firebase/app anchors FirebaseApp.configure() on, and Firebase skips silently when the anchor is gone (CLAUDE.md rule 24)`,
      );
    }

    const audio = optionsFor('expo-audio');
    if (audio !== null && audio.enableBackgroundPlayback !== false) {
      errors.push(
        'app.json: expo-audio must set "enableBackgroundPlayback": false — it defaults to true and adds UIBackgroundModes:audio, which App Review rejects (CLAUDE.md §23c)',
      );
    }

    const video = optionsFor('expo-video');
    if (video !== null && (video.supportsBackgroundPlayback === true || video.supportsPictureInPicture === true)) {
      errors.push(
        'app.json: expo-video background playback / picture-in-picture adds UIBackgroundModes:audio, which App Review rejects without a qualifying feature (CLAUDE.md §23c)',
      );
    }

    // Rule AT — release builds speak HTTPS only. Both switches were set in #3 for
    // a local http backend and shipped in every store build for years after;
    // debug builds keep Metro's cleartext through their own debug manifest and
    // iOS's NSAllowsLocalNetworking, so nothing in development needs them.
    const buildProps = optionsFor('expo-build-properties');
    if (buildProps !== null) {
      if (buildProps.ios?.infoPlist?.NSAppTransportSecurity !== undefined || buildProps.ios?.infoPlist?.NSAllowsArbitraryLoads !== undefined) {
        errors.push('app.json: expo-build-properties must not loosen App Transport Security — release builds load HTTPS only (CLAUDE.md rule 24, check:structure rule AT)');
      }
      if (buildProps.android?.usesCleartextTraffic === true) {
        errors.push('app.json: expo-build-properties must not set "usesCleartextTraffic": true — release builds load HTTPS only (CLAUDE.md rule 24, check:structure rule AT)');
      }
    }
    if (expoConfig.ios?.infoPlist?.NSAppTransportSecurity?.NSAllowsArbitraryLoads === true) {
      errors.push('app.json: ios.infoPlist must not set NSAllowsArbitraryLoads — release builds load HTTPS only (check:structure rule AT)');
    }

    // react-native-audio-api carries the microphone for the voice assistant, and
    // its plugin is the worst offender of the three: BOTH switches default to on.
    // `iosBackgroundMode` adds UIBackgroundModes:audio — the exact key that cost
    // two rejections — and `androidForegroundService` adds a media-playback
    // foreground service plus the two FOREGROUND_SERVICE permissions, which Play
    // makes you justify. The assistant only ever runs on a screen the user is
    // looking at, so both are wrong for this app; a bare "react-native-audio-api"
    // string (no options object) silently means both are on, which is why the
    // entry is required to carry options at all.
    const liveAudio = optionsFor('react-native-audio-api');
    if (liveAudio !== null) {
      if (liveAudio.iosBackgroundMode !== false) {
        errors.push(
          'app.json: react-native-audio-api must set "iosBackgroundMode": false — it defaults to true and adds UIBackgroundModes:audio, which App Review rejects (CLAUDE.md §23c)',
        );
      }
      if (liveAudio.androidForegroundService !== false) {
        errors.push(
          'app.json: react-native-audio-api must set "androidForegroundService": false — it defaults to true and declares a mediaPlayback foreground service the app has no feature for (CLAUDE.md §23c)',
        );
      }
      if (liveAudio.enableFFmpeg === true || 'disableFFmpeg' in liveAudio) {
        errors.push(
          'app.json: react-native-audio-api must leave FFmpeg off (no "enableFFmpeg": true; 1.0 dropped "disableFFmpeg") — the assistant plays raw PCM and never decodes files, and FFmpeg adds ~6 MB of native libraries per ABI',
        );
      }
      const androidPermissions = liveAudio.androidPermissions;
      if (!Array.isArray(androidPermissions)) {
        errors.push(
          'app.json: react-native-audio-api must list "androidPermissions" explicitly — the default adds FOREGROUND_SERVICE and FOREGROUND_SERVICE_MEDIA_PLAYBACK (CLAUDE.md §23c)',
        );
      } else if (androidPermissions.some((permission) => permission.includes('FOREGROUND_SERVICE'))) {
        errors.push(
          'app.json: react-native-audio-api androidPermissions must not request FOREGROUND_SERVICE* — the app plays no audio while backgrounded (CLAUDE.md §23c)',
        );
      }
      if (liveAudio.iosMicrophonePermission !== undefined) {
        errors.push(
          'app.json: react-native-audio-api "iosMicrophonePermission" is inert here — expo-audio owns NSMicrophoneUsageDescription and overwrites it. Put the copy on expo-audio\'s "microphonePermission" instead (CLAUDE.md §23c)',
        );
      }
    }

    // The microphone has exactly ONE owner, and it is expo-audio. Its plugin runs
    // `createPermissionsPlugin`, which DELETES NSMicrophoneUsageDescription when
    // `microphonePermission` is false — beating both a static `ios.infoPlist`
    // entry and react-native-audio-api's own `iosMicrophonePermission`. So the
    // config could name the microphone in two places, read as correct in review,
    // and still prebuild an Info.plist with no usage string at all: iOS then
    // denies the first mic access with nothing to show the user. Same lesson as
    // §23c from the other direction — the config is not the artifact.
    if (audio !== null && audio.recordAudioAndroid !== false) {
      if (typeof audio.microphonePermission !== 'string' || audio.microphonePermission.trim() === '') {
        errors.push(
          'app.json: expo-audio requests RECORD_AUDIO, so its "microphonePermission" must be the iOS usage string — false or missing deletes NSMicrophoneUsageDescription and the mic is denied with no prompt (CLAUDE.md §23c)',
        );
      }
    }
  }
}

// --- U: every assistant action has a handler (CLAUDE.md §5) ----------------
// The action list is offered to the model as the enum of its one tool, and a
// word nothing answers is the worst kind of bug this feature has: the model is
// told it can do a thing, tries, and gets `unavailable_here` — so the assistant
// looks broken for a capability it was advertised. Nothing catches that at
// build time, and on a device it looks like the model misunderstood.
//
// Handlers are registered from screens via `useAssistantAction`, so the check
// is a set comparison between the vocabulary and the registrations.
{
  const vocabularyPath = path.join(SRC, 'domain/assistant/actions/assistant-action-type.ts');
  if (fs.existsSync(vocabularyPath)) {
    const vocabulary = [...fs.readFileSync(vocabularyPath, 'utf8').matchAll(/^ {2}\w+: '(\w+)',/gm)].map(
      (m) => m[1],
    );
    const registered = new Set();
    for (const file of files) {
      const src = fs.readFileSync(path.join(SRC, file), 'utf8');
      // Two shapes of registration: the plain hook, and a conditional
      // `register` for actions that only exist while something is on screen
      // (the confirm/cancel pair a sheet owns).
      const registrations = [
        ...src.matchAll(/useAssistantAction\(\s*AssistantAction\.(\w+)/g),
        ...src.matchAll(/\.register\(\s*AssistantAction\.(\w+)/g),
      ];
      for (const m of registrations) {
        const value = new RegExp(`^ {2}${m[1]}: '(\\w+)',`, 'm').exec(
          fs.readFileSync(vocabularyPath, 'utf8'),
        )?.[1];
        if (value !== undefined) registered.add(value);
      }
    }
    const unhandled = vocabulary.filter((action) => !registered.has(action));
    if (unhandled.length > 0) {
      errors.push(
        `assistant actions with no handler: ${unhandled.join(', ')} — every action offered to the model must be registered by some screen via useAssistantAction, or the assistant is advertised a capability it does not have (CLAUDE.md §5)`,
      );
    }
  }
}

// --- W: the OS-facing catalogue must match the native sources ---------------
// `OS_INTENT_CATALOGUE` claims to be the one list Siri, the Android launcher
// and the app are all built from — but the Swift intents and the Kotlin
// shortcut publisher spell their ids and action words as bare string literals,
// because neither language can import a TypeScript const. Nothing joined the
// two halves, so a renamed action would have kept compiling on both sides and
// simply stopped working out loud.
//
// jest cannot read Swift, so this is the gate's job rather than a test's. Two
// questions, both mechanical: does every literal the native sources put in an
// `id:` or `action:` slot exist in the vocabulary it claims to come from, and
// does every deep link they build name a real action?
{
  const idsPath = path.join(SRC, 'domain/assistant/os/os-intent-id.ts');
  const actionsPath = path.join(SRC, 'domain/assistant/actions/assistant-action-type.ts');
  const nativeRoot = path.join(ROOT, 'modules/recipely-assistant-kit');

  if (fs.existsSync(idsPath) && fs.existsSync(actionsPath) && fs.existsSync(nativeRoot)) {
    const valuesOf = (file) =>
      new Set([...fs.readFileSync(file, 'utf8').matchAll(/^ {2}\w+: '([\w]+)',/gm)].map((m) => m[1]));
    const intentIds = valuesOf(idsPath);
    const actions = valuesOf(actionsPath);

    const nativeFiles = [];
    const walkNative = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        // `build/` is Gradle output, not source.
        if (entry.isDirectory()) {
          if (!['build', '.gradle', '.cxx'].includes(entry.name)) walkNative(full);
        } else if (/\.(swift|kt|xml)$/.test(entry.name)) {
          // `.xml` is here because the GENERATED shortcuts are native sources
          // too, and leaving them out is how a generator that emitted a
          // scheme-less link — every shortcut silently inert — passed all four
          // gates. A rule that reads only hand-written code cannot see a
          // generator's mistakes, and the freshness rules cannot either: they
          // compare the generator's output with itself.
          nativeFiles.push(full);
        }
      }
    };
    walkNative(nativeRoot);

    for (const file of nativeFiles) {
      const src = fs.readFileSync(file, 'utf8');
      const shown = path.relative(ROOT, file);

      // Three shapes, because three call sites spell it three ways:
      // `"id": "x"` in a Swift dictionary, `"id" to "x"` in a Kotlin map, and
      // `id: "x"` as a Swift named argument — which is what the intents use
      // now that they share one enqueue helper.
      for (const m of src.matchAll(/(?:"id"\s*(?::|to)|\bid:)\s*"([\w]+)"/g)) {
        if (!intentIds.has(m[1])) {
          errors.push(
            `${shown}: '${m[1]}' is not an OsIntentId — the native sources and OS_INTENT_CATALOGUE must name the same capabilities (CLAUDE.md §5)`,
          );
        }
      }
      for (const m of src.matchAll(/(?:"action"\s*(?::|to)|\baction:)\s*"([\w]+)"/g)) {
        if (!actions.has(m[1])) {
          errors.push(
            `${shown}: '${m[1]}' is not an AssistantAction — a word the registry cannot answer (CLAUDE.md §5)`,
          );
        }
      }
      // Deep links the native side builds. The id is mandatory and the action
      // is not, which is exactly the shape `parseOsIntentLink` enforces — a
      // link written the other way round parses to nothing and the shortcut
      // opens the app to no effect.
      for (const m of src.matchAll(/(\S*?):\/\/assistant\/run\?([^"'\s]*)|assistant\/run\?([^"'\s]*)/g)) {
        const scheme = m[1];
        const query = (m[2] ?? m[3]).split('&amp;').join('&');
        // A link with no scheme matches NO_MATCH_DATA against every filter on
        // the launcher activity, so the shortcut appears and does nothing.
        if (scheme === undefined) {
          errors.push(
            `${shown}: deep link has no scheme — Android matches NO_MATCH_DATA and the shortcut does nothing (CLAUDE.md §5)`,
          );
        }
        const linkId = /(?:^|&)id=([\w$]+)/.exec(query)?.[1];
        if (linkId === undefined) {
          errors.push(
            `${shown}: deep link has no id= — parseOsIntentLink refuses a link without one (CLAUDE.md §5)`,
          );
        } else if (!linkId.startsWith('$') && !intentIds.has(linkId)) {
          errors.push(
            `${shown}: deep link names id '${linkId}', which is not an OsIntentId (CLAUDE.md §5)`,
          );
        }
        const linkAction = /(?:^|&)action=([\w$]+)/.exec(query)?.[1];
        if (linkAction !== undefined && !linkAction.startsWith('$') && !actions.has(linkAction)) {
          errors.push(
            `${shown}: deep link names '${linkAction}', which is not an AssistantAction (CLAUDE.md §5)`,
          );
        }
      }
    }
  }
}

// --- AD: the Siri phrase catalogue must describe the phrases that exist -------
// `<lang>.lproj/AppShortcuts.strings` is generated from the i18n catalogue and joined to
// the Swift on the ENGLISH phrase text. A stale file is the worst shape this
// can take: it compiles, it ships, and Siri answers in English on every device
// because the key it looks up no longer matches the phrase in the binary.
// Nothing fails and nothing logs.
//
// The generator throws on every disagreement it can see — a phrase with no
// catalogue entry, an entry no phrase uses, a translation that dropped
// `{app}` — so running it IS the check. It only rewrites the file when the
// content differs, and reports whether it had to.
{
  const generator = path.join(ROOT, 'scripts/generate-app-shortcuts.mjs');
  const swift = path.join(
    ROOT,
    'modules/recipely-assistant-kit/ios/AppIntents/Shortcuts/RecipelyShortcuts.swift',
  );
  if (fs.existsSync(generator) && fs.existsSync(swift)) {
    try {
      const { isFresh } = await import('./generate-app-shortcuts.mjs');
      if (!isFresh()) {
        errors.push(
          'AppShortcuts.strings was stale — it has been regenerated, commit it (`npm run shortcuts`)',
        );
      }
    } catch (error) {
      errors.push(`AppShortcuts.strings could not be generated: ${error.message}`);
    }
  }
}

// --- AE: the Android shortcuts must describe the catalogue that exists --------
// `recipely_shortcuts.xml` names an action word and a deep link for each
// launcher entry. A stale one is not a crash: the shortcut opens the app, the
// link carries a word the registry no longer answers, and the app looks to the
// user like it ignored them. The generator refuses every disagreement it can
// see — an entry with no label, a label no entry uses, a missing translation —
// so running it IS the check.
{
  const generator = path.join(ROOT, 'scripts/generate-android-shortcuts.mjs');
  const catalogue = path.join(SRC, 'domain/assistant/os/os-intent-catalogue.ts');
  if (fs.existsSync(generator) && fs.existsSync(catalogue)) {
    try {
      const { isFresh } = await import('./generate-android-shortcuts.mjs');
      if (!isFresh()) {
        errors.push(
          'recipely_shortcuts.xml was stale — it has been regenerated, commit it (`npm run shortcuts:android`)',
        );
      }
    } catch (error) {
      errors.push(`recipely_shortcuts.xml could not be generated: ${error.message}`);
    }
  }
}

// --- X: nothing destructive may answer without a screen ---------------------
// A `headless: true` entry is answered by native code with no UI, so the
// confirmation sheet `CONFIRMED_ACTIONS` relies on cannot appear at all — not
// "is hard to reach", cannot exist. The catalogue's own test asserts this too,
// but the invariant is about what ships to a user's phone rather than about
// one module, so it is held here as well.
{
  const cataloguePath = path.join(SRC, 'domain/assistant/os/os-intent-catalogue.ts');
  const confirmedPath = path.join(SRC, 'domain/assistant/actions/confirmed-actions.ts');

  if (fs.existsSync(cataloguePath) && fs.existsSync(confirmedPath)) {
    const confirmed = new Set(
      [...fs.readFileSync(confirmedPath, 'utf8').matchAll(/AssistantAction\.(\w+)/g)].map((m) => m[1]),
    );
    const src = fs.readFileSync(cataloguePath, 'utf8');
    // Each `{ ... }` entry, matched whole so `action` and `headless` are read
    // from the same one.
    for (const entry of src.matchAll(/\{[^{}]*id:[\s\S]*?\}/g)) {
      const body = entry[0];
      if (!/headless:\s*true/.test(body)) continue;
      const action = /action:\s*AssistantAction\.(\w+)/.exec(body)?.[1];
      if (action !== undefined && confirmed.has(action)) {
        errors.push(
          `OS_INTENT_CATALOGUE: '${action}' is a confirmed action marked headless — a destructive action answered with no screen has no way to ask (CLAUDE.md §5, §23)`,
        );
      }
    }
  }
}

// --- V: a confirmed action must actually ask (CLAUDE.md §5) ----------------
// `CONFIRMED_ACTIONS` names what the assistant must never do on a model's
// say-so. It previously sat beside the vocabulary as a statement of intent
// that nothing read, and `unsave` was on the list while running unconfirmed —
// a declared invariant no code enforces is worse than none, because it reads
// as though the question had been settled.
//
// The check is shallow on purpose: a handler for one of these must answer
// `awaiting`, which is what a sheet-raising handler returns and what a
// straight-through one never does.
{
  const listPath = path.join(SRC, 'domain/assistant/actions/confirmed-actions.ts');
  const vocabularyPath = path.join(SRC, 'domain/assistant/actions/assistant-action-type.ts');
  if (fs.existsSync(listPath) && fs.existsSync(vocabularyPath)) {
    const vocabulary = fs.readFileSync(vocabularyPath, 'utf8');
    const confirmed = [...fs.readFileSync(listPath, 'utf8').matchAll(/AssistantAction\.(\w+)/g)]
      .map((m) => m[1])
      .filter((name, at, all) => all.indexOf(name) === at);

    for (const member of confirmed) {
      // Both registration shapes count, the same two rule U accepts: a
      // confirmed action registered through `registry.register` was invisible
      // to the first version of this, which is the shape the confirm/cancel
      // pair itself uses.
      const pattern = new RegExp(
        `(?:useAssistantAction|\\.register)\\(\\s*AssistantAction\\.${member}\\b`,
        'g',
      );
      let registrations = 0;
      let acting = 0;
      for (const file of files) {
        if (isTest(file)) continue;
        const src = fs.readFileSync(path.join(SRC, file), 'utf8');
        for (const match of src.matchAll(pattern)) {
          registrations += 1;
          // The handler runs from this registration to the next one, or to the
          // end of the file. Bounding it matters: without the bound, an
          // unrelated `awaiting` further down the file satisfied the check.
          const rest = src.slice(match.index ?? 0);
          const nextAt = rest.slice(1).search(/(?:useAssistantAction|\.register)\(/);
          const body = nextAt === -1 ? rest : rest.slice(0, nextAt + 1);
          if (!/awaiting:\s*true/.test(body)) acting += 1;
        }
      }
      // EVERY registration must ask, not merely one of them — the action is
      // implemented by more than one screen for several of these, and one
      // screen doing it right says nothing about the others.
      if (registrations > 0 && acting > 0) {
        const spelled = new RegExp(`^ {2}${member}: '(\\w+)',`, 'm').exec(vocabulary)?.[1] ?? member;
        errors.push(
          `assistant action '${spelled}' is in CONFIRMED_ACTIONS but ${acting} of its ${registrations} handler(s) act without asking — each must raise a confirmation and answer awaiting (CLAUDE.md §5)`,
        );
      }
    }
  }
}

// --- W: no optional leading parameter on a callback (CLAUDE.md §24) -------
// React Native calls `onPress` WITH the gesture event, and a prop declared
// `() => void` accepts a handler that takes parameters — TypeScript allows a
// function of fewer parameters where more are expected, and this is the mirror
// of that rule. So a handler with an OPTIONAL first parameter silently
// receives a `GestureResponderEvent` on an ordinary tap: that is how one ended
// up inside `instructions: string[]` and rode into publish.
//
// `onPress={handler}` is idiomatic and safe when the handler takes nothing, so
// the check is on the declaration rather than the call site. Two handlers —
// one that takes nothing, one that takes the value — is the fix, and it makes
// the hazard unrepresentable rather than merely absent.
{
  const OPTIONAL_FIRST_PARAM = /useCallback\(\s*(?:async\s*)?\(\s*(\w+)\s*(?::[^),=]+)?=\s*[^),]/g;
  for (const file of files) {
    if (isTest(file)) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    for (const m of src.matchAll(OPTIONAL_FIRST_PARAM)) {
      errors.push(
        `${file}: useCallback with an optional first parameter '${m[1]}' — an event prop would pass the gesture event into it and no type would object. Split it into one handler that takes nothing and one that takes the value (CLAUDE.md §24)`,
      );
    }
  }
}

// --- O: port interfaces are *Interface, never I* (CLAUDE.md §21) -----------
// A leading `I` is Hungarian notation: it reads as noise at the point of use
// (`repo: IRecipeRepository`) and it sorted every port away from the thing it
// describes in a file listing. The suffix says the same thing where a reader
// is already looking — at the end of the name.
{
  for (const file of files) {
    if (isTest(file)) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    for (const m of src.matchAll(/^export interface (I[A-Z]\w+)/gm)) {
      errors.push(`${file}: port interface ${m[1]} — name it ${m[1].slice(1)}Interface in a *-interface.ts file (CLAUDE.md §21)`);
    }
  }
}

// --- P: no vocabulary spelled out where a name exists (CLAUDE.md §5) -------
// The same word was written down in eleven stores, three layers, or both, and
// nothing tied the copies together. These two are the ones that kept coming
// back, so they are checked rather than remembered:
//   - a status literal outside the one file that defines the vocabulary;
//   - a `Failure` built from a sentence typed at the call site instead of the
//     `DiagnosticMessage` catalogue;
//   - a bare `new Failure(`, which no `instanceof NotFoundFailure` branch would see;
//   - a hand-written `typeof x === 'object'`, whose companion `x !== null` is the
//     half a reader skims past — `typeof null` is 'object'.
{
  const STATUS_DEF = 'application/store/store-status.ts';
  const MESSAGE_DEF = 'core/failure/diagnostic-message.ts';
  const GUARDS_DEF = 'core/guards/type-guards.ts';
  for (const file of files) {
    // Fixtures and mocks exist to stand in for real failures; their strings are the test data.
    if (isTest(file) || /__fixtures__|__mocks__/.test(file)) continue;
    if (file.endsWith(STATUS_DEF) || file.endsWith(MESSAGE_DEF) || file.endsWith(GUARDS_DEF)) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    for (const m of src.matchAll(/status(?::| ===| !==) '([a-z]+)'/g)) {
      errors.push(`${file}: status literal '${m[1]}' — use StoreStatus (CLAUDE.md §5)`);
    }
    for (const m of src.matchAll(/typeof \w[\w.]* === '(string|object)'/g)) {
      errors.push(`${file}: ${m[0]} — use the type guards of shared-kernel (CLAUDE.md §5)`);
    }
    for (const m of src.matchAll(/new (\w*Failure)\(\s*['"`]([^'"`]{4,})/g)) {
      errors.push(`${file}: ${m[1]} built from an inline message "${m[2].slice(0, 32)}…" — add it to DiagnosticMessage (CLAUDE.md §5)`);
    }
    if (!file.includes('core/failure/kinds/') && /\bnew Failure\(|\bFailure\.fromHttpStatus\(/.test(src)) {
      errors.push(`${file}: a bare Failure — build a kind from core/failure/kinds, or every instanceof check misses it (CLAUDE.md §5)`);
    }
  }
}

// --- AK: one page shape (CLAUDE.md §23d) ----------------------------------------
// Every paged list used to bring its own envelope — RecipePage, CreatorPage,
// CommentPage, PagedDrafts, RecipesListDto, DraftsListDto, FavoritesListResponse
// and more — and they drifted: some carried `hasMore`, some left every caller to
// recompute it from `total`, and one repository asked for a page size nobody
// passed. `Page<T>` (domain), `PageDto<T>` (wire) and `toPage(dto, mapItem)` are
// now the only shapes.
//
// Judged by the BODY, not the name — half of the old envelopes were not called
// `*Page`. An exported interface or type is an envelope when its own body names
// `total` AND (`pageSize` or `hasMore`). The body ends at the declaration's
// closing `\n}` (an interface or object type) or its first `;` (any other
// alias), so a one-line alias is never judged by the block after it. The
// notifications list (`total` + `unreadCount`, no paging fields) and `FilePage`
// (one picked page of a document) pass. A store state in a `states/` folder
// (`ListLoaded<T>`, `RecipeListLoaded`) is not an envelope either: it is what a
// list has reached so far, cursor included, and is built FROM a `Page<T>`.
{
  const GENERIC = new Set(['Page', 'PageDto']);
  const DECL = /^export\s+(interface|type)\s+(\w+)/gm;
  const bodyOf = (src, start, kind) => {
    const rest = src.slice(start);
    const objectType = kind === 'interface' || /^[^=;]*=\s*\{/.test(rest);
    const end = objectType ? rest.indexOf('\n}') : rest.indexOf(';');
    return end < 0 ? rest : rest.slice(0, end + 2);
  };
  for (const file of files) {
    if (isTest(file) || file.includes('__fixtures__') || file.includes('/states/')) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    for (const match of src.matchAll(DECL)) {
      const [, kind, name] = match;
      if (GENERIC.has(name)) continue;
      const body = bodyOf(src, match.index, kind);
      if (!/\btotal\b/.test(body) || !/\b(pageSize|hasMore)\b/.test(body)) continue;
      errors.push(`${file}: '${name}' is a hand-written page envelope — use Page<T> / PageDto<T> and toPage (CLAUDE.md §23d)`);
    }
  }
}

// --- R: lists never clip subviews (CLAUDE.md §6c) ---------------------------
// The prop detaches and re-attaches child views behind Fabric's back, and on the
// New Architecture that is a crash: opening a finished Instagram import killed the
// app with `addViewAt: failed to insert view … The specified child already has a
// parent`, thrown from `ReactClippingViewManager.addView`. The first fix BANNED
// the prop — and so left every list on FlatList's default, which is
// `removeClippedSubviews ?? Platform.OS === 'android'`: ON, on Android. v1.7.0
// crashed exactly as before. So the rule is the opposite of a ban: every list
// element says `removeClippedSubviews={false}` out loud, and no other value.
{
  const LIST_OPEN = /^\s*<(FlatList|SectionList|Animated\.FlatList|VirtualizedList)\b/;
  const OFF = /removeClippedSubviews=\{false\}/;
  const SET_PROP = /removeClippedSubviews\s*[=:]/;
  const isComment = (line) => /^\s*(\/\/|\*|\/\*)/.test(line);
  for (const file of files) {
    if (isTest(file)) continue;
    const lines = fs.readFileSync(path.join(SRC, file), 'utf8').split('\n');
    lines.forEach((line, index) => {
      if (isComment(line)) return;
      if (SET_PROP.test(line) && !OFF.test(line)) {
        errors.push(`${file}:${String(index + 1)}: removeClippedSubviews may only be {false} (CLAUDE.md §6c)`);
      }
      if (!LIST_OPEN.test(line)) return;
      // The opening tag runs to the first line that closes it.
      const end = lines.findIndex((l, i) => i >= index && /(^\s*\/?>\s*$)|\/>\s*$/.test(l));
      const tag = lines.slice(index, end === -1 ? index + 1 : end + 1).join('\n');
      if (!OFF.test(tag)) {
        errors.push(`${file}:${String(index + 1)}: list without removeClippedSubviews={false} — Android clips by default and crashes Fabric (CLAUDE.md §6c)`);
      }
    });
  }
}

// --- AY: lists bound how many rows they mount (CLAUDE.md §6c, §29) ------------
// Rule 6c always said it, and 11 of 17 lists did not: nothing checked. A list
// that leaves the defaults renders 10 rows up front and keeps 21 screens of rows
// mounted, so a long saved-recipes or notifications list grows memory and drops
// frames as it scrolls. Every list states its window, from ListConstants.
{
  const LIST_OPEN = /^\s*<(FlatList|SectionList|Animated\.FlatList|VirtualizedList)\b/;
  const BOUNDS = ['windowSize', 'initialNumToRender', 'maxToRenderPerBatch'];
  for (const file of files) {
    if (isTest(file) || !file.endsWith('.tsx')) continue;
    const lines = fs.readFileSync(path.join(SRC, file), 'utf8').split('\n');
    lines.forEach((line, index) => {
      if (!LIST_OPEN.test(line)) return;
      // The list's own closing line sits at its indentation; a nested `/>` in renderItem does not.
      const indent = /^\s*/.exec(line)?.[0] ?? '';
      const closes = (l) => l.startsWith(indent) && /^\s*\/?>\s*$/.test(l) && /^\s*/.exec(l)?.[0] === indent;
      const end = /\/>\s*$/.test(line) ? index : lines.findIndex((l, i) => i > index && closes(l));
      const tag = lines.slice(index, end === -1 ? index + 1 : end + 1).join('\n');
      const missing = BOUNDS.filter((prop) => !new RegExp(`\\b${prop}=`).test(tag));
      if (missing.length > 0) {
        errors.push(`${file}:${String(index + 1)}: list without ${missing.join(', ')} — bound mounted rows with ListConstants (CLAUDE.md §6c, §29)`);
      }
    });
  }
}

// --- AZ: a store selector returns what is stored, never a new value (§8, §29) ---
// `useStore(store, (s) => s.items.filter(…))` builds a new array on every store
// change, so the component re-renders on EVERY change to that store, even one it
// does not show; an object or array literal does the same, and in a selector
// that feeds an effect it loops. Select the stored value and derive in render:
// the React Compiler memoizes the derivation.
{
  const SELECTOR = /useStore\(\s*[\w.]+\s*,\s*\(?\s*\w+\s*\)?\s*=>\s*([^\n;]*)/g;
  const BUILDS = /^(\(\s*\{|\[)|\.(map|filter|slice|concat|sort|toSorted|toReversed|reduce|flatMap)\(|Object\.(keys|values|entries|fromEntries)\(|\bnew (Set|Map|Array)\b|\.\.\./;
  for (const file of files) {
    if (isTest(file) || !file.startsWith('presentation/')) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    for (const m of src.matchAll(SELECTOR)) {
      if (BUILDS.test(m[1].trim())) {
        const line = src.slice(0, m.index).split('\n').length;
        errors.push(`${file}:${String(line)}: store selector builds a new value — select the stored value and derive it in render (CLAUDE.md §29)`);
      }
    }
  }
}

// --- BA: an animation off the native driver says why (CLAUDE.md §29) ---------
// `useNativeDriver: false` runs every frame on the JS thread, where any render
// competes with it; the native driver runs it on the UI thread. Some props
// (height, layout, colours on a PanResponder value) cannot go native, so the
// rule is not a ban: the line above says `// JS driver: <why>`.
{
  const JS_DRIVER = /useNativeDriver:\s*false/;
  const REASON = /\/\/\s*JS driver:\s*\S/;
  for (const file of files) {
    if (isTest(file)) continue;
    const lines = fs.readFileSync(path.join(SRC, file), 'utf8').split('\n');
    lines.forEach((line, index) => {
      if (!JS_DRIVER.test(line)) return;
      if (REASON.test(line) || REASON.test(lines[index - 1] ?? '')) return;
      errors.push(`${file}:${String(index + 1)}: useNativeDriver: false without a "// JS driver: <why>" line above it (CLAUDE.md §29)`);
    });
  }
}

// --- BB: a FlashList keys its rows and carries no dead FlatList props (§6c, §9) --
// FlashList recycles row views, so a row's key decides which recycled view a
// data item lands in: without keyExtractor it falls back to the index and a
// prepended page re-binds every row. It sizes and windows itself, so the props
// rules R and AY demand of a FlatList are silently ignored here — left in, they
// read as a bound the list does not have.
{
  const LIST_OPEN = /^\s*<(FlashList|AnimatedFlashList)\b/;
  const IGNORED = ['removeClippedSubviews', 'windowSize', 'initialNumToRender', 'maxToRenderPerBatch', 'estimatedItemSize'];
  for (const file of files) {
    if (isTest(file) || !file.endsWith('.tsx')) continue;
    const lines = fs.readFileSync(path.join(SRC, file), 'utf8').split('\n');
    lines.forEach((line, index) => {
      if (!LIST_OPEN.test(line)) return;
      const indent = /^\s*/.exec(line)?.[0] ?? '';
      const closes = (l) => /^\s*\/?>\s*$/.test(l) && /^\s*/.exec(l)?.[0] === indent;
      const end = /\/>\s*$/.test(line) ? index : lines.findIndex((l, i) => i > index && closes(l));
      const tag = lines.slice(index, end === -1 ? index + 1 : end + 1).join('\n');
      if (!/\bkeyExtractor=/.test(tag)) {
        errors.push(`${file}:${String(index + 1)}: FlashList without keyExtractor — recycled rows re-bind by index (CLAUDE.md §9)`);
      }
      const dead = IGNORED.filter((prop) => new RegExp(`\\b${prop}=`).test(tag));
      if (dead.length > 0) {
        errors.push(`${file}:${String(index + 1)}: FlashList ignores ${dead.join(', ')} — remove them (CLAUDE.md §6c)`);
      }
    });
  }
}

// --- BC: the hero | card split lives in one shell (docs/regressions.md) ------
// Five sign-in and recovery screens each returned one tree for the stacked
// layout and a different one for the split. The static web export renders
// stacked (it knows no width), so on a desktop hydration flipped to split a few
// hundred ms after load and the form remounted — typed text was lost.
// `HeroCardShell` keeps one tree for both; nothing else may branch on the split.
{
  const SPLIT_HOOK = /from '@presentation\/base\/responsive\/fold\/use-two-pane-split'/;
  const ALLOWED = new Set(['presentation/base/widgets/layout/hero-card-shell.tsx']);
  for (const file of files) {
    if (isTest(file) || ALLOWED.has(file)) continue;
    if (SPLIT_HOOK.test(fs.readFileSync(path.join(SRC, file), 'utf8'))) {
      errors.push(`${file}: reads useTwoPaneSplit — build the screen on HeroCardShell, which keeps one tree for both layouts (docs/regressions.md)`);
    }
  }
}

// --- BD: notification permission is asked only on a user's request ----------
// Push registration runs at every signed-in launch and asked for permission
// whenever it was missing, so the Android prompt (and the browser's) met users
// on every open. Asking belongs to the one port a feature calls when the user
// has just asked for something that notifies — a timer, "notify me", reminders.
{
  const ASK = /Notifications\.requestPermissionsAsync\s*\(|Notification\.requestPermission\s*\(/;
  const ALLOWED = new Set(['infrastructure/notifications/notification-service.ts']);
  for (const file of files) {
    if (isTest(file) || ALLOWED.has(file)) continue;
    if (ASK.test(fs.readFileSync(path.join(SRC, file), 'utf8'))) {
      errors.push(`${file}: asks for notification permission — only NotificationService.requestPermissions may, from a user action (docs/regressions.md)`);
    }
  }
}

// --- BE: Reanimated-animated SVG has a web version --------------------------
// The chef's motion groups animated an SVG `<G>` with `useAnimatedProps`. On the
// web Reanimated writes those props into the element's style, the browser throws
// "Failed to set an indexed property [0] on 'CSSStyleDeclaration'", and the error
// boundary replaced every page with "Something went wrong".
{
  const SVG = /from 'react-native-svg'/;
  const ANIMATED = /useAnimatedProps\s*\(/;
  for (const file of files) {
    if (isTest(file) || !file.endsWith('.tsx') || file.endsWith('.web.tsx')) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    if (!SVG.test(src) || !ANIMATED.test(src)) continue;
    if (!fs.existsSync(path.join(SRC, file.replace(/\.tsx$/, '.web.tsx')))) {
      errors.push(`${file}: animates react-native-svg with Reanimated but has no .web.tsx — on the web the props land in the DOM style and throw (rule BE, docs/regressions.md)`);
    }
  }
}

// --- BF: the assistant can read every text and field ------------------------
// The voice assistant reads a page from what registered itself on mount. A raw
// react-native `Text` or `TextInput` registers nothing, so the draft editor's
// fields, toasts, photo credits and the search box were silent to "read me
// this page" (docs/regressions.md).
{
  const WIDGETS = new Set([
    'presentation/base/widgets/text/readable-text.tsx',
    'presentation/base/widgets/inputs/readable-text-input.tsx',
  ]);
  const RN_IMPORT = /import\s*\{([^}]*)\}\s*from\s*'react-native'/g;
  const RAW = /^(Text|TextInput)$/;
  const ANIMATED_TEXT = /<Animated\.Text\b[^>]*>/g;
  const ANIMATED_RAW = /createAnimatedComponent\(\s*(Text|TextInput)\s*\)/;
  for (const file of files) {
    if (isTest(file) || WIDGETS.has(file) || !file.startsWith('presentation/') || !/\.tsx?$/.test(file)) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    for (const match of src.matchAll(RN_IMPORT)) {
      const raw = match[1].split(',').map((name) => name.trim()).filter((name) => RAW.test(name));
      if (raw.length > 0) {
        errors.push(`${file}: imports react-native's ${raw.join(' / ')} — render ReadableText / ReadableTextInput (or ThemedText / AutoGrowTextInput) so the assistant can read it; import it as \`type\` for refs (rule BF)`);
      }
    }
    if (ANIMATED_RAW.test(src)) {
      errors.push(`${file}: animates a raw Text / TextInput — animate ReadableText / ReadableTextInput instead (rule BF)`);
    }
    for (const tag of src.matchAll(ANIMATED_TEXT)) {
      if (!/accessibilityElementsHidden/.test(tag[0])) {
        errors.push(`${file}: <Animated.Text> the assistant cannot read — use ReadableText, or hide a decorative glyph from accessibility (rule BF)`);
      }
    }
  }
}

// --- BG: a recipe link goes out only for a published recipe -----------------
// The share sheet handed out a link to a private recipe; whoever opened it got
// "not found" (docs/regressions.md). Any presentation file that builds a recipe
// link must also read whether the recipe is shareable.
{
  for (const file of files) {
    if (isTest(file) || !file.startsWith('presentation/') || !/\.tsx?$/.test(file)) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    if (/\brecipeWebUrl\(/.test(src) && !/\b(canShare|isShareable)\b/.test(src)) {
      errors.push(`${file}: builds a recipe link without checking it can be shared — gate it on RecipeEntity.isShareable / vm.canShare; a private recipe's link opens for nobody else (rule BG)`);
    }
  }
}

// --- BH: nothing reads below 12 -------------------------------------------------
// Readability pass (design-spec.md, "Contrast and type floor"): 84 call sites set
// 9–11 px text. 11 survives only where digits sit in an 18 px disc or on a chart axis.
{
  const MICRO_ALLOWED = new Set([
    'presentation/base/widgets/text/count-badge.tsx',
    'presentation/app/recipes/items/filters/filter-sort-fab.tsx',
    'presentation/base/widgets/web-header/web-header-actions.tsx',
    'presentation/app/automations/stats/body/daily-chart.tsx',
  ]);
  const MIN_FONT = 12;
  for (const file of files) {
    if (isTest(file) || !file.startsWith('presentation/') || !/\.tsx?$/.test(file)) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    if (/\bfontSizes\.micro\b/.test(src) && !MICRO_ALLOWED.has(file)) {
      errors.push(`${file}: fontSizes.micro (11) outside the badge/axis exceptions — text starts at fontSizes.small (rule BH)`);
    }
    for (const m of src.matchAll(/\bfontSize[=:]\s*\{?\s*(\d+(?:\.\d+)?)/g)) {
      if (Number(m[1]) < MIN_FONT) errors.push(`${file}: literal fontSize ${m[1]} below 12 — use fontSizes.small or larger (rule BH)`);
    }
    for (const m of src.matchAll(/<SizedText\b[^>]*?\bsize=\{\s*(\d+(?:\.\d+)?)\s*\}/g)) {
      if (Number(m[1]) < MIN_FONT) errors.push(`${file}: SizedText size ${m[1]} below 12 (rule BH)`);
    }
    const isFontScale = file === 'presentation/base/theme/tokens/typography/font-sizes.ts';
    for (const m of src.matchAll(/\bscaleFont\(\s*(\d+(?:\.\d+)?)\s*\)/g)) {
      if (Number(m[1]) < MIN_FONT && !(isFontScale && Number(m[1]) === MIN_FONT - 1)) {
        errors.push(`${file}: scaleFont(${m[1]}) below 12 — a type size starts at 12 (rule BH)`);
      }
    }
  }
}

// --- BJ: layout follows the reading direction --------------------------------
// Arabic reads from the right. A `paddingLeft` or a raw back arrow stays put when
// the rest of the row mirrors, so sides are `start` / `end` and arrows go through
// DirectionalIcon. A line about the physical screen says so: `// physical: <why>`,
// and the files below count pixels from the left on purpose.
{
  const PHYSICAL_FILES = new Set([
    'presentation/app/create-recipe/items/photos/photo-grid-tile.tsx',
    'presentation/app/create-recipe/items/photos/photo-grid-add-tile.tsx',
    'presentation/app/recipes/[recipeId]/items/media/photo-arrows.tsx',
    'presentation/app/automations/stats/body/daily-chart.tsx',
  ]);
  const SIDED = /\b(?:margin|padding)(?:Left|Right)\b|\bborder(?:Left|Right)(?:Width|Color)\b|\bborder(?:Top|Bottom)(?:Left|Right)Radius\b|textAlign: '(?:left|right)'/;
  // A position: on a line of its own, or beside another style key. `left` also names what remains of a timer.
  const POSITIONED = /^\s*(?:left|right): (?!\{)|(?:styles\.|top: |bottom: |width: ).*\b(?:left|right): (?!\{)/;
  // A sideways FlatList counts from the left; HorizontalList is the one that pages in Arabic too.
  const SIDEWAYS_LIST = /<FlatList\b(?:(?!<FlatList|\/>)[\s\S])*?\n\s+horizontal\n/;
  const SIDEWAYS_OWNERS = new Set([
    'presentation/base/widgets/lists/horizontal-list.tsx',
    'presentation/app/recipes/[recipeId]/items/media/photo-pager.tsx',
  ]);
  const RAW_ARROW = /<Ionicons\b[^>]*['"](?:(?:chevron|arrow)-(?:back|forward)|send)['"]/;
  for (const file of files) {
    if (isTest(file) || !file.startsWith('presentation/') || file.includes('i18n/locales/') || !/\.tsx?$/.test(file)) continue;
    if (PHYSICAL_FILES.has(file)) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    src.split('\n').forEach((line, i, lines) => {
      if (/^\s*(?:\/?\*|\/\/)/.test(line) || line.includes('// physical:') || /^\s*\/\/ physical:/.test(lines[i - 1] ?? '')) return;
      const sided = line.match(SIDED) ?? (file.endsWith('.tsx') && !file.includes('test-support/') ? line.match(POSITIONED) : null);
      if (sided) errors.push(`${file}:${i + 1}: ${sided[0]} does not mirror in Arabic — use the Start / End form, or say \`// physical: <why>\` (rule BJ)`);
    });
    if (!SIDEWAYS_OWNERS.has(file) && SIDEWAYS_LIST.test(src)) errors.push(`${file}: a horizontal FlatList stops paging in Arabic — use HorizontalList (rule BJ)`);
    if (RAW_ARROW.test(src)) errors.push(`${file}: a back/forward arrow drawn with Ionicons does not mirror in Arabic — use DirectionalIcon (rule BJ)`);
  }
}

// --- BK: every accessibilityRole is one Android knows ------------------------
// `accessibilityRole="listitem"` type-checks (React Native's type ends in `| string`), is
// ignored on iOS and correct on the web; Android throws while drawing the view and tears
// the whole screen down (docs/regressions.md). The list is read from the installed React Native.
{
  const DELEGATE = path.join(ROOT, 'node_modules/react-native/ReactAndroid/src/main/java/com/facebook/react/uimanager/ReactAccessibilityDelegate.kt');
  const kotlin = fs.existsSync(DELEGATE) ? fs.readFileSync(DELEGATE, 'utf8') : '';
  const body = kotlin.match(/enum class AccessibilityRole \{([^;]*);/)?.[1] ?? '';
  const known = new Set((body.match(/[A-Z_]+/g) ?? []).map((name) => name.toLowerCase()));
  if (!known.has('button')) errors.push('cannot read AccessibilityRole from the installed React Native — point rule BK at its new file (rule BK)');
  const USE = /\baccessibilityRole(?:=|:\s*)(?:"([^"]*)"|'([^']*)'|\{([^}]*)\})/g;
  for (const file of known.has('button') ? files : []) {
    if (isTest(file) || !file.startsWith('presentation/') || !/\.tsx?$/.test(file)) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    for (const [, double, single, expression] of src.matchAll(USE)) {
      const roles = expression === undefined ? [double ?? single] : [...expression.matchAll(/'([^']*)'/g)].map((m) => m[1]);
      for (const role of roles.filter((name) => !known.has(name))) {
        errors.push(`${file}: accessibilityRole '${role}' does not exist on Android and blanks the whole app there — use the \`role\` prop or a known role (rule BK)`);
      }
    }
  }
}

// --- BL: an odd answer is a Failure, never an endless spinner -----------------
{
  const REGISTRAR = 'infrastructure/di/register.ts';
  const src = fs.readFileSync(path.join(SRC, REGISTRAR), 'utf8');
  for (const [, name] of src.matchAll(/container\.register\(\s*TOKENS\.\w+,\s*\(\) =>\s*new (\w+Repository)\(/g)) {
    errors.push(`${REGISTRAR}: ${name} is registered bare — use registerRepository, so a malformed answer becomes a Failure (rule BL)`);
  }
}

// --- BM: a photo pick survives Android closing the app ------------------------
{
  const OPENER = 'presentation/base/photo-pick/launch-photo-picker.ts';
  for (const file of files) {
    if (file === OPENER || file.includes('__tests__')) continue;
    if (/\b(launchCameraAsync|launchImageLibraryAsync)\b/.test(fs.readFileSync(path.join(SRC, file), 'utf8'))) {
      errors.push(`${file}: opens the camera or gallery directly — use launchPhotoPicker and useRecoveredPhotos, or the photo is lost when Android closes the app (rule BM)`);
    }
  }
}

// --- BI: case changes name their locale --------------------------------------
// Instagram trigger words were lower-cased with the device default: on an English
// phone "İNDİR" became a seven-character "i̇ndi̇r" that duplicated "indir" and
// missed in the match preview. Name the locale, or fold `İ` first (DmKeywords).
{
  const BARE_CASE = /\.toLocale(?:Lower|Upper)Case\(\s*\)/g;
  const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');
  for (const file of files) {
    if (isTest(file) || !/\.tsx?$/.test(file)) continue;
    const src = stripComments(fs.readFileSync(path.join(SRC, file), 'utf8'));
    if (BARE_CASE.test(src)) {
      errors.push(`${file}: toLocaleLowerCase()/toLocaleUpperCase() without a locale — the device language decides what İ and i become; pass the locale (rule BI)`);
    }
    BARE_CASE.lastIndex = 0;
  }
}

// --- AH: accessibility labels go through t() (CLAUDE.md §11) -----------------
// The mobile recipe detail's bookmark button announced "Add to favorites" on a
// Turkish screen: the label was typed into the component while its three
// neighbours read `t()`. Nothing visible changed, so no screenshot or snapshot
// could catch it — only a screen reader user would ever hear it. A label is
// user-facing copy; a quoted word in one is copy that skipped the catalogue.
//
// Matches `accessibilityLabel="Word"` and a quoted word anywhere inside
// `accessibilityLabel={…}` (the ternary is how this one slipped in). Template
// literals are left alone: they compose `t()` output with data.
{
  const BRAND = new Set(['Recipely']);
  const ATTR = /accessibilityLabel=(?:"([^"]*)"|\{([^}]*)\})/g;
  const QUOTED_WORD = /(['"])([^'"]*[A-Za-z][^'"]*)\1/g;
  for (const file of files) {
    if (isTest(file) || !file.endsWith('.tsx')) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    for (const m of src.matchAll(ATTR)) {
      const literals = m[1] !== undefined ? [m[1]] : [...m[2].matchAll(QUOTED_WORD)].map((q) => q[2]);
      for (const text of literals) {
        if (!/[A-Za-z]/.test(text) || BRAND.has(text)) continue;
        errors.push(`${file}: accessibilityLabel "${text}" is a literal — use t() (CLAUDE.md §11)`);
      }
    }
  }
}

// --- Q: the custom route context must not hide a `+file` from expo-router ----
// `route-context.js` replaces `expo-router/_ctx` so co-located page code does
// not become routes. But expo-router reads more than routes out of that
// context: `getLinkingConfig` looks up `./+native-intent` in it to find
// `redirectSystemPath`. Excluding that file therefore did not skip a route, it
// silently unplugged the hook that rewrites the iOS share-extension URL — and
// every "Share to Recipely" landed on Unmatched Route with nothing logged.
//
// So: every root-level `+file` the STOCK native context would admit must be
// admitted by ours too. The three names below are the ones upstream's
// `_ctx.ios.js` / `_ctx.android.js` exclude; anything else is ours to pass on.
{
  const CTX = 'presentation/navigation/route-context.js';
  const APP_DIR = path.join(SRC, 'presentation/app');
  const STOCK_EXCLUDES = /^\+(html|middleware)\.[tj]sx?$|\+api\.[tj]sx?$/;
  const ctxPath = path.join(SRC, CTX);
  const literal = /require\.context\([\s\S]*?,\s*(?:true|false),\s*(\/.*\/)[gimsuy]*\s*,/.exec(
    fs.readFileSync(ctxPath, 'utf8'),
  )?.[1];
  if (literal === undefined) {
    errors.push(`${CTX}: cannot read the require.context regex — rule Q cannot check it`);
  } else {
    const admits = new RegExp(literal.slice(1, -1));
    for (const name of fs.readdirSync(APP_DIR)) {
      if (!/^\+[\w-]+\.[tj]sx?$/.test(name) || STOCK_EXCLUDES.test(name)) continue;
      if (admits.test(`./${name}`)) continue;
      errors.push(`${CTX}: excludes app/${name}, which expo-router reads from the context`);
    }
  }
}

// --- Z: the dev sitemap must stay out of the shipped app ---------------------
// expo-router appends its own `_sitemap` route whenever the route context does
// not supply one, and that screen reads `window.location.origin` — which does
// not exist on native. Reaching `/_sitemap` on a device is therefore a fatal
// TypeError, and nothing in the app links to it: a route crawler found it and
// Crashlytics logged the crash. There is no config switch (qualified-entry
// renders <ExpoRoot> with no `config` prop), so the override file IS the fix.
// Delete it, or hide it from the context, and the crashing screen comes back.
{
  const OVERRIDE = 'presentation/app/_sitemap.tsx';
  const CTX_FILE = 'presentation/navigation/route-context.js';
  if (!fs.existsSync(path.join(SRC, OVERRIDE))) {
    errors.push(
      `src/${OVERRIDE}: missing — expo-router then ships its own _sitemap, which reads window.location.origin and crashes on native`,
    );
  } else {
    const literal = /require\.context\([\s\S]*?,\s*(?:true|false),\s*(\/.*\/)[gimsuy]*\s*,/.exec(
      fs.readFileSync(path.join(SRC, CTX_FILE), 'utf8'),
    )?.[1];
    if (literal !== undefined && !new RegExp(literal.slice(1, -1)).test('./_sitemap.tsx')) {
      errors.push(`${CTX_FILE}: excludes app/_sitemap.tsx, so expo-router falls back to its crashing dev screen`);
    }
  }
}

// --- S: the store hub must not draw a status bar -----------------------------
// App Review rejected 1.0.43 (694) under guideline 2.3.10 — "remove non-iOS
// status bar images". The frames drew `9:41` + `5G` + a battery in the app's own
// webfont, with no signal or wifi glyph and in an order iOS never uses, painted
// over the app's back and bookmark buttons. Chrome that is drawn instead of
// captured can only ever be some other platform's, so none is drawn: the band
// above each capture is an empty spacer and the island is the only device chrome.
{
  const HUB = 'fastlane/store-hub';
  const hubDir = path.join(ROOT, HUB);
  // A clock (`9:41`) or a radio label is what a status bar says and nothing else
  // in this page does. Comments are stripped so the note explaining the rule —
  // and any `a ? 1024 : 512` — cannot trip it.
  const CHROME = /\b\d{1,2}:\d{2}\b|\b(?:3G|4G|5G|LTE)\b/;
  const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');
  if (fs.existsSync(hubDir)) {
    for (const name of fs.readdirSync(hubDir)) {
      if (!/\.(js|css|html)$/.test(name)) continue;
      const hit = CHROME.exec(strip(fs.readFileSync(path.join(hubDir, name), 'utf8')));
      if (hit) errors.push(`${HUB}/${name}: draws status-bar chrome (${hit[0]}) — see fastlane/store-hub/README.md`);
    }
  }
}

// --- T: a native-only package needs a `.web` sibling to keep it out of the ---
//        web bundle
// `AdsService` was split into a native/web pair and the web build answered
// "no ads", so the ad slot rendered nothing on the web — but it still imported
// `react-native-google-mobile-ads` at module scope, and that package reaches
// `codegenNativeComponent`, which has no web target. A static export does not
// degrade on a native-only module, it FAILS: the dev web deploy went down on
// the commit that added the slot, and neither tsc nor jest nor lint noticed,
// because all three resolve the native file quite happily.
//
// So the rule is the pair, not the render: any module importing one of these
// packages must be a `.web.*` file itself or have a `.web.*` sibling for the
// resolver to pick first. The list is short on purpose — add to it when the web
// export teaches you another one, since only the bundler can really know.
{
  const NATIVE_ONLY = ['react-native-google-mobile-ads'];
  const imports = (code, pkg) =>
    new RegExp(`from\\s+['"]${pkg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"]`).test(code);
  for (const file of files) {
    if (isTest(file) || /\.web\.[jt]sx?$/.test(file)) continue;
    const code = fs.readFileSync(path.join(SRC, file), 'utf8');
    const pkg = NATIVE_ONLY.find((name) => imports(code, name));
    if (pkg === undefined) continue;
    const base = path.join(SRC, file).replace(/\.[jt]sx?$/, '');
    const hasWebSibling = ['.web.ts', '.web.tsx', '.web.js', '.web.jsx'].some((ext) =>
      fs.existsSync(base + ext),
    );
    if (hasWebSibling) continue;
    errors.push(`${file}: imports ${pkg} with no .web sibling — breaks the web export (CLAUDE.md §13)`);
  }
}

// --- T: an ad needs a screen with something on it ----------------------------
// AdSense served notice on recipely.net for "ads on screens without publisher
// content". Two causes, both of them ours:
//
//   1. `+html.tsx` loaded the AdSense script into the shell that wraps EVERY
//      route, and the site declares no ad unit of its own — so every ad it ever
//      served was an Auto Ad placed on /login, /settings, /verify-code and the
//      rest, none of which hold any content.
//   2. `AdSlot` sat on the generate checklist and the import queue. Both are
//      wait screens — a spinner, a stage list, a progress bar — which is the
//      same violation in the app, under the same rule in AdMob's version of it.
//
// So: a slot may only be rendered from a placement listed here, and the loader
// may only be fetched by the widget that mounts a unit — never by a route, and
// above all never by the shell. Adding to either list is a policy decision
// about whether the screen shows the user something they came to read; it is
// deliberately a one-line diff someone has to justify.
{
  const AD_PLACEMENTS = new Set([
    'presentation/app/recipes/items/feed-row-view.tsx',
    'presentation/app/recipes/body/web-recipe-feed.tsx',
  ]);
  // The one folder allowed to name the loader: it is where a unit is built, so
  // the script it needs arrives with it rather than with the page.
  const AD_WIDGETS = 'presentation/base/widgets/ads/';
  const LOADER = /adsbygoogle|pagead2\.googlesyndication\.com/;
  const RENDERS_SLOT = /<(AdSlot|WebBannerAd)[\s/>]/;
  const isComment = (line) => /^\s*(\/\/|\*|\/\*)/.test(line);

  for (const file of files) {
    if (isTest(file) || file.startsWith(AD_WIDGETS)) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    const code = src.split('\n').filter((line) => !isComment(line)).join('\n');

    if (LOADER.test(code)) {
      errors.push(
        `${file}: loads the AdSense script — it belongs to the unit in ${AD_WIDGETS}, not to a page, and in the shell it runs on every route (CLAUDE.md §23e)`,
      );
    }
    if (RENDERS_SLOT.test(code) && !AD_PLACEMENTS.has(file)) {
      errors.push(
        `${file}: renders an ad outside an approved placement — a wait, form or auth screen carries no publisher content (CLAUDE.md §23e)`,
      );
    }
  }
}

// --- J: docs/PROJECT-MAP.md must describe the tree that exists --------------------
// The map only saves anyone time while it is true. It carries a fingerprint of
// every folder and file name under src/; if the tree moved and the map did not,
// fail here rather than letting a confidently wrong index rot in the repo.
{
  const mapPath = path.join(ROOT, 'docs/PROJECT-MAP.md');
  if (!fs.existsSync(mapPath)) {
    errors.push('docs/PROJECT-MAP.md is missing — run `npm run map`');
  } else {
    const { fingerprint } = await import('./generate-map.mjs');
    const recorded = /<!-- fingerprint: ([a-f0-9]+) -->/.exec(fs.readFileSync(mapPath, 'utf8'))?.[1];
    if (recorded !== fingerprint()) {
      errors.push('docs/PROJECT-MAP.md is stale — run `npm run map` (CLAUDE.md §15b)');
    }
  }
}

/** The text of a JSX opening tag, brace-balanced so `=>` inside a prop does not end it. */
function openingTag(src, at) {
  let depth = 0;
  for (let i = at; i < src.length; i += 1) {
    const ch = src[i];
    if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
    else if (ch === '>' && depth === 0 && src[i - 1] !== '=') return src.slice(at, i);
  }
  return src.slice(at, at + 400);
}

// --- X: every page with a scroller must be reachable by the assistant (§24)
// "Asistan sayfalarda scroll yapamıyor" was reported for most of the app, and
// the cause was not forgetfulness: `useAssistantAction` reads `useStores`,
// which throws outside a provider, so adopting the scroll hook turned a
// screen's component tests red. The harness now supplies stores, which removed
// the cost — this rule removes the option of forgetting.
//
// **The question is asked of the PAGE, not the file.** A screen splits its list
// across body/ and items/, and there are three wirings in the tree already: the
// route component calling `useAssistantScroll` with a view-model callback, a
// child receiving `AssistantScrollableProps` down a prop, and `ScreenContainer`
// wiring it for whatever it wraps. Asking each file produced nine false alarms
// for lists that move perfectly well. Asking whether ANY file in the page
// registers scroll catches the regression that matters — a new page shipped
// with a scroller nothing can move — and nothing else.
{
  const APP = path.join(SRC, 'presentation/app');

  // Pages the assistant is not offered on at all. Derived from the source so
  // the two lists cannot drift: it is closed there on purpose — it cannot type
  // a password — so registering scroll would be dead code.
  const closedSegments = new Set();
  const offeredPath = path.join(SRC, 'presentation/base/hooks/assistant/use-assistant-is-offered.ts');
  if (fs.existsSync(offeredPath)) {
    const routesPath = path.join(SRC, 'presentation/base/constants/route-paths.ts');
    const routes = fs.existsSync(routesPath) ? fs.readFileSync(routesPath, 'utf8') : '';
    const closedSrc = /CLOSED_TO_ASSISTANT[^=]*=\s*\[([^\]]*)\]/s.exec(fs.readFileSync(offeredPath, 'utf8'));
    for (const m of (closedSrc?.[1] ?? '').matchAll(/RoutePaths\.(\w+)/g)) {
      const value = new RegExp(`^\\s*${m[1]}: '/([\\w-]+)'`, 'm').exec(routes)?.[1];
      if (value !== undefined) closedSegments.add(value);
    }
  }

  const COVERAGE = /useAssistantScroll\b|useAssistantScrollable\b|\{\.\.\.scrollable\}|AssistantScrollableProps|<ScreenContainer(?![^>]*scrollable=\{false\})[^>]*\sscrollable\b/;
  const SCROLLERS = /<(?:Animated\.)?(ScrollView|FlatList|SectionList)\b/g;

  const pageFiles = (dir, into) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== '__tests__') pageFiles(full, into);
      } else if (entry.name.endsWith('.tsx')) into.push(full);
    }
    return into;
  };

  if (fs.existsSync(APP)) {
    for (const entry of fs.readdirSync(APP, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name === '__tests__') continue;
      if (closedSegments.has(entry.name)) continue;

      const sources = pageFiles(path.join(APP, entry.name), []).map((f) => ({
        rel: path.relative(APP, f).split(path.sep).join('/'),
        text: fs.readFileSync(f, 'utf8'),
      }));
      if (sources.some((f) => COVERAGE.test(f.text))) continue;

      // Not covered anywhere on the page — is there anything to scroll?
      for (const file of sources) {
        const found = [...file.text.matchAll(SCROLLERS)].find(
          // A horizontal strip (chip rows, carousels) is not page content. The
          // opening tag is brace-balanced rather than read to the next '>':
          // an arrow function in an earlier prop ends in one, and stopping
          // there hid the `horizontal` that came after it.
          (m) => !/\bhorizontal\b/.test(openingTag(file.text, m.index)),
        );
        if (found === undefined) continue;
        errors.push(
          `presentation/app/${file.rel}: <${found[1]}> is a page scroller the assistant cannot move — no file under app/${entry.name}/ registers scroll (CLAUDE.md §24)`,
        );
        break;
      }
    }
  }
}

// --- Y: no unnamed numeric literal in a style or a JSX prop (CLAUDE.md §5) --
// Rule 5 forbids magic values, and until now nothing checked it — the tree was
// clean because people were careful, which is not a guarantee. The three
// `scrollEventThrottle={16}` this found were the instructive case: a fourth
// site spelled the same idea `100`, so what looked like one repeated constant
// was actually two different decisions nobody had named.
//
// **Unnamed is the target, not "a number".** A value only one file reads may
// live in that file (rule 5 says the test is reuse, not type), so a named
// `const RING_START_ROTATION = -90` passes and only the literal at the point of
// use fails. That keeps the rule enforcing readability rather than churning
// every number into a distant module.
{
  const PRESENTATION = path.join(SRC, 'presentation');

  // Value modules: holding numbers IS their job. A geometry table or a token
  // ladder is the destination this rule pushes things toward, so flagging it
  // would be circular.
  const isValueModule = (rel) =>
    rel.startsWith('base/theme/') ||
    rel.startsWith('base/constants/') ||
    rel.startsWith('i18n/locales/') ||
    /(^|\/)model\//.test(rel) ||
    /-geometry\.ts$/.test(rel) ||
    /-constants\.ts$/.test(rel) ||
    /-tuning\.ts$/.test(rel);

  // 0 and 1 are structural rather than designed — `flex: 1`, `opacity: 1`,
  // `zIndex: 0`. Rule 5 routes those to Numbers, which is a separate
  // (and much noisier) argument than the one this rule is making.
  const STRUCTURAL = new Set(['0', '1', '-1']);

  const STYLE_PROP =
    '(?:width|height|minWidth|maxWidth|minHeight|maxHeight|top|bottom|left|right|' +
    'margin\\w*|padding\\w*|borderRadius|border\\w*Width|fontSize|lineHeight|opacity|' +
    'zIndex|gap|rowGap|columnGap|flexBasis|elevation|letterSpacing|aspectRatio|' +
    'shadowRadius|shadowOpacity)';
  const styleLiteral = new RegExp(`\\b${STYLE_PROP}:\\s*(-?\\d+(?:\\.\\d+)?)\\b`, 'g');
  const jsxLiteral = /\s([a-z]\w*)=\{(-?\d+(?:\.\d+)?)\}/g;

  // Props whose number IS the meaning and has no name worth inventing.
  const PLAIN_PROPS = new Set(['key', 'index', 'tabIndex', 'span', 'colSpan', 'rowSpan']);

  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!['__tests__', '__fixtures__', '__mocks__'].includes(entry.name)) walk(full);
        continue;
      }
      if (!entry.name.endsWith('.ts') && !entry.name.endsWith('.tsx')) continue;

      const rel = path.relative(PRESENTATION, full).split(path.sep).join('/');
      if (isValueModule(rel)) continue;

      const src = fs.readFileSync(full, 'utf8');
      const found = [];
      for (const m of src.matchAll(styleLiteral)) {
        if (!STRUCTURAL.has(m[1])) found.push(`${m[0].trim()}`);
      }
      for (const m of src.matchAll(jsxLiteral)) {
        if (STRUCTURAL.has(m[2]) || PLAIN_PROPS.has(m[1])) continue;
        found.push(`${m[1]}={${m[2]}}`);
      }
      if (found.length > 0) {
        const shown = [...new Set(found)].slice(0, 3).join(', ');
        errors.push(
          `presentation/${rel}: unnamed numeric literal(s) — ${shown} — name it in a theme token, a constants module, or a local const (CLAUDE.md §5)`,
        );
      }
    }
  };

  if (fs.existsSync(PRESENTATION)) walk(PRESENTATION);
}

// --- AW: no subscription to the whole auth state (CLAUDE.md §8) --------------
// Zustand re-renders a subscriber when its selected value changes by
// Object.is. Fifteen components selected `s.state` from the auth store to read
// an id or "signed in?", so every replacement of the session (a profile edit,
// a creator-claim refresh) re-rendered all of them, each feed row included.
{
  const WHOLE_AUTH_STATE = /\buseStore\(\s*authStore\s*,\s*\(s\)\s*=>\s*s\.state\s*\)/;
  for (const file of files) {
    if (isTest(file) || !file.startsWith('presentation/')) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    if (WHOLE_AUTH_STATE.test(src)) {
      errors.push(`${file}: selects the whole auth state — use useSignedInUserId / useIsSignedIn / useSignedInUser, or s.state.status (CLAUDE.md §8)`);
    }
  }
}

// --- AX: states have names (CLAUDE.md §1) -------------------------------------
// Twenty-five unions held 95 states as anonymous `{ status: … }` object types,
// so nothing could say "this takes a loaded list" — only "the union, hoping
// status is loaded". Each state is now an interface of its own (`ListLoaded<T>`,
// `RecipeCreated`, `Authenticated`) in a `states/` folder, and a union lists them.
{
  const ANONYMOUS_STATE = /\|\s*\{\s*status:\s*typeof StoreStatus\./;
  for (const file of files) {
    if (isTest(file) || file.includes('/states/')) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    if (ANONYMOUS_STATE.test(src)) {
      errors.push(`${file}: an anonymous { status } state in a union — name it in a states/ folder (CLAUDE.md §1)`);
    }
  }
}

// --- AJ: no accessibility props on a react-native-svg <Svg> (CLAUDE.md §24) --
// The diary's status marker hid itself from screen readers with
// `accessibilityElementsHidden` / `importantForAccessibility` on its `<Svg>`.
// Native ignores them; on the web react-native-svg hands every unknown prop to
// the DOM `<svg>`, and React logged "React does not recognize the
// `accessibilityElementsHidden` prop on a DOM element" for every date cell. The
// accessible thing is the View around the drawing — put the prop there.
{
  const SVG_OPEN = /<Svg\b/g;
  const A11Y_PROP = /\s(accessib\w*|importantForAccessibility)\b/;

  for (const file of files) {
    if (isTest(file) || !file.startsWith('presentation/') || !file.endsWith('.tsx')) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    for (const m of src.matchAll(SVG_OPEN)) {
      const found = A11Y_PROP.exec(openingTag(src, m.index));
      if (found === null) continue;
      errors.push(
        `${file}: \`${found[1]}\` on <Svg> — react-native-svg forwards it to the DOM on web; put it on the wrapping View (CLAUDE.md §24)`,
      );
    }
  }
}

// --- AL: every routed page is declared on its stack, header hidden (CLAUDE.md §24)
// The stack draws its own header — titled with the raw route name — on any
// screen it has no options for. The Instagram automations routes shipped
// without `<Stack.Screen … headerShown: false>` and a device showed
// "automations/edit/index" in a bar above the screen's own header; every test
// passed, because none renders the navigator. So each page folder must be
// declared by the `_layout.tsx` that owns it, AND that declaration must hide
// the header (`headerShown: false`, or `TAB_SCREEN_OPTIONS`, which does) — a
// bare `<Stack.Screen name="x/index" />` brings the default header back.
//
// A subtree with its own `_layout.tsx` is judged against THAT layout's
// declarations (names relative to it); one that declares no `Stack.Screen`
// (a Slot, Tabs) is left to its own conventions rather than false-failed.
{
  const APP = path.join(SRC, 'presentation/app');
  const HIDES = /headerShown:\s*false/;
  const declarationsOf = (layoutFile) => {
    const src = fs.readFileSync(layoutFile, 'utf8');
    const tabOptionsHide = /TAB_SCREEN_OPTIONS\s*=\s*\{[^}]*headerShown:\s*false/.test(src);
    const byName = new Map();
    for (const m of src.matchAll(/<Stack\.Screen\b/g)) {
      const tag = openingTag(src, m.index);
      const name = /\bname="([^"]+)"/.exec(tag)?.[1];
      if (name === undefined) continue;
      byName.set(name, HIDES.test(tag) || (tabOptionsHide && /options=\{TAB_SCREEN_OPTIONS\}/.test(tag)));
    }
    return byName;
  };
  const walkPages = (dir, owner, ownerDir) => {
    const layout = path.join(dir, '_layout.tsx');
    if (dir !== ownerDir && fs.existsSync(layout)) {
      const nested = declarationsOf(layout);
      if (nested.size === 0) return;
      walkPages(dir, { file: layout, declared: nested }, dir);
      return;
    }
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!CO_LOCATION_FOLDERS.includes(entry.name)) walkPages(full, owner, ownerDir);
        continue;
      }
      if (entry.name !== 'index.tsx') continue;
      const relDir = path.relative(ownerDir, dir).split(path.sep).join('/');
      const name = relDir === '' ? 'index' : `${relDir}/index`;
      const where = path.relative(SRC, owner.file).split(path.sep).join('/');
      if (!owner.declared.has(name)) {
        errors.push(`src/${where}: no <Stack.Screen name="${name}"> — the stack would draw its own header titled "${name}" above the page (CLAUDE.md §24)`);
      } else if (!owner.declared.get(name)) {
        errors.push(`src/${where}: <Stack.Screen name="${name}"> does not hide the header — add headerShown: false (CLAUDE.md §24)`);
      }
    }
  };
  const ROOT_LAYOUT = path.join(APP, '_layout.tsx');
  if (fs.existsSync(ROOT_LAYOUT)) walkPages(APP, { file: ROOT_LAYOUT, declared: declarationsOf(ROOT_LAYOUT) }, APP);
}

// --- AA: every routed screen reports its own name to analytics (CLAUDE.md §25)
// Nothing logged a screen view, so the only screen names Firebase ever had were
// the ones the platforms invent: one `MainActivity` for the whole Android app,
// and — because `+html.tsx` serves one `<title>` for the entire web export —
// one page for the whole site. Adding a route and forgetting the map would put
// that screen back into the same nameless bucket, silently, so the map is
// checked against the routes that exist rather than trusted.
{
  const APP = path.join(SRC, 'presentation/app');
  const TRACKER = 'presentation/bootstrap/use-screen-tracking.ts';
  const PATHS_FILE = 'presentation/base/constants/route-paths.ts';
  const trackerPath = path.join(SRC, TRACKER);
  // Comments are stripped everywhere below: a route named only in a `// TODO:
  // restore RoutePaths.settings` satisfied a substring search while reporting
  // nothing, which is the exact failure this rule exists to prevent.
  const stripComments = (src) =>
    src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');

  if (!fs.existsSync(trackerPath)) {
    errors.push(`src/${TRACKER}: missing — no route would report a screen name and every screen collapses into one row`);
  } else {
    const tracker = stripComments(fs.readFileSync(trackerPath, 'utf8'));
    const routePaths = fs.readFileSync(path.join(SRC, PATHS_FILE), 'utf8');
    // Static entries only: a builder function (`recipeDetail: (id) => …`) is not
    // a path this gate can compare against a folder.
    const pathByKey = new Map(
      [...routePaths.matchAll(/^\s{2}(\w+):\s*'([^']+)',/gm)].map((m) => [m[1], m[2]]),
    );
    const mentionsKey = (key) => new RegExp(`RoutePaths\\.${key}\\b`).test(tracker);
    const covered = new Set(
      [...pathByKey].filter(([key]) => mentionsKey(key)).map(([, value]) => value),
    );

    // A route that only renders <Redirect> is not a screen — logging a view for
    // it would count an impression of a page that was never on screen. The `<`
    // must not follow a word character, or `new Set<RoutePathsKey>()` would read
    // as a second tag and the route would be demanded a name it cannot have.
    const isRedirectOnly = (src) => {
      const tags = [...stripComments(src).matchAll(/(?<![\w])<([A-Z]\w*)/g)].map((m) => m[1]);
      return tags.length > 0 && tags.every((tag) => tag === 'Redirect');
    };

    const walkRoutes = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (!CO_LOCATION_FOLDERS.includes(entry.name)) walkRoutes(full);
          continue;
        }
        if (entry.name !== 'index.tsx') continue;
        const relDir = path.relative(APP, dir).split(path.sep).join('/');
        const segments = relDir === '' ? [] : relDir.split('/');
        const src = fs.readFileSync(full, 'utf8');
        if (isRedirectOnly(src)) continue;

        const dynamicAt = segments.findIndex((s) => s.startsWith('['));
        if (dynamicAt === -1) {
          const routePath = `/${segments.join('/')}`;
          if (!covered.has(routePath)) {
            errors.push(
              `src/${TRACKER}: no analytics screen name for route ${routePath} — add it to SCREEN_BY_PATH (CLAUDE.md §25)`,
            );
          }
          continue;
        }
        // A parameterised route is matched by the prefix of its parent, because
        // the parameter itself must never become part of the screen name. The
        // check is on coverage, not on spelling: how the prefix is built is the
        // hook's business.
        const parent = `/${segments.slice(0, dynamicAt).join('/')}`;
        const parentKey = [...pathByKey].find(([, value]) => value === parent)?.[0];
        if (parentKey === undefined || !mentionsKey(parentKey) || !/startsWith\(/.test(tracker)) {
          errors.push(
            `src/${TRACKER}: no analytics screen name for the ${parent === '/' ? '' : parent}/<param> route — match it by prefix (CLAUDE.md §25)`,
          );
        }
      }
    };

    if (fs.existsSync(APP)) walkRoutes(APP);
  }

  // The other half of the same concern: with automatic reporting left on,
  // Android keeps reporting its single Activity ALONGSIDE the names above, and
  // the console shows both. The flag reaches the artifact late — a build-phase
  // script writes `FirebaseAutomaticScreenReportingEnabled` into the iOS plist,
  // and a manifest placeholder writes the meta-data into Android's merged
  // manifest — so neither is visible after `expo prebuild`. What IS checkable
  // here is that the switch has not quietly gone missing from the config.
  {
    const FIREBASE_JSON = 'firebase.json';
    const KEY = 'google_analytics_automatic_screen_reporting_enabled';
    const config = JSON.parse(fs.readFileSync(path.join(ROOT, FIREBASE_JSON), 'utf8'));
    if (config['react-native']?.[KEY] !== false) {
      errors.push(
        `${FIREBASE_JSON}: ${KEY} must be false — otherwise Android reports its Activity next to the real screen names (CLAUDE.md §25)`,
      );
    }
  }
}

// --- AB: a screen that describes itself must also read itself (CLAUDE.md §24)
// A user sitting in the draft editor asked for the draft to be read out. The
// screen registered a screen LINE — eight rows, then a count, because that line
// rides inside every tool result — and nothing else, so `readScreen` had only
// the route to fall back on. The model, given no content, explained the absence
// instead: "you are on the list screen, open the draft", then "I can read it
// once it is saved", then "the save button is probably further down".
//
// The two describers are a pair. A screen that knows enough about itself to put
// a line in every tool result knows enough to be read aloud, and the reading is
// the accessibility path — it is what someone who cannot see the screen gets.
// Asked per file, because both registrations have always sat in the same one:
// the page's assistant hook, or the route component.
{
  const CONTENT = /useAssistantScreenContent\(/;
  const READING = /useAssistantScreenReading\(/;
  // The hook definitions themselves, which name the call without making it.
  const DEFINITIONS = /use-assistant-screen-(content|reading)\.ts$/;

  for (const file of files) {
    if (isTest(file) || DEFINITIONS.test(file)) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    if (!CONTENT.test(src) || READING.test(src)) continue;
    errors.push(
      `${file}: registers a screen line but no reading — add useAssistantScreenReading so \`readScreen\` can say what is on this screen instead of falling back to the route (CLAUDE.md §24)`,
    );
  }
}

// --- AC: a bottom-pinned input must read the keyboard (CLAUDE.md §24) -------
// The assistant's typing sheet was `position: absolute` at `bottom: 0`, sized
// from the whole screen, and nothing in the app read the keyboard at all — so
// raising it buried the conversation AND the box being typed into. On a phone
// the keyboard is about half the screen.
//
// Why this shape and no wider: a page-level `KeyboardAvoider` fixes a form,
// because a form is INSIDE a layout box something can pad. An overlay pinned
// to the bottom edge is not — the assistant is mounted at the root, over
// whatever screen it is driving — so the only thing that moves it is the
// keyboard's measured height. Asking about `position: absolute` alone was far
// too broad (an eye icon in a password field matched); the pin to the bottom
// edge is what names the defect.
{
  const PINNED_TO_BOTTOM = /bottom:\s*(?:Numbers\.zero|0)\b/;
  const ABSOLUTE = /position:\s*'absolute'/;
  const TAKES_TYPING = /\bTextInput\b|\bAutoGrowTextInput\b/;
  const READS_KEYBOARD = /KeyboardAvoider|useKeyboardHeight|useKeyboardVisible/;

  for (const file of files) {
    if (isTest(file) || !file.endsWith('.tsx')) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    if (!ABSOLUTE.test(src) || !PINNED_TO_BOTTOM.test(src)) continue;
    if (!TAKES_TYPING.test(src) || READS_KEYBOARD.test(src)) continue;
    errors.push(
      `${file}: an overlay pinned to the bottom edge takes typing but never reads the keyboard — it will sit UNDER it; move it by useKeyboardHeight, or wrap the content in KeyboardAvoider if it has a layout box to pad (CLAUDE.md §24)`,
    );
  }
}

// --- AF: `expo-router/head` is a web-only import (CLAUDE.md §24) ------------
// It looks like a title tag and is not one. On iOS `expo-router/head`
// registers an `NSUserActivity` for Handoff, and with no `origin` in the Expo
// config its `throwOrAlert` calls `alert()` — in a RELEASE build, where it
// prefers a dialog to a crash. The App Store build opened "Expo Head: Add the
// handoff origin…" over onboarding, again over login, and again on every
// screen, because the root layout mounts the title on all of them.
//
// Configuring `origin` would silence it by switching Handoff ON: every screen,
// the draft editor and settings included, would advertise a recipely.net URL
// to iOS. So the import stays on the web side of a platform pair, where a
// title is the thing it actually does.
{
  const HEAD_IMPORT = /from\s+'expo-router\/head'|require\(\s*'expo-router\/head'\s*\)/;

  for (const file of files) {
    if (isTest(file)) continue;
    if (file.endsWith('.web.tsx') || file.endsWith('.web.ts')) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    if (!HEAD_IMPORT.test(src)) continue;
    errors.push(
      `${file}: imports expo-router/head outside a .web file — on iOS it registers a Handoff activity and alerts in release builds when no origin is set (CLAUDE.md §24)`,
    );
  }
}

// --- AM: an inline comment is one line (CLAUDE.md §3) ------------------------
// Multi-line `//` blocks inside function bodies had grown into incident
// narratives (1853 lines in 257 files) that buried the code. The rule: one
// short line where a reader would otherwise break; anything longer goes in the
// unit's head doc block, the incident in docs/regressions.md.
{
  const DIRECTIVE = /^\s*\/\/\s*eslint-/;
  const INDENTED_LINE_COMMENT = /^[ \t]+\/\//;
  for (const file of files) {
    if (isTest(file) || /\/__(fixtures|mocks)__\//.test(file) || file.includes(path.join('i18n', 'locales'))) continue;
    const lines = fs.readFileSync(path.join(SRC, file), 'utf8').split('\n');
    for (let i = 1; i < lines.length; i += 1) {
      const isComment = (l) => INDENTED_LINE_COMMENT.test(l) && !DIRECTIVE.test(l);
      if (isComment(lines[i]) && isComment(lines[i - 1])) {
        errors.push(`${file}:${i}: multi-line inline comment — keep it to one line; longer rationale goes in the head doc block (CLAUDE.md §3)`);
        break;
      }
    }
  }
}

// --- AS: no bare router.back() in a routed page (CLAUDE.md §24) -------------
// A page opened cold — a shared link, a push tap, a search result, an OS
// intent — IS the whole stack, and `router.back()` there does nothing on iOS
// and the web and closes the app on Android. Recipe detail, notifications,
// settings, edit profile and the auth forms all dead-ended that way. A back
// under app/ goes through `useGoBackOrHome(fallback)`, or asks `canGoBack()`
// on the same line or the two lines above it.
{
  const BACK = /\brouter\.back\(\)/;
  const GUARD = /canGoBack\(\)/;
  for (const file of files) {
    if (isTest(file) || !file.startsWith(path.join('presentation', 'app') + path.sep)) continue;
    const lines = fs.readFileSync(path.join(SRC, file), 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (!BACK.test(line) || /^\s*(\/\/|\*)/.test(line)) return;
      const window = lines.slice(Math.max(0, i - 2), i + 1).join('\n');
      if (GUARD.test(window)) return;
      errors.push(`${file}:${i + 1}: bare router.back() — a cold-started page has no back; use useGoBackOrHome(fallback) (CLAUDE.md §24)`);
    });
  }
}

// --- AU: no Intl API the phones' engine lacks (CLAUDE.md §24) --------------
// Hermes ships Intl.Collator, DateTimeFormat and NumberFormat — nothing else.
// `new Intl.PluralRules` passed every gate (browsers and Jest's Node have it)
// and v1.4.0 opened on the crash screen on iOS and Android. Plural categories
// come from `pluralCategory` in presentation/i18n.
{
  const MISSING = /\bIntl\.(PluralRules|RelativeTimeFormat|ListFormat|Segmenter|DisplayNames|Locale|DurationFormat)\b/;
  for (const file of files) {
    if (isTest(file)) continue;
    const lines = fs.readFileSync(path.join(SRC, file), 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (!MISSING.test(line) || /^\s*(\/\/|\*)/.test(line)) return;
      errors.push(`${file}:${i + 1}: ${line.match(MISSING)[0]} does not exist on Hermes (iOS/Android) — it throws in the native builds only (check:structure rule AU)`);
    });
  }
}

// --- AN: the web app is served with its security headers -----------------
// firebase.json shipped with no security header at all: the site could be
// framed (clickjacking), MIME-sniffed, and leaked full referrers. Every
// hosting target must set these on `**`. The CSP's script-src is hash-based for
// inline scripts (scripts/assert-csp-inline-scripts.mjs keeps the hashes true).
{
  // AdSense loads scripts AND frames from each of these; the CSP blocked the ad-quality frame
  // (ep2.adtrafficquality.google) and the unit served unverified, so both directives must allow every one.
  const ADSENSE_HOSTS = ['*.googlesyndication.com', '*.doubleclick.net', '*.adtrafficquality.google', '*.google.com'];
  // The web Games player frames each game from its own Cloudflare Pages origin (from the server's catalogue).
  const GAME_FRAME_HOST = '*.pages.dev';
  const directiveAllows = (csp, directive, host) =>
    (csp.split(';').map((d) => d.trim()).find((d) => d.startsWith(`${directive} `)) ?? '').split(' ').includes(`https://${host}`);
  // Value checks, not just presence: 'ALLOWALL' must not pass for 'X-Frame-Options'.
  // SAMEORIGIN / 'self' (not DENY / 'none'): Firebase Auth frames /__/auth/iframe from our own host.
  const REQUIRED = {
    'X-Content-Type-Options': (v) => v === 'nosniff',
    'X-Frame-Options': (v) => v === 'SAMEORIGIN' || v === 'DENY',
    'Content-Security-Policy': (v) =>
      /frame-ancestors '(self|none)'/.test(v) &&
      /default-src 'self'/.test(v) &&
      /object-src 'none'/.test(v) &&
      /script-src [^;]*'sha256-/.test(v) &&
      !/script-src [^;]*'unsafe-(inline|eval)'/.test(v) &&
      ADSENSE_HOSTS.every((host) => directiveAllows(v, 'script-src', host) && directiveAllows(v, 'frame-src', host)) &&
      directiveAllows(v, 'frame-src', GAME_FRAME_HOST),
    'Referrer-Policy': (v) => /^(strict-origin-when-cross-origin|no-referrer|same-origin|strict-origin)$/.test(v),
    'Permissions-Policy': (v) => /geolocation=\(\)/.test(v),
    'Cross-Origin-Opener-Policy': (v) => /^same-origin(-allow-popups)?$/.test(v),
    'Strict-Transport-Security': (v) => /max-age=\d{7,}/.test(v),
  };
  // Every path except Firebase's reserved /__/ (its auth handler runs a per-request inline script our CSP cannot hash).
  const SITE_EXCEPT_RESERVED = '^/([^_].*|_[^_].*|_)?$';
  const firebaseText = fs.readFileSync(path.join(ROOT, 'firebase.json'), 'utf8');
  // RNFirebase's iOS build phase pastes firebase.json into a single-quoted Ruby string: one raw ' fails every iOS build.
  if (firebaseText.includes("'")) {
    errors.push("firebase.json: a raw apostrophe breaks the RNFirebase iOS build script — write it as \\u0027 (the CSP's 'self' etc.)");
  }
  const firebase = JSON.parse(firebaseText);
  const targets = Array.isArray(firebase.hosting) ? firebase.hosting : [firebase.hosting];
  for (const target of targets) {
    if ((target.headers ?? []).some((h) => h.source === '**' && h.headers.some((x) => x.key === 'Content-Security-Policy'))) {
      errors.push(`firebase.json (${target.target}): the CSP is on "**", which also reaches /__/auth/ and blocks Firebase sign-in — use "regex": "${SITE_EXCEPT_RESERVED}"`);
    }
    const sent = new Map(
      (target.headers ?? [])
        .filter((h) => h.regex === SITE_EXCEPT_RESERVED)
        .flatMap((h) => h.headers.map((x) => [x.key, x.value])),
    );
    const missing = Object.entries(REQUIRED)
      .filter(([key, ok]) => !sent.has(key) || !ok(sent.get(key)))
      .map(([key]) => key);
    if (missing.length > 0) {
      errors.push(`firebase.json (${target.target}): missing or weak security header(s) on every page (regex ${SITE_EXCEPT_RESERVED}) — ${missing.join(', ')}`);
    }
  }
}

// --- AG: nothing speaks to the user through the global `alert` (§24) -------
// The user's rule, after an App Store build stacked "Expo Head: Add the handoff
// origin to the Expo Config" over onboarding and login: a person using the app
// must never be shown a message written for us. A dependency reached them
// through the global `alert`, which is now neutralised in release builds
// (`silenceDeveloperAlerts`) and reported to Crashlytics instead.
//
// This keeps OUR side of it: everything a user is meant to read goes through
// `Alert.alert` with copy from `t()`, or through the shared sheets and dialogs.
// A bare `alert(` is a developer talking to themselves in front of a customer.
{
  // `alert(` but not `Alert.alert(`, `.alert(` or `window.alert(` — the dotted
  // forms are the app's own dialog, or the very thing being replaced.
  const BARE_ALERT = /(?<![.\w])alert\s*\(/;
  const SILENCER = path.join('infrastructure', 'diagnostics', 'silence-developer-alerts.ts');

  for (const file of files) {
    if (isTest(file) || file === SILENCER) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    if (!BARE_ALERT.test(code)) continue;
    errors.push(
      `${file}: calls the global alert() — user-facing words go through Alert.alert with t() copy or a shared sheet; a bare alert is a developer's dialog (CLAUDE.md §24)`,
    );
  }
}

// --- AI: a vocabulary is labelled through t(), not an English map (§11) -----
// The recipe editor's difficulty toggle read "Easy / Medium / Hard" on a
// Turkish screen, and Save wrote the same English word into `tags`, which the
// detail then printed beside the localised difficulty. Both came from a
// `Record<Difficulty, string>` whose values were English words typed in.
//
// Matches an enum-keyed entry whose value is a capitalised word or phrase —
// display copy. Icon names ('bookmark-outline') and catalogue keys
// ('aiCooldown') are lowercase and pass. Language names are endonyms: each
// language is named in itself on every locale, which is the point.
{
  const ENDONYMS = path.join('presentation', 'base', 'widgets', 'settings', 'language-names.ts');
  const ENGLISH_LABEL = /\[[A-Z][A-Za-z]+\.[A-Za-z]+\]\s*:\s*(['"])([A-Z][a-z]+(?: [A-Za-z]+)*)\1/g;
  for (const file of files) {
    if (isTest(file) || !file.startsWith('presentation') || file.includes(`${path.sep}i18n${path.sep}`) || file === ENDONYMS) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    for (const m of src.matchAll(ENGLISH_LABEL)) {
      errors.push(`${file}: maps a vocabulary value to the English word "${m[2]}" — label it through t() (CLAUDE.md §11)`);
    }
  }
}

// --- AQ: a failure state says how bad it is (CLAUDE.md §24) ----------------
// `ErrorState` defaults to the red danger surface. Automations and the shopping
// list rendered an offline failure in red while every other screen showed it
// amber, and the empty shopping list wore the danger disc. A state built from a
// Failure (`failureIcon(...)`) must pass `severity=` (usually `failureSeverity`).
{
  const FAILURE_STATE = /<ErrorState\b[^>]*?failureIcon\([^>]*?\/>/gs;
  for (const file of files) {
    if (isTest(file) || !file.endsWith('.tsx')) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    for (const m of src.matchAll(FAILURE_STATE)) {
      if (m[0].includes('severity=')) continue;
      const line = src.slice(0, m.index).split('\n').length;
      errors.push(`${file}:${line}: an ErrorState built from a Failure has no severity= — pass failureSeverity(failure) (CLAUDE.md §24)`);
    }
  }
}

// --- AR: an assistant handler's title is a name, not a sentence (§11, §24) --
// The transcript chip shows a handler's `title`. The diary handlers wrote English
// sentences there ("water 7/8 glasses on …"), so a Turkish user read English on
// the chip. Sentences for the model go on `summary`, which is never shown; a
// `title` is a value that already exists (a recipe's name). Any file building an
// action result is scanned, and the whole `title:` expression is read, so a
// literal inside a ternary or a `.join(` of a list is caught too.
{
  const HANDLER = /AssistantActionResultType|useAssistantAction\s*\(/;
  const TITLE = /\btitle:\s*/g;
  const OPEN = '([{';
  const CLOSE = ')]}';
  const expressionAt = (src, start) => {
    let depth = 0;
    for (let i = start; i < src.length; i += 1) {
      const ch = src[i];
      if (OPEN.includes(ch)) depth += 1;
      else if (CLOSE.includes(ch)) {
        if (depth === 0) return src.slice(start, i);
        depth -= 1;
      } else if ((ch === ',' || ch === ';') && depth === 0) return src.slice(start, i);
    }
    return src.slice(start);
  };
  for (const file of files) {
    if (isTest(file) || !file.startsWith('presentation')) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    if (!HANDLER.test(src)) continue;
    for (const m of src.matchAll(TITLE)) {
      const expr = expressionAt(src, m.index + m[0].length);
      if (!/[`'"]|\.join\(/.test(expr)) continue;
      const line = src.slice(0, m.index).split('\n').length;
      errors.push(`${file}:${line}: an assistant handler builds text on \`title\` — the chip shows it untranslated; put the sentence on \`summary\` (CLAUDE.md §11, §24)`);
    }
  }
}

// --- AE: the assistant registers by FOCUS, never by mount (CLAUDE.md §24) ---
// Reported from production: the assistant refused to create a recipe, insisting
// an open draft would be lost. There was no draft on screen, `readScreen`
// answered with the feed, and asked to delete the draft it could not find one.
// The create screen was still MOUNTED under the feed — expo-router keeps the
// screen below a push, and every visited tab — and it deliberately shadows
// `generateRecipe` while its editor is open. Scoped to mount, that shadow spoke
// for the whole app from a screen nobody was looking at.
//
// The three hooks in `base/hooks/assistant/` now scope every registration to
// `useIsScreenFocused`. This keeps that the only way in: a screen that reaches
// for the registry directly gets mount scoping back, and the next report reads
// exactly like this one.
{
  const REGISTERS = /assistantActionRegistry\s*\.\s*register\w*\s*\(/;
  const HOME = path.join('presentation', 'base', 'hooks', 'assistant');

  for (const file of files) {
    if (isTest(file) || file.startsWith(HOME)) continue;
    const src = fs.readFileSync(path.join(SRC, file), 'utf8');
    if (!REGISTERS.test(src)) continue;
    errors.push(
      `${file}: registers with the assistant directly — use useAssistantAction / useAssistantScreenContent / useAssistantScreenReading, which register only while the screen is focused; mounted is not visible (CLAUDE.md §24)`,
    );
  }
}

// --- AP: no annotation twice on one Kotlin declaration (CLAUDE.md §24) -----
// `@Volatile` stacked twice on one field shipped green: JS gates never compile
// the native modules, and kotlinc rejects a repeated non-repeatable annotation,
// so every Android build failed. This catches that class without a JVM.
{
  const MODULES = path.join(ROOT, 'modules');
  const ANNOTATION = /@([A-Za-z_][\w.]*)(?:\([^)]*\))?/g;
  const ANNOTATIONS_ONLY = /^\s*(?:@[A-Za-z_][\w.]*(?:\([^)]*\))?\s*)+$/;
  const walkKotlin = (dir, out) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === 'build') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walkKotlin(full, out);
      else if (entry.name.endsWith('.kt')) out.push(full);
    }
    return out;
  };
  for (const full of fs.existsSync(MODULES) ? walkKotlin(MODULES, []) : []) {
    const rel = path.relative(ROOT, full);
    let pending = [];
    fs.readFileSync(full, 'utf8').split('\n').forEach((line, i) => {
      const leading = line.match(/^\s*((?:@[A-Za-z_][\w.]*(?:\([^)]*\))?\s*)*)/)[1];
      const names = [...leading.matchAll(ANNOTATION)].map((m) => m[1]);
      const all = [...pending, ...names];
      const repeated = all.find((name, k) => all.indexOf(name) !== k);
      if (repeated) {
        errors.push(`${rel}:${i + 1}: @${repeated} is applied twice to one declaration — kotlinc rejects it and the Android build fails (CLAUDE.md §24)`);
      }
      pending = ANNOTATIONS_ONLY.test(line) ? all : [];
    });
  }
}

// --- AD: a library package knows nothing of the app (CLAUDE.md §27) ---------
// `packages/*` is the assistant library, written for any app to install. The
// first extraction still carried this app's wire contract — a single tool named
// `runAction` with an `action` word — as if every consumer declared the same
// one. What is app-specific stays in the app's adapter; this keeps it there.
// Asked of every file in a package, tests included, because a test is the
// first example a reader of the library copies.
{
  const PACKAGES = path.join(ROOT, 'packages');
  // Every way a module names another: `from`, a side-effect `import`, `import()`,
  // `require()` and `jest.mock()` — in either quote style.
  const SPECIFIER = String.raw`(?:\bfrom\s+|^\s*import\s+|\bimport\s*\(\s*|\brequire\s*\(\s*|\bjest\.mock\s*\(\s*)['"]`;
  const APP_IMPORT = new RegExp(`${SPECIFIER}(?:@(?:core|domain|application|infrastructure|presentation|assets)\/|@\/)`, 'm');
  const RELATIVE_IMPORT = new RegExp(`${SPECIFIER}(\.{1,2}\/[^'"]*)['"]`, 'gm');
  const APP_WORDS = [/recipely/i, /\brunAction\b/, /\brecipes?\b/i];
  const TEXT = /\.(?:[cm]?[jt]sx?|json|md|swift|kt|java|m|mm|h|podspec|gradle|ya?ml)$|^(?:README|LICENSE)$/;

  const walkPackage = (dir, out) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walkPackage(full, out);
      else if (TEXT.test(entry.name)) out.push(full);
    }
    return out;
  };

  const packageDirs = fs.existsSync(PACKAGES)
    ? fs.readdirSync(PACKAGES, { withFileTypes: true }).filter((d) => d.isDirectory())
    : [];
  for (const pkg of packageDirs) {
    const pkgRoot = path.join(PACKAGES, pkg.name);
    for (const full of walkPackage(pkgRoot, [])) {
      const rel = path.relative(ROOT, full);
      const src = fs.readFileSync(full, 'utf8');
      if (APP_IMPORT.test(src)) {
        errors.push(`${rel}: a library package imports from the app — packages depend only on each other and on npm (CLAUDE.md §27)`);
      }
      for (const [, spec] of src.matchAll(RELATIVE_IMPORT)) {
        if (!path.resolve(path.dirname(full), spec).startsWith(pkgRoot + path.sep)) {
          errors.push(`${rel}: '${spec}' reaches outside its package — import another package by its name (CLAUDE.md §27)`);
        }
      }
      const word = APP_WORDS.find((w) => w.test(src));
      if (word) {
        errors.push(`${rel}: names this app (${word}) — the library is for any app; app-specific mapping lives in the app's adapter (CLAUDE.md §27)`);
      }
    }
  }
}

if (errors.length) {
  console.error(`check:structure — ${errors.length} violation(s):\n`);
  for (const e of [...new Set(errors)].sort()) console.error('  ' + e);
  process.exit(1);
}
console.log('check:structure — OK');
