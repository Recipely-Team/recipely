/** The highlight band: at least this wide, and about a third of a wide block. */
const BAND_MIN = 120;
const BAND_SHARE = 0.35;

/**
 * Where the shimmer's band sits at `progress` (0 → 1) across a block `width` wide.
 *
 * @remarks
 * - **Off the left edge at 0, off the right edge at 1**, whatever the width: the
 *   old fixed −120 → +120 px travel left the right side of every phone card and
 *   most of a tablet or Mac block unlit.
 * - A worklet: the UI thread calls it every frame.
 */
export const shimmerBand = (progress: number, width: number): { readonly band: number; readonly left: number } => {
  'worklet';
  const band = Math.max(BAND_MIN, width * BAND_SHARE);
  return { band, left: -band + progress * (width + band) };
};
