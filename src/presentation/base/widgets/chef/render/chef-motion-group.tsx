import { G } from 'react-native-svg';
import { ValueConstants } from '@core/constants';
import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import type { ChefKeyframe } from '@presentation/base/widgets/chef/motion/chef-keyframe';
import type { ChefTrack } from '@presentation/base/widgets/chef/motion/chef-track';
import { sampleTrack } from '@presentation/base/widgets/chef/motion/sample-track-animation';
import { toMatrix } from '@presentation/base/widgets/chef/motion/matrix-animation';

const AnimatedG = Animated.createAnimatedComponent(G);
const ORIGIN_ZERO = [ValueConstants.zero, ValueConstants.zero] as const;

export interface ChefMotionGroupProps {
  clock: SharedValue<number>;
  track: ChefTrack | undefined;
  rest: Omit<ChefKeyframe, 'at'> | undefined;
  origin: readonly [number, number] | undefined;
  children: React.ReactNode;
}

/**
 * A group of the chef that follows one animation track.
 *
 * @remarks
 * - **Transform and opacity are animated props**, computed on the UI thread
 *   from the shared clock; React never re-renders while the chef moves.
 * - **No track** means the group shows its rest transform (the pose's angles).
 */
export const ChefMotionGroup = ({ clock, track, rest, origin, children }: ChefMotionGroupProps): React.JSX.Element => {
  const { zero, one } = ValueConstants;
  const resting = { rotate: rest?.rotate ?? zero, tx: rest?.tx ?? zero, ty: rest?.ty ?? zero, sx: rest?.sx ?? one, sy: rest?.sy ?? one, opacity: rest?.opacity ?? one };
  const pivot = origin ?? ORIGIN_ZERO;
  const animatedProps = useAnimatedProps(() => {
    const v = track === undefined ? resting : sampleTrack(track, resting, clock.get());
    return { matrix: toMatrix(pivot, v.rotate, v.tx, v.ty, v.sx, v.sy), opacity: v.opacity };
  });
  return <AnimatedG animatedProps={animatedProps}>{children}</AnimatedG>;
};
