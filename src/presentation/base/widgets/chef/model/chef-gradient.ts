/**
 * One gradient or clip path the drawing refers to as `@key`.
 *
 * @remarks
 * - **Stops are `[offset, colour, opacity?]`.** Radial gradients may move their
 *   centre (`cx`, `cy`, `r` as fractions); linear ones run top to bottom unless
 *   `horizontal` or `diagonal`.
 */
export type ChefGradient =
  | {
      readonly kind: 'radial';
      readonly key: string;
      readonly stops: readonly (readonly [number, string, number?])[];
      readonly cx?: number;
      readonly cy?: number;
      readonly r?: number;
    }
  | {
      readonly kind: 'linear';
      readonly key: string;
      readonly stops: readonly (readonly [number, string, number?])[];
      readonly direction?: 'down' | 'across' | 'diagonal';
    }
  | { readonly kind: 'clip'; readonly key: string; readonly d: string };
