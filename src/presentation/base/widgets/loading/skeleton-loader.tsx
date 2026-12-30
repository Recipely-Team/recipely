import { isWeb } from '@infrastructure/constants/platform';
import { StyleSheet, type ViewStyle } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { radii, opacities } from '@presentation/base/theme';
import { WebShimmer } from '@presentation/base/widgets/loading/web-shimmer';
import { useReduceMotion } from '@presentation/base/hooks/accessibility/use-reduce-motion';
import { useShimmerClock } from '@presentation/base/widgets/loading/shimmer-clock';
import { shimmerBand } from '@presentation/base/widgets/loading/shimmer-band';
import { ValueConstants } from '@core/constants';

/**
 * A pixel count or a percentage — the two the shimmer can actually be given.
 * Narrower than RN's `DimensionValue` (which also admits `auto` and `null`)
 * because this is the one type both paths must satisfy: an RN style on native
 * and a DOM `CSSProperties` on the web. Anything wider needs a cast on one
 * side or the other, and a percentage is what lets the block fill a
 * ratio-sized box.
 */
type SkeletonSizeType = number | `${number}%`;

export interface SkeletonLoaderProps {
  width: SkeletonSizeType;
  height: SkeletonSizeType;
  borderRadius?: number;
  style?: ViewStyle;
}



/**
 * Shimmer placeholder block used while content is loading.
 *
 * Native animates a moving highlight block via Reanimated. On the web that
 * reads as a "mobile" effect, so the web path instead sweeps a CSS gradient via
 * `background-position` — the idiomatic web loading shimmer. Both paths live in
 * one file so resolution never falls back to the native effect on the web.
 *
 * @remarks
 * - **The band crosses the whole block.** It travelled a fixed −120 → +120 px,
 *   so on a phone card the right 40 % never lit and on a tablet or the Mac most
 *   of the block stayed flat. It now runs from off the left edge to off the
 *   right one, measured with `onLayout`, and widens with the block.
 * - **One shared clock** (`useShimmerClock`): every bar on screen sweeps together.
 * - **Still under Reduce Motion**: the grey block alone, no sweep.
 */
export const SkeletonLoader = ({
  width,
  height,
  borderRadius = radii.md,
  style,
}: SkeletonLoaderProps): React.JSX.Element => {
  const colors = useTheme().colors;
  const shouldReduceMotion = useReduceMotion();
  // Hooks run on every platform (rules of hooks); only native consumes them.
  const clock = useShimmerClock(!isWeb() && !shouldReduceMotion);
  const blockWidth = useSharedValue(ValueConstants.zero);

  const shimmerStyle = useAnimatedStyle(() => {
    const { band, left } = shimmerBand(clock.get(), blockWidth.get());
    return { width: band, transform: [{ translateX: left }] };
  });

  if (isWeb()) {
    WebShimmer.ensureKeyframes();
    return (
      <div
        style={{
          width,
          height,
          borderRadius,
          ...WebShimmer.style(colors.skeleton, colors.skeletonHighlight),
          ...(style as unknown as React.CSSProperties),
        }}
      />
    );
  }

  return (
    <Animated.View
      style={[
        { width, height, borderRadius, backgroundColor: colors.skeleton, overflow: 'hidden' },
        style,
      ]}
      onLayout={(event) => blockWidth.set(event.nativeEvent.layout.width)}
    >
      {shouldReduceMotion ? null : (
        <Animated.View
          style={[
            styles.band,
            { backgroundColor: colors.skeletonHighlight, opacity: opacities.disabledFaint },
            shimmerStyle,
          ]}
        />
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  band: { position: 'absolute', top: ValueConstants.zero, bottom: ValueConstants.zero, left: ValueConstants.zero }, // physical: slides by pixels
});
