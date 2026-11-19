import { useEffect, useState } from 'react';
import { useStore } from 'zustand';
import { ValueConstants } from '@core/constants';
import { useStores } from '@presentation/bootstrap/use-stores';
import { useIsSignedIn } from '@presentation/base/hooks/auth/use-is-signed-in';

/**
 * The address a game opens at: its own origin, with the Recipely game token (signed in) and this
 * device's guest id in the URL fragment — the fragment never reaches a server or its logs. Null
 * while the launch is prepared.
 */
export const useGameLaunchUrl = (gameId: string, baseUrl: string): string | null => {
  const { gamesStore } = useStores();
  const prepare = useStore(gamesStore, (s) => s.prepareLaunch);
  const isSignedIn = useIsSignedIn();
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let isCurrent = true;
    void prepare(gameId, isSignedIn).then((launch) => {
      if (!isCurrent) return;
      const parts = [
        ...(launch.token !== null ? [`t=${encodeURIComponent(launch.token)}`] : []),
        ...(launch.guestId !== null ? [`g=${encodeURIComponent(launch.guestId)}`] : []),
      ];
      setUrl(parts.length > ValueConstants.zero ? `${baseUrl}/#${parts.join('&')}` : baseUrl);
    });
    return () => {
      isCurrent = false;
    };
  }, [gameId, baseUrl, isSignedIn, prepare]);
  return url;
};
