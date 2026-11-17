import { G } from 'react-native-svg';
import Animated, { useAnimatedProps } from 'react-native-reanimated';
import { ValueConstants } from '@core/constants';
import { sampleTrack } from '@presentation/base/widgets/chef/motion/sample-track-animation';
import { toMatrix } from '@presentation/base/widgets/chef/motion/matrix-animation';
import type { ChefMotionGroupProps } from '@presentation/base/widgets/chef/render/chef-motion-group-props';

const AnimatedG = Animated.createAnimatedComponent(G);
const ORIGIN_ZERO = [ValueConstants.zero, ValueConstants.zero] as const;

/**
 * A group of the chef that follows one animation track (iOS and Android).
 *
 * @remarks
 * - **Transform and opacity are animated props**, computed on the UI thread
 *   from the shared clock; React never re-renders while the chef moves.
 * - **No track** means the group shows its rest transform (the pose's angles).
 * - The web has its own version (`.web.tsx`): Reanimated hands an SVG group's
 *   animated props to the DOM style there, which the browser rejects.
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
