export interface Palette {
  primary: string;
  primaryText: string;
  primaryLight: string;
  gradientStart: string;
  gradientEnd: string;
  background: string;
  text: string;
  textMuted: string;
  /** Non-text hairlines (dividers, card borders, skeletons, empty stars): quieter than `textMuted`. */
  outline: string;
  /** A text field's boundary: its own hex so it reaches 3:1 (WCAG 1.4.11). */
  inputBorder: string;
  secondary: string;
  secondaryText: string;
}
