import { chefPoses } from '@presentation/base/widgets/chef/model/chef-poses';
import type { ChefMoodType } from '@presentation/base/widgets/chef/model/chef-mood';
import type { ChefKeyframe } from '@presentation/base/widgets/chef/motion/chef-keyframe';
import type { ChefTrack } from '@presentation/base/widgets/chef/motion/chef-track';
import { calmTracks } from '@presentation/base/widgets/chef/motion/calm-animation';
import { livelyTracks } from '@presentation/base/widgets/chef/motion/lively-animation';
import { track } from '@presentation/base/widgets/chef/motion/track-builders-animation';

/** A mood's loops, plus the resting transform of every group (used when still). */
interface ChefMotion {
  readonly tracks: Readonly<Record<string, ChefTrack>>;
  readonly rest: Readonly<Record<string, Omit<ChefKeyframe, 'at'>>>;
}

const BLINK = track(5200, [[[0, 0.93, 1], { sy: 1 }], [0.96, { sy: 0.08 }]]);
const TALK = track(1500, [
  [[0, 1], { sx: 0.9, sy: 0.18 }],
  [0.12, { sx: 0.95, sy: 0.6 }],
  [0.24, { sx: 1, sy: 1 }],
  [0.36, { sx: 0.92, sy: 0.3 }],
  [0.48, { sx: 0.95, sy: 0.62 }],
  [0.6, { sx: 0.88, sy: 0.18 }],
  [0.72, { sx: 1, sy: 0.95 }],
  [0.86, { sx: 0.94, sy: 0.45 }],
]);
/** The half-open mouth a still or reduced-motion chef shows while speaking. */
const TALK_STILL = { sx: 0.95, sy: 0.62 };

/**
 * Everything that moves in one mood.
 *
 * @remarks
 * - **Blink** runs in every mood with open eyes; **talk** only while speaking.
 * - **Rest** is what each group shows when nothing animates: the pose's arm,
 *   head and hat angles, the sleeping aura's dimness, the sad slump.
 */
export const chefMotion = (mood: ChefMoodType): ChefMotion => {
  const pose = chefPoses[mood];
  const own = calmTracks(mood, pose) ?? livelyTracks(mood, pose) ?? {};
  return {
    tracks: { blink: BLINK, ...(mood === 'speaking' ? { talk: TALK } : {}), ...own },
    rest: {
      head: { rotate: pose.t ?? 0 },
      hat: { rotate: pose.h ?? 0 },
      armL: { rotate: pose.a },
      armR: { rotate: pose.b },
      aura: { opacity: pose.aura ?? 1 },
      talk: TALK_STILL,
      ...(mood === 'sorry' ? { root: { ty: 2, sx: 1.02, sy: 0.97 } } : {}),
    },
  };
};
