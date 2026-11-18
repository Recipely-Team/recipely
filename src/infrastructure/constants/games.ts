/**
 * The chef's games: where each one is hosted and how it wants the screen.
 *
 * @remarks
 * - **One origin per game** (Cloudflare Pages), each with a strict Content-Security-Policy; the app
 *   only ever loads these exact origins (docs/games-architecture-research.md).
 * - `orientation`: Kitchen Dash and Catch & Cook are landscape games; Tiny Diner fits portrait.
 */
export const GameLinks = {
  kitchenDash: { id: 'kitchen-dash', url: 'https://recipely-kitchen-dash.pages.dev', orientation: 'landscape' },
  catchAndCook: { id: 'catch-and-cook', url: 'https://recipely-catch-cook.pages.dev', orientation: 'landscape' },
  tinyDiner: { id: 'tiny-diner', url: 'https://recipely-tiny-diner.pages.dev', orientation: 'portrait' },
} as const;
