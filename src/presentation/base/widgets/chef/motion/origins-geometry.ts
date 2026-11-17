/**
 * The pivot of every motion group, in that group's own coordinates.
 *
 * @remarks
 * - Body and sway pivot on the floor between the feet; the head on the neck; the
 *   hat on its band; each arm on its shoulder (its group is already moved there).
 * - Effects scale about their own centres, as the board's `transform-box: fill-box` did.
 */
export const chefOrigins: Readonly<Record<string, readonly [number, number]>> = {
  root: [120, 234],
  sway: [120, 234],
  head: [120, 172],
  hat: [0, 14],
  armL: [0, 0],
  armR: [0, 0],
  aura: [120, 128],
  blink: [120, 124],
  talk: [0, -4.5],
  dot0: [168, 50],
  dot1: [181, 38],
  dot2: [196, 25],
  bang: [120, 47.5],
  heart: [0, -2.5],
  steam0: [104, 188],
  steam1: [120, 188],
  steam2: [136, 188],
};
