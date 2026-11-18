/**
 * Web: a game never runs inside the Recipely site. It opens on its own Cloudflare origin in a new
 * tab (the games also refuse to be framed: `frame-ancestors 'none'`, `X-Frame-Options: DENY`).
 */
export const useOpenGame = (): ((link: { id: string; url: string }) => void) => (link) => {
  window.open(link.url, '_blank', 'noopener,noreferrer');
};
