/**
 * The chef's transform at one point of a loop.
 *
 * @remarks
 * - **`at`** runs 0 → 1 across the loop. A value left out keeps the group's
 *   resting value (its pose rotation, no translation, scale 1, fully opaque).
 * - **Order** is translate, then rotate, then scale, all about the track's origin.
 */
export interface ChefKeyframe {
  readonly at: number;
  readonly rotate?: number;
  readonly tx?: number;
  readonly ty?: number;
  readonly sx?: number;
  readonly sy?: number;
  readonly opacity?: number;
}
