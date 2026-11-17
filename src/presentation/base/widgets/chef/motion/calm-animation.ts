import type { ChefPose } from '@presentation/base/widgets/chef/model/chef-pose';
import type { ChefTrack } from '@presentation/base/widgets/chef/motion/chef-track';
import { armSwing, breathe, rock, staggered, swing, track } from '@presentation/base/widgets/chef/motion/track-builders-animation';

type Tracks = Record<string, ChefTrack>;
/** The aura's dimmest glow while listening, and the sleeping aura's low and high. */
const AURA_LISTEN_LOW = 0.7;
const AURA_SLEEP_LOW = 0.26;
const AURA_SLEEP_HIGH = 0.42;
/** A thought dot between beats. */
const DOT_REST = 0.35;
/** A Zzz at its brightest. */
const Z_PEAK = 0.95;

/**
 * The quiet moods' loops — idle, listening, speaking, thinking, sleeping,
 * goodbye, confused — from the design board's CSS, one entry per motion group.
 */
export const calmTracks = (mood: string, { a, b, t = 0, h = 0 }: ChefPose): Tracks | undefined => {
  switch (mood) {
    case 'idle':
      return {
        root: breathe(3600),
        sway: rock(7200, 0, 1.4, -600),
        head: rock(7200, t, 1.6, -300),
        hat: rock(7200, h, 3),
        armL: armSwing(3600, a, 5),
        armR: armSwing(3600, b, -5, -400),
      };
    case 'listening':
      return {
        root: breathe(2600),
        sway: swing(2600, { rotate: -1.5 }, { rotate: -3.5, sx: 1.025, sy: 1.025 }),
        head: swing(2600, { rotate: t }, { rotate: t - 3, ty: 1.5 }, { offsetMs: -200 }),
        hat: swing(2600, { rotate: h }, { rotate: h - 6 }),
        aura: swing(2600, { sx: 0.93, sy: 0.93, opacity: AURA_LISTEN_LOW }, { sx: 1.07, sy: 1.07, opacity: 1 }),
      };
    case 'speaking':
      return {
        root: swing(750, { sx: 1, sy: 1 }, { sx: 1.012, sy: 0.985 }),
        head: track(750, [[0, { rotate: t - 2 }], [1, { rotate: t + 2, ty: -2 }]], { isAlternate: true }),
        hat: track(750, [[0, { rotate: h - 3.5 }], [1, { rotate: h + 3.5 }]], { isAlternate: true, offsetMs: 120 }),
        armR: track(3000, [[[0, 0.8, 1], { rotate: b }], [0.3, { rotate: b - 30 }], [0.45, { rotate: b - 20 }], [0.6, { rotate: b - 32 }]]),
        armL: armSwing(1500, a, 5),
      };
    case 'thinking':
      return {
        root: breathe(4000),
        head: swing(4000, { rotate: t }, { rotate: t + 3 }),
        hat: rock(4000, h, 3, 300),
        armR: track(1100, [[[0, 0.7, 1], { rotate: b }], [0.4, { rotate: b + 9 }], [0.55, { rotate: b - 2 }]], { easing: [0.5, 0, 0.5, 1] }),
        ...staggered('dot', track(1800, [[[0, 1], { opacity: DOT_REST, sx: 0.85, sy: 0.85 }], [0.4, { opacity: 1, ty: -4 }]]), [0, 300, 600]),
      };
    case 'sleeping':
      return {
        root: swing(5000, { sx: 1.02, sy: 0.975 }, { sx: 0.985, sy: 1.03 }),
        head: swing(5000, { rotate: t, ty: 1 }, { rotate: t - 3 }),
        hat: swing(5000, { rotate: h }, { rotate: h - 4 }, { offsetMs: 400 }),
        aura: swing(5000, { opacity: AURA_SLEEP_LOW }, { opacity: AURA_SLEEP_HIGH }),
        ...staggered(
          'z',
          track(4500, [[0, { opacity: 0, sx: 0.6, sy: 0.6 }], [0.2, { opacity: Z_PEAK, tx: 3.2, ty: -6.8, sx: 0.71, sy: 0.71 }], [1, { opacity: 0, tx: 16, ty: -34, sx: 1.15, sy: 1.15 }]], {
            easing: [0, 0, 0.58, 1],
          }),
          [0, -1500, -3000],
        ),
      };
    case 'goodbye':
      return {
        root: breathe(3600),
        armL: swing(2400, { rotate: a - 14 }, { rotate: a + 14 }),
        sway: rock(4800, 0, 1.4),
        head: rock(4800, t, 1.6, 300),
        hat: rock(4800, h, 3, 600),
      };
    case 'confused':
      return {
        root: breathe(3600),
        head: swing(3200, { rotate: t }, { rotate: t + 4 }),
        hat: rock(3200, h, 3, 300),
        armR: track(1800, [[[0, 0.5, 1], { rotate: b }], [[0.1, 0.3], { rotate: b + 9 }], [[0.2, 0.4], { rotate: b - 2 }]]),
        q: swing(2400, { rotate: -6 }, { ty: -4, rotate: 6 }),
      };
    default:
      return undefined;
  }
};
