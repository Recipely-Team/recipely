import { useEffect } from 'react';
import { isWeb } from '@infrastructure/constants/platform';
import { restoreDefaultOrientation } from '@presentation/base/hooks/lifecycle/restore-default-orientation';

/**
 * Keeps a phone in portrait and lets a tablet turn (`restoreDefaultOrientation`). The app declares
 * every orientation (so a landscape game can turn the screen). iOS starts locked through the
 * `expo-screen-orientation` plugin's `initialOrientation`; this sets the real rule from the first frame.
 */
export const usePortraitByDefault = (): void => {
  useEffect(() => {
    if (isWeb()) return;
    void restoreDefaultOrientation().catch(() => undefined);
  }, []);
};
