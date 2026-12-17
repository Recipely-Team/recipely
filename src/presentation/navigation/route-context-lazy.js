/**
 * `route-context.js` for the browser's production bundle: each page is its own
 * file, fetched when it is opened, so a first visit stops downloading the whole
 * app. metro.config.js picks it for `expo export --platform web`.
 *
 * Only the last argument differs, and it has to be written out: Metro needs a
 * literal, and `EXPO_ROUTER_IMPORT_MODE` is not filled in for this file. The
 * two patterns are held equal by `route-context.test.ts`.
 */
export const ctx = require.context(
  '../app',
  true,
  /^\.\/(?!(?:.*\+api|\+middleware|\+html)\.[tj]sx?$)(?:.*\/)?(?:index|_layout|_sitemap|\+[\w-]+|\[[^/\]]+\])(?:\.(?:android|ios|native|web))?\.[tj]sx?$/,
  'lazy'
);
