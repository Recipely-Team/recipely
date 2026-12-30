import { Chars, Numbers } from '@shared-kernel/core';
import type { ChefKeyframe } from '@presentation/base/widgets/chef/motion/chef-keyframe';
import { toMatrix } from '@presentation/base/widgets/chef/motion/matrix-animation';

type Pose = Required<Omit<ChefKeyframe, 'at'>>;

const ORIGIN_ZERO = [Numbers.zero, Numbers.zero] as const;

/** A group's rest values with every missing one filled in (no turn, no shift, full size, opaque). */
export const restPose = (rest: Omit<ChefKeyframe, 'at'> | undefined): Pose => {
  const { zero, one } = Numbers;
  return { rotate: rest?.rotate ?? zero, tx: rest?.tx ?? zero, ty: rest?.ty ?? zero, sx: rest?.sx ?? one, sy: rest?.sy ?? one, opacity: rest?.opacity ?? one };
};

/** The SVG `transform` attribute for a pose about `origin`. */
export const poseTransform = (origin: readonly [number, number] | undefined, pose: Pose): string =>
  `matrix(${toMatrix(origin ?? ORIGIN_ZERO, pose.rotate, pose.tx, pose.ty, pose.sx, pose.sy).join(Chars.space)})`;
