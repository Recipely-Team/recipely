/**
 * How the chef holds itself in one mood.
 *
 * @remarks
 * - **Arm angles** `a` (left) and `b` (right) are in degrees from straight down,
 *   clockwise positive; `t` tilts the head and `h` the hat on top of it.
 * - **`front`** draws the arms over the face (a hand at the chin); **`noItem`**
 *   empties the hand so a prop never covers an eye.
 */
export interface ChefPose {
  readonly eyes: string;
  readonly mouth: string;
  readonly brows?: string;
  readonly a: number;
  readonly b: number;
  readonly t?: number;
  readonly h?: number;
  readonly cheek: number;
  readonly fx?: string;
  readonly aura?: number;
  readonly prop?: string;
  readonly thumb?: boolean;
  readonly front?: boolean;
  readonly noItem?: boolean;
}
