import type { ChefKeyframe } from '@presentation/base/widgets/chef/motion/chef-keyframe';

/**
 * One looping animation on one motion group of the chef.
 *
 * @remarks
 * - Ported one-to-one from the design board's CSS keyframes: same durations,
 *   delays, easing and values, so the app moves the way the board does.
 * - **`offsetMs`** shifts the loop's phase (a CSS delay), so parts that follow
 *   each other — head after body, hat after head — lag naturally.
 * - **`isAlternate`** plays forward then backward (CSS `alternate`).
 * - **`easing`** is a cubic Bézier applied to each keyframe segment; the CSS
 *   default `ease-in-out` when left out.
 */
export interface ChefTrack {
  readonly durationMs: number;
  readonly offsetMs?: number;
  readonly isAlternate?: boolean;
  readonly easing?: readonly [number, number, number, number];
  readonly frames: readonly ChefKeyframe[];
}
