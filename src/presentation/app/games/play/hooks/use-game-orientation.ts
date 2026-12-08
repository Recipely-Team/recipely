import { useEffect } from 'react';
import * as ScreenOrientation from 'expo-screen-orientation';
import { isWeb } from '@infrastructure/constants/platform';
import { GamesMetrics as M } from '@presentation/app/games/model/games-metrics';
import { restoreDefaultOrientation } from '@presentation/base/hooks/lifecycle/restore-default-orientation';

/**
 * Turns the phone to landscape for a landscape game and back to portrait when the game closes.
 *
 * @remarks
 * - **After the player is on screen, never during its appearance.** Reported on iOS: the first
 *   tap on a landscape game closed the player straight away and the second tap opened it — the
 *   screen was turned while it was still being presented, and iOS dropped it. The turn now waits
 *   `orientationDelayMs`, and the player route has no push animation (`_layout.tsx`).
 * - A portrait game leaves the app's portrait lock alone. The web follows the window, so it does nothing.
 */
export const useGameOrientation = (orientation: 'landscape' | 'portrait'): void => {
  useEffect(() => {
    if (isWeb() || orientation !== 'landscape') return undefined;
    const turn = setTimeout(() => {
      void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => undefined);
    }, M.orientationDelayMs);
    return () => {
      clearTimeout(turn);
      void restoreDefaultOrientation().catch(() => undefined);
    };
  }, [orientation]);
};
