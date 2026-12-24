/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('expo-router/html', () => ({
  ScrollViewStyleReset: (): React.JSX.Element => <style id="reset" />,
  useServerDocumentContext: () => ({ headNodes: [<meta key="h" name="from-document" content="head" />], bodyNodes: [<script key="b" id="bundle" />] }),
}));

import { renderToStaticMarkup } from 'react-dom/server';
import { PROD_WEB_APP_BASE_URL } from '@infrastructure/constants/api/api-hosts';
import { SiteMetadata } from '@presentation/base/constants/site-metadata';
import { RootHtml } from '@presentation/app/+html';

const html = (): string => renderToStaticMarkup(<RootHtml><main id="app-root">App</main></RootHtml>);

describe('RootHtml — the static shell of every exported page', () => {
  it('gives search engines and link previews a title, description and canonical address', () => {
    const markup = html();

    expect(markup).toContain(`<title>${SiteMetadata.title.replace('&', '&amp;')}</title>`);
    expect(markup).toContain(`<link rel="canonical" href="${PROD_WEB_APP_BASE_URL}"/>`);
    expect(markup).toContain(`property="og:image" content="${PROD_WEB_APP_BASE_URL}/og-image.png"`);
    expect(markup).toContain('name="twitter:card" content="summary_large_image"');
  });

  it('places the app inside the body, then the bundle nodes the document context hands over', () => {
    const markup = html();

    expect(markup.indexOf('id="app-root"')).toBeGreaterThan(markup.indexOf('<body>'));
    expect(markup.indexOf('id="bundle"')).toBeGreaterThan(markup.indexOf('id="app-root"'));
    expect(markup).toContain('name="from-document"');
  });

  it('registers the service worker on load, off the critical path', () => {
    expect(html()).toContain("navigator.serviceWorker.register('/sw.js')");
  });

  // AdSense flagged ads on pages with no publisher content (rule 23e): the shell wraps every route.
  it('never loads an ad script', () => {
    const markup = html();

    expect(markup).not.toContain('adsbygoogle');
    expect(markup).not.toContain('pagead2.googlesyndication.com');
  });

  it('lets the installed app colour the browser chrome for both colour schemes', () => {
    const markup = html();

    expect(markup).toContain('media="(prefers-color-scheme: light)"');
    expect(markup).toContain('media="(prefers-color-scheme: dark)"');
  });
});
