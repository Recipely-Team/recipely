/** The inert links `scripts/write-page-links.mjs` writes into every page, one per other page's file. */
const PAGE_LINKS = 'link[rel="recipely-page"]';
const PREFETCH = 'prefetch';
/** How long after `load` the other pages wait: the opened page still fetches its own page file, data and images then. */
const PREFETCH_DELAY_MS = 5000;

interface DataSaver {
  readonly connection?: { readonly saveData?: boolean };
}

/**
 * Has the browser fetch the app's other pages, once this one is done.
 *
 * @remarks
 * - **Why.** The first visit downloads one page. Without this an open tab would
 *   need the connection, and the deploy it came from, at each first click.
 * - **Why not plain prefetch links in the HTML.** The browser starts those
 *   before the page has loaded, and on a slow line they took back the whole gain.
 * - **Not at `load` either.** `load` fires once the shell's scripts are in,
 *   before the opened page's own file, its data and its images: ~600 KB of
 *   other pages then shared the line with them (Lighthouse mobile, 2026-12-22).
 *   They start {@link PREFETCH_DELAY_MS} after `load`.
 * - **Nothing runs**: a prefetched file only waits in the browser's cache.
 * - **A reader who saves data** fetches a page when they open it.
 */
export const prefetchPages = (): void => {
  if ((navigator as DataSaver).connection?.saveData === true) return;
  const start = (): void => {
    setTimeout(() => {
      document.querySelectorAll<HTMLLinkElement>(PAGE_LINKS).forEach((link) => {
        link.rel = PREFETCH;
      });
    }, PREFETCH_DELAY_MS);
  };
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
};
