import type { TextStyle } from 'react-native';

/** Phones align text by the layout's direction already; only the browser half needs a style. */
export const RIGHT_TO_LEFT_TEXT: TextStyle | undefined = undefined;

/** Phones have no `dir` attribute. */
export const emptyFieldDirection = (..._field: readonly unknown[]): object | undefined => undefined;
