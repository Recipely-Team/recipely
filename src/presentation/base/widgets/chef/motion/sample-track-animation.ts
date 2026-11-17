import type { ChefKeyframe } from '@presentation/base/widgets/chef/motion/chef-keyframe';
import type { ChefTrack } from '@presentation/base/widgets/chef/motion/chef-track';
import { cubicBezier } from '@presentation/base/widgets/chef/motion/cubic-bezier-animation';

type Values = Required<Omit<ChefKeyframe, 'at'>>;
const EASE_IN_OUT = [0.42, 0, 0.58, 1] as const;
const KEYS = ['rotate', 'tx', 'ty', 'sx', 'sy', 'opacity'] as const;

/**
 * A group's transform `nowMs` into its loop.
 *
 * @remarks
 * - **Worklet.** Called on the UI thread each frame.
 * - **Missing values** in a keyframe mean the group's rest value, as in CSS
 *   where a keyframe's transform replaces the element's whole transform.
 */
export const sampleTrack = (track: ChefTrack, rest: Values, nowMs: number): Values => {
  'worklet';
  const cycle = (nowMs - (track.offsetMs ?? 0)) / track.durationMs;
  const turn = Math.floor(cycle);
  let p = cycle - turn;
  if (track.isAlternate === true && turn % 2 !== 0) p = 1 - p;
  const frames = track.frames;
  let i = 0;
  while (i < frames.length - 2 && (frames[i + 1]?.at ?? 1) < p) i += 1;
  const from = frames[i];
  const to = frames[i + 1] ?? from;
  if (from === undefined || to === undefined) return rest;
  const span = to.at - from.at;
  const local = span <= 0 ? 0 : Math.min(1, Math.max(0, (p - from.at) / span));
  const e = track.easing ?? EASE_IN_OUT;
  const k = cubicBezier(e[0], e[1], e[2], e[3], local);
  const out = { ...rest };
  for (const key of KEYS) {
    const a = from[key] ?? rest[key];
    const b = to[key] ?? rest[key];
    out[key] = a + (b - a) * k;
  }
  return out;
};
