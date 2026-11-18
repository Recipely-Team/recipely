import { useRouter, type Href } from 'expo-router';
import { RoutePaths } from '@presentation/base/constants';

/**
 * A game opens full screen inside the app: a WebView on phones, an embedded frame on the web.
 * The game itself is served from its own Cloudflare origin, never from the Recipely site.
 */
export const useOpenGame = (): ((link: { id: string; url: string }) => void) => {
  const router = useRouter();
  return (link) => router.push(RoutePaths.gamePlay(link.id) as Href);
};
