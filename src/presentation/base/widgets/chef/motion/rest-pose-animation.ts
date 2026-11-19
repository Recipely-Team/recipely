import { CharConstants, ValueConstants } from '@core/constants';
import type { ChefKeyframe } from '@presentation/base/widgets/chef/motion/chef-keyframe';
import { toMatrix } from '@presentation/base/widgets/chef/motion/matrix-animation';

type Pose = Required<Omit<ChefKeyframe, 'at'>>;

const ORIGIN_ZERO = [ValueConstants.zero, ValueConstants.zero] as const;

/** A group's rest values with every missing one filled in (no turn, no shift, full size, opaque). */
export const restPose = (rest: Omit<ChefKeyframe, 'at'> | undefined): Pose => {
  const { zero, one } = ValueConstants;
  return { rotate: rest?.rotate ?? zero, tx: rest?.tx ?? zero, ty: rest?.ty ?? zero, sx: rest?.sx ?? one, sy: rest?.sy ?? one, opacity: rest?.opacity ?? one };
};

/** The SVG `transform` attribute for a pose about `origin`. */
export const poseTransform = (origin: readonly [number, number] | undefined, pose: Pose): string =>
  `matrix(${toMatrix(origin ?? ORIGIN_ZERO, pose.rotate, pose.tx, pose.ty, pose.sx, pose.sy).join(CharConstants.space)})`;
