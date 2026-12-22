import {
  ScrollViewStyleReset,
  useServerDocumentContext,
} from "expo-router/html";
import { API_ORIGIN, PROD_WEB_APP_BASE_URL } from "@infrastructure/constants/api/api-hosts";
import type { PropsWithChildren } from "react";
import { SiteMetadata } from "@presentation/base/constants/site-metadata";
import { BrandColors } from "@presentation/base/theme/colors/palette/brand-colors";
import { WebShimmer } from "@presentation/base/widgets/loading/web-shimmer";

const SITE_URL = PROD_WEB_APP_BASE_URL;

/**
 * Registers the service worker that makes the site installable.
 *
 * Inline and untyped on purpose: this has to run before the bundle does — the
 * install affordance is decided on first paint, and a registration that waits
 * for React means the first visit is never offered the app. `load` keeps it off
 * the critical path all the same.
 */
const SERVICE_WORKER_REGISTRATION = `
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js').catch(function () {});
  });
}`;

/**
 * Customizes the static HTML shell Expo Router emits for web export. Without
 * this, the exported `index.html` has an empty `<title>` and no meta
 * description or Open Graph tags, so search engines and link previews have
 * nothing to show for the root domain (the marketing content otherwise only
 * lives under `/about`).
 *
 * @remarks
 * - **No ad loader here, deliberately.** This shell wraps EVERY route — login,
 *   register, verify-code, onboarding, settings, create-recipe, the lot — so
 *   the AdSense script it used to carry ran on pages holding no publisher
 *   content at all. The site declares no ad unit of its own
 *   (`ad-slot.web.tsx` renders nothing), so every ad it ever served was an Auto
 *   Ad placed on one of those pages: exactly the "ads on screens without
 *   publisher content" violation AdSense flagged. A web ad belongs to a page
 *   that has earned it and is added on that page — never to the shell.
 * - **The shell places the app's own nodes** (`useServerDocumentContext`): since
 *   Expo SDK 58 the renderer hands the bundle's scripts, styles and fonts to the
 *   document instead of injecting them, and a shell that ignores them exports
 *   pages that never load the app.
 */
export const RootHtml = ({
  children,
}: PropsWithChildren): React.ReactElement => {
  const { headNodes, bodyNodes } = useServerDocumentContext();
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width,initial-scale=1,shrink-to-fit=no"
        />
        {/* The site's title for the static HTML. Since Expo SDK 58 the server
          renderer no longer writes helmet's tags into the export (only a
          route's `generateMetadata` does), so this is the page's only <title>;
          `PageTitle` still names each page in the browser once the app runs. */}
        <title>{SiteMetadata.title}</title>
        <meta name="description" content={SiteMetadata.description} />
        <link rel="canonical" href={SITE_URL} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={SITE_URL} />
        <meta property="og:title" content={SiteMetadata.title} />
        <meta property="og:description" content={SiteMetadata.description} />
        <meta property="og:image" content={`${SITE_URL}/og-image.png`} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={SiteMetadata.title} />
        <meta name="twitter:description" content={SiteMetadata.description} />
        <meta name="twitter:image" content={`${SITE_URL}/og-image.png`} />
        {/* `use-credentials` is not optional here. A manifest is fetched WITHOUT
          cookies by default, even same-origin — so on dev.recipely.net, which
          sits behind Cloudflare Access, the request was redirected to the login
          page, the manifest parsed as nothing, and Chrome offered no install.
          The service worker was fine all along: its script fetch does send
          cookies. Harmless on an origin with no auth wall. */}
        <link
          rel="manifest"
          href="/manifest.webmanifest"
          crossOrigin="use-credentials"
        />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        {/* Every first screen asks the API for its data once the app has run;
          opening the connection now takes the DNS, TCP and TLS round trips off
          that wait (Lighthouse mobile: ~0.45 s). */}
        <link rel="preconnect" href={API_ORIGIN} crossOrigin="anonymous" />
        {/* Colours the OS/browser chrome around the app. Two, because the app
          follows the system scheme and a single value leaves the bar fighting
          the page it sits on in one of them. */}
        <meta
          name="theme-color"
          content={BrandColors.webChromeLight}
          media="(prefers-color-scheme: light)"
        />
        <meta
          name="theme-color"
          content={BrandColors.webChromeDark}
          media="(prefers-color-scheme: dark)"
        />
        {/* `apple-` is the legacy spelling iOS still reads; the unprefixed one is
          what everything else does. Both, until iOS catches up. */}
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta
          name="apple-mobile-web-app-title"
          content={SiteMetadata.appName}
        />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <script
          dangerouslySetInnerHTML={{ __html: SERVICE_WORKER_REGISTRATION }}
        />
        <ScrollViewStyleReset />
        {/* In the static HTML, not injected by script: prerendered skeletons stay frozen until hydration otherwise. */}
        <style
          id={WebShimmer.keyframesId}
          dangerouslySetInnerHTML={{ __html: WebShimmer.keyframesCss }}
        />
        {headNodes}
      </head>
      <body>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
};

export default RootHtml;
