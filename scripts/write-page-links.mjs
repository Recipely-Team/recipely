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
 * - **Called by `prune-web-export.mjs`**, the first step after the export, so
 *   the recipe pages copied from these shells carry the links too.
 */
import fs from 'node:fs';
import path from 'node:path';
import { appPages } from './app-page-scripts.mjs';

export const writePageLinks = (dist) => {
  const pages = appPages(dist);
  const all = [...new Set(pages.flatMap((page) => page.scripts))].sort();
  for (const { file, html, scripts } of pages) {
    const links = all
      .filter((src) => !scripts.includes(src))
      .map((src) => `<link rel="recipely-page" as="script" href="${src}">`)
      .join('');
    fs.writeFileSync(path.join(dist, file), html.replace('</head>', () => `${links}</head>`));
  }
  return pages.length;
};
