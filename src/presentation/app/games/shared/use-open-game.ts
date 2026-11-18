import { useRouter, type Href } from 'expo-router';
import { RoutePaths } from '@presentation/base/constants';

/** Phones: a game opens full screen in the app (a WebView on the game's own Cloudflare origin). */
export const useOpenGame = (): ((link: { id: string; url: string }) => void) => {
  const router = useRouter();
  return (link) => router.push(RoutePaths.gamePlay(link.id) as Href);
};
