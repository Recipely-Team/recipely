import type { TextStyle } from 'react-native';
import { CharConstants } from '@core/constants';

/**
 * How text sits in a right-to-left page.
 *
 * @remarks
 * - **Always on the right.** The browser places each line by its own first letter, so a Latin
 *   recipe name or shopping item jumped to the far edge of an Arabic card, away from its row.
 */
// physical: react-native-web's `start` follows the text's first letter, not the page
export const RIGHT_TO_LEFT_TEXT: TextStyle | undefined = { textAlign: 'right' }; // physical: see above

/** An empty field has no letters to take a direction from, so its hint is told the page's. */
export const emptyFieldDirection = (isRightToLeft: boolean, value: string | undefined): object | undefined =>
  isRightToLeft && (value === undefined || value === CharConstants.empty) ? { dir: 'rtl' } : undefined;
