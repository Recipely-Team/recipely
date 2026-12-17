/** The inert links `scripts/write-page-links.mjs` writes into every page, one per other page's file. */
const PAGE_LINKS = 'link[rel="recipely-page"]';
const PREFETCH = 'prefetch';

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
 * - **Nothing runs**: a prefetched file only waits in the browser's cache.
 * - **A reader who saves data** fetches a page when they open it.
 */
export const prefetchPages = (): void => {
  if ((navigator as DataSaver).connection?.saveData === true) return;
  const start = (): void => {
    document.querySelectorAll<HTMLLinkElement>(PAGE_LINKS).forEach((link) => {
      link.rel = PREFETCH;
    });
  };
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
};
