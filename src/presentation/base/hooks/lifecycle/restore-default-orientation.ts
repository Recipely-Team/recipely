import { Dimensions } from 'react-native';
import * as ScreenOrientation from 'expo-screen-orientation';

/** Android's own line between a phone and a tablet: the screen's shorter side, in dp. */
const TABLET_MIN_SIDE_DP = 600;

/**
 * Puts the app in its everyday orientation: portrait on a phone, free to turn on a tablet.
 *
 * @remarks
 * - **Why tablets are free.** Every device used to be locked to portrait, and
 *   Android (up to 15) answers a locked app on a landscape tablet by
 *   letterboxing it — a phone-sized window in the middle of the screen, with
 *   the phone layout and the bottom tabs (seen on a Nexus 10, 2026-12-02). An
 *   iPad was held upright the same way.
 * - **The screen, not the window**: a tablet in Split View still is a tablet.
 * - Called at launch and when a landscape game closes, so a game never leaves
 *   a tablet stuck in portrait.
 */
export const restoreDefaultOrientation = (): Promise<void> => {
  const { width, height } = Dimensions.get('screen');
  return Math.min(width, height) >= TABLET_MIN_SIDE_DP
    ? ScreenOrientation.unlockAsync()
    : ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
};
