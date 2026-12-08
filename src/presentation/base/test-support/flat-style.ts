import { StyleSheet, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

/**
 * A rendered node's `style` prop as one plain object, for assertions.
 *
 * @remarks
 * - **Why a helper.** React Native 0.88 types `StyleSheet.flatten` for a typed
 *   style only and lets it return `null`; a test reads `node.props['style']`,
 *   which is `unknown`. One cast here instead of one in every suite.
 * - **Never null**: no style reads as an empty object.
 */
export const flatStyle = (style: unknown): ViewStyle & TextStyle =>
  StyleSheet.flatten(style as StyleProp<ViewStyle & TextStyle>) ?? {};
