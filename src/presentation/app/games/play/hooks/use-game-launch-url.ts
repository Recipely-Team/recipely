import { useEffect, useState } from 'react';
import { useStore } from 'zustand';
import { Chars, Numbers } from '@shared-kernel/core';
import { useStores } from '@presentation/bootstrap/use-stores';
import { useIsSignedIn } from '@presentation/base/hooks/auth/use-is-signed-in';

/**
 * The address a game opens at: its own origin, with the Recipely game token (signed in) and this
 * device's guest id in the URL fragment — the fragment never reaches a server or its logs. Null
 * while the launch is prepared, or while the game is not known yet (the catalogue is loading).
 */
export const useGameLaunchUrl = (gameId: string | null, baseUrl: string | null): string | null => {
  const { gamesStore } = useStores();
  const prepare = useStore(gamesStore, (s) => s.prepareLaunch);
  const isSignedIn = useIsSignedIn();
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (gameId === null || baseUrl === null) return undefined;
    let isCurrent = true;
    void prepare(gameId, isSignedIn).then((launch) => {
      if (!isCurrent) return;
      const parts = [
        ...(launch.token !== null ? [`t=${encodeURIComponent(launch.token)}`] : []),
        ...(launch.guestId !== null ? [`g=${encodeURIComponent(launch.guestId)}`] : []),
      ];
      setUrl(parts.length > Numbers.zero ? `${baseUrl}/#${parts.join(Chars.ampersand)}` : baseUrl);
    });
    return () => {
      isCurrent = false;
    };
  }, [gameId, baseUrl, isSignedIn, prepare]);
  return url;
};
