/**
 * Tells each web page which files the app's other pages are in.
 *
 * @remarks
 * - **Why.** Each page is its own file (`route-context-lazy.js`), so the first
 *   visit downloads less. Without this, an open tab would need the connection,
 *   and the same deploy, at every first click on a page.
 * - **How.** Inert `<link rel="recipely-page">` tags, which the app turns into
 *   prefetches after the page has loaded (`prefetch-pages.web.ts`). Real
 *   prefetch tags started too early and undid the gain on a slow line.
 * - **Languages are left out**: a reader needs one, and the app asks for it.
 * - **`/` preloads `/recipes`.** On the web the root page only redirects to the
 *   recipe list (`app/index.tsx`), so its file was fetched after the whole
 *   shell had run — a second wait before the first screen. `/` names it as a
 *   real `preload`, fetched beside the shell. The redirect's target is listed
 *   in {@link REDIRECT_TARGETS}; the build fails if that page is missing.
 * - **Called by `prune-web-export.mjs`**, the first step after the export, so
 *   the recipe pages copied from these shells carry the links too.
 */
import fs from 'node:fs';
import path from 'node:path';
import { appPages } from './app-page-scripts.mjs';

/** A page that only redirects on the web → the exported page it lands on. */
const REDIRECT_TARGETS = { 'index.html': path.join('recipes', 'index.html') };

export const writePageLinks = (dist) => {
  const pages = appPages(dist);
  const all = [...new Set(pages.flatMap((page) => page.scripts))].sort();
  const scriptsOf = (file) => pages.find((page) => page.file === file)?.scripts;
  for (const { file, html, scripts } of pages) {
    const target = REDIRECT_TARGETS[file];
    const landing = target === undefined ? [] : scriptsOf(target);
    if (landing === undefined) throw new Error(`write-page-links: ${file} redirects to ${target}, which the export no longer has`);
    const links = all
      .filter((src) => !scripts.includes(src))
      .map((src) => `<link rel="${landing.includes(src) ? 'preload' : 'recipely-page'}" as="script" href="${src}">`)
      .join('');
    fs.writeFileSync(path.join(dist, file), html.replace('</head>', () => `${links}</head>`));
  }
  return pages.length;
};
