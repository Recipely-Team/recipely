import { PixelRatio, StyleSheet, type StyleProp, type TextStyle } from 'react-native';

const DEVANAGARI = /[\u0900-\u097F]/;

/** Hindi stacks vowel signs above and below its letters; below this ratio iOS slices them off. */
const TALL_LINE_RATIO = 1.5;

/**
 * A taller line for text with Hindi in it, or nothing when the line is tall enough.
 *
 * @remarks
 * - **Only ever raises** a `lineHeight` the style already sets: text without one sizes itself.
 * - **Follows the system's text size**, which React Native applies to `fontSize` but not to `lineHeight`.
 */
export const tallScriptLine = (text: string, style: StyleProp<TextStyle>): TextStyle | undefined => {
  if (!DEVANAGARI.test(text)) return undefined;
  const { fontSize, lineHeight } = StyleSheet.flatten(style) ?? {};
  if (typeof fontSize !== 'number' || typeof lineHeight !== 'number') return undefined;
  const tall = PixelRatio.roundToNearestPixel(fontSize * TALL_LINE_RATIO * PixelRatio.getFontScale());
  return tall > lineHeight ? { lineHeight: tall } : undefined;
};
