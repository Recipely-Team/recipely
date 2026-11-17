/**
 * One shape of the chef drawing, as data.
 *
 * @remarks
 * - **Data, not components.** The rig is built as a tree of these and drawn by
 *   one renderer, so the same drawing can later be drawn by a game.
 * - **Paint references** are written `@key` (`@sk` for the skin gradient); the
 *   renderer turns them into the gradient ids of one chef instance, so two chefs
 *   on a screen never share a gradient.
 * - **`motion`** names the animation track a group follows (see `ChefMotionKey`).
 */
export type ChefNode =
  | (ChefPaintProps & { readonly kind: 'path'; readonly d: string })
  | (ChefPaintProps & { readonly kind: 'ellipse'; readonly cx?: number; readonly cy?: number; readonly rx: number; readonly ry: number })
  | (ChefPaintProps & { readonly kind: 'circle'; readonly cx?: number; readonly cy?: number; readonly r: number })
  | (ChefPaintProps & {
      readonly kind: 'rect';
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
      readonly rx?: number;
    })
  | (ChefPaintProps & { readonly kind: 'group'; readonly children: readonly ChefNode[]; readonly motion?: string });

interface ChefPaintProps {
  readonly fill?: string;
  readonly stroke?: string;
  readonly strokeWidth?: number;
  readonly opacity?: number;
  readonly strokeLinecap?: 'round' | 'butt';
  readonly strokeLinejoin?: 'round' | 'miter';
  readonly transform?: string;
  readonly clipPath?: string;
}
