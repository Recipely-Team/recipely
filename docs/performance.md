# Performance — official guidance, how Recipely measures against it, and how to measure

Notes taken 2026-12-02 from the React Native and React docs, checked against this
app and measured on a slow-phone stand-in. CLAUDE.md rule 29 holds the gates; this
file holds the reasons and the method.

## How to measure (do this before and after any performance change)

- **Release builds only.** Dev mode is far slower on the JS thread and proves nothing.
  `cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a "-Dorg.gradle.jvmargs=-Xmx6g"`
  (the default 2 GB Gradle heap thrashes while an emulator is running).
- **Slow-phone stand-in:** the `Pixel_3` AVD started with `-cores 2 -memory 2048`.
- **What an emulator can and cannot tell you.**
  - CPU time per thread is real (`/proc/<pid>/task/*/stat`, fields 14+15).
  - Frame *counts* are real (`dumpsys gfxinfo <pkg>` → "Total frames rendered").
  - Frame *timings* and jank % are NOT: the emulated GPU times out (GPU frames of
    4.95 s, "Slow issue draw commands" leading). Judge smoothness on a real phone.
- **The idle test.** Leave a screen untouched for 10 s, reset gfxinfo first. A screen
  that renders any frames while nothing changes is running an animation that never
  ends. Every screen should read **0 frames, ~1 % of a core**.
- **Threads that matter:** `om.recipely.app` (main/UI), `RenderThread` (drawing),
  `mqt_v_js` (JavaScript). The RN profiling guide: JS busy across frames → JS
  problem; UI/RenderThread busy → native views or GPU. Systrace is gone; use Android
  Studio's System Trace (Perfetto) for a deeper look.

## Measured 2026-12-02 (release build, 2 cores / 2 GB)

| What | Result |
|---|---|
| Idle, signed in, any tab — **before** the assistant-button fix | 31–34 % of a core, ~390 frames per 10 s |
| Idle, signed in, any tab — **after** | 1.1–2.2 % of a core, **0 frames** |
| Recipe page idle / assistant panel idle | ~1 % / 0 frames |
| Feed: 10 hard flings | UI 430 ms, RenderThread 490 ms, JS **160 ms** CPU — light |
| Recipe page: 6 flings | UI 170 ms, RenderThread 380 ms, JS 90 ms |
| Cold start (`am start -W` TotalTime) | 1.0–1.5 s; JS thread ~0.8 s CPU to a settled feed |
| Memory after start (PSS) | ~255–285 MB: native heap ~80 MB (decoded photos, renderer), JS heap ~64 MB, code ~60 MB |

## After the Expo SDK 58 upgrade (same emulator, signed in)

| What | SDK 57 | SDK 58 |
|---|---|---|
| Log lines in one cold start | ~296,000 (Reanimated `synchronouslyUpdateUIProps failed`, 2,626×) | **403** (0 failures) |
| Idle, any tab | 1–2 % of a core, 0 frames | 1 % of a core, 0 frames |
| Cold start (`TotalTime`, compiled) | 1.2–1.5 s | 1.7–1.9 s |
| JS thread to a settled feed | ~0.8 s | ~1.0 s |
| Memory (PSS) | ~255–285 MB | ~255–285 MB |

The first frame is a little later on React Native 0.88; in exchange the main thread no longer
spends seconds writing stack traces whenever an animated view leaves the screen.

## App size (release APK, arm64, SDK 58)

31.0 MB download. Uncompressed: native libraries 36 MB, Java/Kotlin 17 MB, JS bytecode 8.5 MB,
resources 3.5 MB. Native libraries are stripped, R8 minify and resource shrinking are on, every
npm dependency is used (knip `--include dependencies`; the plugin / ESLint hits are false
positives). The largest optional pieces are features: in-app purchases (`libNitroIap`, 5.7 MB)
and the assistant's audio engine (`react-native-audio-api`, 2.8 MB).

## The guidance, point by point

| Official recommendation | Source | Recipely |
|---|---|---|
| Measure in release, not dev | RN Performance, Profiling | Method above. |
| No `console.*` in release (it blocks the JS thread; strip it with `babel-plugin-transform-remove-console`) | RN Performance | App code: every call is behind `__DEV__` (rule 22 / rule K). Libraries are not stripped, but the JS thread measured idle (≤ 0.5 %), so there is no evidence of a logging cost. Not added. |
| `Animated` with `useNativeDriver: true`; animate `transform`, not width/height | RN Performance | 5 JS-driven animations, each documented (rule 29). No width/height animation found. |
| **Never let an animation run without end on a screen that stays up** | (finding) | The assistant button looped ring + chef on every screen: fixed (rests after 3 pulses, in every status). Other loops (skeleton, import ring, generating, scan sweep, onboarding, alarm) live on screens that are transient by nature. |
| `renderToHardwareTextureAndroid` only while a view moves; never `needsOffscreenAlphaCompositing` | RN Performance | Not used. |
| Lists: bounded `windowSize` / `maxToRenderPerBatch` / `initialNumToRender`, `keyExtractor`, light items, small images, `getItemLayout` for fixed heights | RN FlatList guide | Feed is FlashList with a worklet scroll handler; every FlatList bounds its window from `ListConstants` (rules R, AY); stable keys (rule 9). `getItemLayout` only where heights are fixed — most rows hold text that grows with font size (rule 6b). |
| Inline `renderItem` is a re-render source | RN FlatList guide | The React Compiler memoizes inline callbacks; 10 inline ones remain, harmless under the compiler. |
| `removeClippedSubviews` | RN FlatList guide | Deliberately `false` everywhere: it crashed the app under Fabric (rule 6c). The guide itself says it saves little memory. |
| Cached, right-sized images | RN FlatList guide | `expo-image` with `cachePolicy="memory-disk"` and `recyclingKey`. Cards still download the **original** photo — the backend has no thumbnail size. Biggest remaining memory lever (backend work). |
| Hermes | RN JS loading | On (`hermesEnabled=true`). |
| Lazy module evaluation (`inlineRequires` / `lazyImports`) | RN JS loading | Expo leaves both off. **Tried `lazyImports: true` and measured: no gain** (JS start-up CPU and memory unchanged) — Expo Router requires every route file to build its tree, so most code runs anyway. Reverted. |
| Load only the needed language | (finding) | Tried building only the user's catalogue on phones: no measurable gain (Hermes keeps them as bytecode). Reverted. The web already loads on demand. |
| React Compiler instead of hand `memo` / `useMemo` / `useCallback` | React Compiler intro, `memo` | Compiler on (`experiments.reactCompiler`), gated by `assert-react-compiler.mjs`; existing memoization kept as the docs advise. |
| No state derived through Effects; no Effect chains; `useSyncExternalStore` for outside stores | You Might Not Need an Effect | Enforced by eslint `react-hooks/*` and rule 8. |
| `useDeferredValue` / `useTransition` for slow re-renders on each keystroke or tab switch | React reference | Not used. Search queries the backend per page, so typing re-renders little. Use them when a measured screen needs it, not before. |
| Store subscriptions select one primitive | (rule 29) | The assistant's audio level redraws only the orb and the wave (`assistant-level-renders.test.tsx`); every assistant selector is a primitive. "Read me this page" runs only when asked. |

## Next levers, by expected size

1. **Thumbnails for feed cards** (backend): cards decode full-size photos; a sized
   variant cuts download, decode CPU and the ~80 MB native heap.
2. **Real-phone smoothness check** on a cheap Android phone over USB — the emulator
   cannot judge jank.
3. A live voice session on a real phone (audio + orb), measured per thread.

## Web: one file per page (2026-12-17)

The web app was one 6.3 MB script (1.63 MB gzip). The web export now writes one file per page, and
the browser fetches each when it is opened. Measured with Chromium on a 1.6 Mbit/s line and a CPU
slowed four times, against local exports:

| Page | JavaScript (gzip) | Page loaded |
|---|---|---|
| One file, any page | 1,639 KB | 12.8 s |
| Recipes | 1,188 KB | 10.3 s |
| Sign in | 1,150 KB | 10.2 s |
| A recipe | 1,230 KB | 10.6 s |

- `asyncRoutes` alone did nothing: our own route context has to ask for lazy loading with a literal, so
  the browser gets `route-context-lazy.js`. The server half of the export still needs every page at once.
- `app.config.ts` and `metro.config.js` both look for `expo export --platform web`. `app.json`, **the npm
  scripts in `package.json`** and any file `app.config.ts` imports are part of the native fingerprint:
  changing one cuts installed apps off from over-the-air fixes until the next
  store release.
- Once the page has loaded, the app has the browser fetch the other pages (`prefetch-pages.web.ts`), so
  an open tab keeps working offline and across a deploy. As plain tags in the HTML they cost the whole gain.
- A page file that is gone reloads the tab once (`reload-for-missing-page.web.ts`).
- What is left is shared: `__common` 479 KB, the root layout 286 KB and the entry 369 KB, gzip.
