import type { TextStyle } from 'react-native';

const ARABIC_LETTER = /[\u0620-\u064A]/;

const RIGHT_TO_LEFT: TextStyle = { writingDirection: 'rtl' };

/**
 * The style that makes a line with Arabic in it read from the right.
 *
 * @remarks
 * A line takes its direction from its first letter, so "500 g صدر دجاج" was laid out as an
 * English line because of the "g". Lines with no Arabic ("@cook", "4 · Tomatoes") keep their own.
 */
export const rightToLeftLine = (text: string): TextStyle | undefined => (ARABIC_LETTER.test(text) ? RIGHT_TO_LEFT : undefined);
