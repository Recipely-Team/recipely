import type { ChefPose } from '@presentation/base/widgets/chef/model/chef-pose';
import type { ChefTrack } from '@presentation/base/widgets/chef/motion/chef-track';
import { armSwing, rock, staggered, swing, track } from '@presentation/base/widgets/chef/motion/track-builders-animation';

type Tracks = Record<string, ChefTrack>;
const EASE_OUT = [0, 0, 0.58, 1] as const;
const EASE_IN = [0.42, 0, 1, 1] as const;
/** Steam at its thickest. */
const STEAM_PEAK = 0.8;

/**
 * The bigger moods' loops — happy, hello, surprised, sorry, working, success —
 * from the design board's CSS, one entry per motion group.
 */
export const livelyTracks = (mood: string, { a, b, t = 0, h = 0 }: ChefPose): Tracks | undefined => {
  switch (mood) {
    case 'happy':
      return {
        root: track(
          1300,
          [[[0, 0.92, 1], {}], [0.12, { sx: 1.07, sy: 0.93 }], [0.3, { ty: -8, sx: 0.95, sy: 1.07 }], [0.5, { ty: -18, sx: 0.99, sy: 1.02 }], [0.7, { sx: 1.08, sy: 0.92 }], [0.82, { sx: 0.98, sy: 1.02 }]],
          { easing: [0.33, 0, 0.4, 1] },
        ),
        head: track(1300, [[[0, 1], { rotate: t }], [0.55, { rotate: t + 2 }], [0.78, { rotate: t - 2 }]], { offsetMs: 50 }),
        hat: track(1300, [[[0, 1], { rotate: h }], [0.3, { rotate: h - 4, ty: 2 }], [0.55, { rotate: h + 5, ty: -4 }], [0.78, { rotate: h - 3, ty: 1 }], [0.9, { rotate: h + 1 }]], { offsetMs: 100 }),
        armL: track(650, [[0, { rotate: a }], [1, { rotate: a + 14 }]], { isAlternate: true }),
        armR: track(650, [[0, { rotate: b }], [1, { rotate: b - 14 }]], { isAlternate: true }),
        ...staggered('spark', track(2600, [[[0, 1], { opacity: 0, sx: 0.3, sy: 0.3 }], [[0.3, 0.55], { opacity: 1, rotate: 25 }], [0.8, { opacity: 0, sx: 0.4, sy: 0.4, rotate: 45 }]]), [0, -600, -1200, -1800, -2200]),
      };
    case 'hello':
      return {
        root: track(1600, [[[0, 0.5, 1], {}], [[0.25, 0.75], { ty: -3, sx: 0.99, sy: 1.015 }]]),
        armL: track(1600, [[[0, 0.75, 1], { rotate: a }], [0.15, { rotate: a + 18 }], [0.3, { rotate: a - 12 }], [0.45, { rotate: a + 18 }], [0.6, { rotate: a - 8 }]]),
        head: rock(1600, t, 1.6),
        hat: rock(1600, h, 3, 150),
      };
    case 'surprised':
      return {
        root: track(2600, [[[0, 0.44, 1], {}], [0.06, { sx: 1.07, sy: 0.92 }], [0.16, { ty: -16, sx: 0.93, sy: 1.08 }], [0.28, { sx: 1.06, sy: 0.94 }], [0.36, { sx: 0.98, sy: 1.02 }]], {
          easing: [0.3, 0, 0.3, 1],
        }),
        hat: track(2600, [[[0, 0.06, 0.52, 1], { rotate: h }], [0.18, { ty: -10, rotate: h - 8 }], [0.32, { rotate: h + 5 }], [0.42, { rotate: h - 2 }]], { easing: EASE_OUT, offsetMs: 50 }),
        armL: track(2600, [[[0, 0.06, 0.5, 1], { rotate: a }], [0.18, { rotate: a * 1.15 }], [0.32, { rotate: a * 0.94 }]]),
        armR: track(2600, [[[0, 0.06, 0.5, 1], { rotate: b }], [0.18, { rotate: b * 1.15 }], [0.32, { rotate: b * 0.94 }]]),
        bang: track(2600, [[[0, 0.08], { opacity: 0, sx: 0.5, sy: 0.5 }], [0.2, { sx: 1.05, sy: 1.05 }], [[0.3, 0.6], {}], [[0.82, 1], { opacity: 0, sx: 0.9, sy: 0.9 }]], { easing: EASE_OUT }),
      };
    case 'sorry':
      return {
        root: swing(4000, { ty: 2, sx: 1.02, sy: 0.97 }, { ty: 3, sx: 1.03, sy: 0.96 }),
        head: swing(4000, { rotate: t, ty: 2 }, { rotate: t - 2, ty: 3.5 }),
        hat: swing(4000, { rotate: h }, { rotate: h - 3 }, { offsetMs: 300 }),
        sweat: track(2800, [[0, { opacity: 0, ty: -4, sx: 0.7, sy: 0.7 }], [0.2, {}], [0.75, { ty: 10 }], [1, { opacity: 0, ty: 14 }]], { easing: EASE_IN }),
      };
    case 'working':
      return {
        sway: rock(2800, 0, 1.4),
        head: rock(2800, t, 1.6, 200),
        hat: rock(2800, h, 3, 400),
        armR: track(1400, [[[0, 1], { rotate: b }], [0.25, { rotate: b + 9, tx: -2 }], [0.5, { rotate: b + 17 }], [0.75, { rotate: b + 8, tx: 2 }]]),
        armL: armSwing(1400, a, -3),
        ...staggered('steam', track(3000, [[0, { opacity: 0, ty: 4, sx: 0.8 }], [0.3, { opacity: STEAM_PEAK, ty: -2, sx: 0.92 }], [1, { opacity: 0, ty: -16, sx: 1.2 }]], { easing: EASE_OUT }), [0, -1000, -2000]),
      };
    case 'success':
      return {
        root: track(2400, [[[0, 0.44, 1], {}], [0.1, { sx: 1.04, sy: 0.96 }], [0.22, { ty: -6, sx: 0.98, sy: 1.03 }], [0.34, { sx: 1.03, sy: 0.97 }]]),
        armL: track(2400, [[[0, 1], { rotate: a - 14 }], [[0.2, 0.8], { rotate: a }]], { easing: [0.3, 1.4, 0.5, 1] }),
        hat: track(2400, [[[0, 0.08, 0.5, 1], { rotate: h }], [0.24, { ty: -4, rotate: h - 5 }], [0.38, { rotate: h + 3 }]], { offsetMs: 80 }),
        heart: track(2400, [[0, { opacity: 0, ty: 6, sx: 0.3, sy: 0.3 }], [0.18, { sx: 1.12, sy: 1.12 }], [0.28, {}], [0.75, { ty: -10 }], [1, { opacity: 0, ty: -16, sx: 0.95, sy: 0.95 }]], {
          easing: EASE_OUT,
        }),
      };
    default:
      return undefined;
  }
};
