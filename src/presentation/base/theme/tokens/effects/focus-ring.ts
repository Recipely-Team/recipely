/**
 * The ring around whatever a TV remote or keyboard is on — drawn as an outline, so nothing moves
 * (the shared Pressable shows it on focus; touch never focuses, so phones look the same).
 */
export const focusRing = {
  /** Stroke width of the ring. */
  width: 3,
  /** Gap between the control and its ring. */
  offset: 2,
} as const;
