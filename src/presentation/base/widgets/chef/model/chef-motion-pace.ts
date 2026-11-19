/**
 * How often a moving chef redraws.
 *
 * @remarks
 * - **30 frames a second.** The chef's loops are slow (a breath takes seconds), so
 *   half the screen rate looks the same and halves the redraw work. Every redraw of
 *   an SVG group is a native commit on phones and a React render on the web, and
 *   the assistant's chef is on screen everywhere.
 */
export const ChefMotionPace = {
  frameMs: 1000 / 30,
} as const;
