import { View } from 'react-native';
import type { LayoutDirectionProps } from '@presentation/base/widgets/direction/layout-direction-props';

/**
 * Lays out everything inside it from the left or from the right.
 *
 * @remarks
 * - **The app's language decides, not the device's.** The root sets it from the
 *   chosen language, so switching to Arabic mirrors the app at once, without the
 *   restart `I18nManager.forceRTL` needs, and an Arabic phone running the app in
 *   English is not mirrored.
 * - **Also for islands that never mirror**: a paged photo strip or a chart counts
 *   pixels from the left, so it is wrapped with `isRightToLeft={false}`.
 */
export const LayoutDirection = ({ isRightToLeft, style, children }: LayoutDirectionProps): React.JSX.Element => (
  <View style={[style, { direction: isRightToLeft ? 'rtl' : 'ltr' }]}>{children}</View>
);
