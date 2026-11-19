import { useEffect } from 'react';
import * as ScreenOrientation from 'expo-screen-orientation';
import { isWeb } from '@infrastructure/constants/platform';

/**
 * Keeps the app in portrait. The app declares every orientation (so a landscape game can turn the
 * screen); everything else stays portrait, as before. iOS starts locked through the
 * `expo-screen-orientation` plugin's `initialOrientation`; this covers Android from the first frame.
 */
export const usePortraitByDefault = (): void => {
  useEffect(() => {
    if (isWeb()) return;
    void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => undefined);
  }, []);
};
