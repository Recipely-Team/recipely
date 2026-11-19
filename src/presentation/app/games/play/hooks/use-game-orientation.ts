import { useEffect } from 'react';
import * as ScreenOrientation from 'expo-screen-orientation';
import { isWeb } from '@infrastructure/constants/platform';

/**
 * Turns the phone to landscape for a landscape game and back to portrait when the game closes.
 * A portrait game leaves the app's portrait lock alone. The web follows the window, so it does nothing.
 */
export const useGameOrientation = (orientation: 'landscape' | 'portrait'): void => {
  useEffect(() => {
    if (isWeb() || orientation !== 'landscape') return undefined;
    void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => undefined);
    return () => {
      void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => undefined);
    };
  }, [orientation]);
};
