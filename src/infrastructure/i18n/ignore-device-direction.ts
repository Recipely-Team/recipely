import { I18nManager } from 'react-native';

/**
 * Stops React Native from mirroring by the phone's language; the app mirrors by its own (`LayoutDirection`).
 *
 * @remarks
 * - **Two answers disagreed.** On a phone set to Arabic, `I18nManager.isRTL` is true whatever language the app
 *   is in. Sideways lists then counted from the wrong end: tapping the last photo opened the first.
 * - **The native half is read at the next launch**, so the values JavaScript already holds are corrected too:
 *   lists and navigation read those, and are right from the first launch.
 */
export const ignoreDeviceDirection = (): void => {
  I18nManager.allowRTL(false);
  I18nManager.swapLeftAndRightInRTL(false);
  I18nManager.isRTL = false;
  I18nManager.getConstants().isRTL = false;
};
