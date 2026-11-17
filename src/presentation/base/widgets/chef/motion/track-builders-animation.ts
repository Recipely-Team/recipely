import type { ChefKeyframe } from '@presentation/base/widgets/chef/motion/chef-keyframe';
import type { ChefTrack } from '@presentation/base/widgets/chef/motion/chef-track';

type Frame = Omit<ChefKeyframe, 'at'>;
type Options = Pick<ChefTrack, 'offsetMs' | 'isAlternate' | 'easing'>;

/** A track from `[at, values]` pairs; a pair may list several stops that share values. */
export const track = (durationMs: number, stops: readonly (readonly [number | readonly number[], Frame])[], options: Options = {}): ChefTrack => ({
  durationMs,
  ...options,
  frames: stops
    .flatMap(([at, frame]) => (typeof at === 'number' ? [at] : at).map((point) => ({ at: point, ...frame })))
    .sort((a, b) => a.at - b.at),
});

/** Rest → peak → rest: the shape of most of the board's breathing loops. */
export const swing = (durationMs: number, rest: Frame, peak: Frame, options: Options = {}): ChefTrack =>
  track(durationMs, [[[0, 1], rest], [0.5, peak]], options);

/** A rotation that rocks `±amount` degrees around `base` (CSS `chfSway`, `chfHeadSway`, `chfHatSway`). */
export const rock = (durationMs: number, base: number, amount: number, offsetMs = 0): ChefTrack =>
  swing(durationMs, { rotate: base - amount }, { rotate: base + amount }, { offsetMs });

/** The body breathing in and out (`chfBreathe`). */
export const breathe = (durationMs: number): ChefTrack => swing(durationMs, { sx: 1, sy: 1 }, { sx: 0.99, sy: 1.016 });

/** An arm swinging from its rest angle by `amount` degrees (`chfSwing`). */
export const armSwing = (durationMs: number, base: number, amount: number, offsetMs = 0): ChefTrack =>
  swing(durationMs, { rotate: base }, { rotate: base + amount }, { offsetMs });

/** The same loop on several items, each starting `stepMs` later (dots, Zzz, sparkles, steam). */
export const staggered = (prefix: string, base: ChefTrack, offsets: readonly number[]): Record<string, ChefTrack> =>
  Object.fromEntries(offsets.map((offsetMs, i) => [`${prefix}${i}`, { ...base, offsetMs }]));
