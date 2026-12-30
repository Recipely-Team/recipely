import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { Numbers } from '@shared-kernel/core';
import { isWeb } from '@infrastructure/constants/platform';
import { RISE_BEZIER } from '@presentation/base/widgets/launch-campaign/launch-campaign-geometry';

const RISE_EASING = Easing.bezier(...RISE_BEZIER);

/**
 * Fades a view in while it rises `offset` dp into place, after `delayMs`. With `isStill` it starts in place.
 *
 * @remarks
 * - **Returns a style**, so the caller just spreads it onto an `Animated.View`.
 */
export const useRiseIn = (
  delayMs: number,
  durationMs: number,
  offset: number,
  isStill: boolean,
): { opacity: Animated.Value; transform: { translateY: Animated.AnimatedInterpolation<number> }[] } => {
  const [progress] = useState(() => new Animated.Value(isStill ? Numbers.one : Numbers.zero));

  useEffect(() => {
    if (isStill) {
      progress.setValue(Numbers.one);
      return undefined;
    }
    const animation = Animated.timing(progress, {
      toValue: Numbers.one,
      delay: delayMs,
      duration: durationMs,
      easing: RISE_EASING,
      useNativeDriver: !isWeb(),
    });
    animation.start();
    return () => animation.stop();
  }, [delayMs, durationMs, isStill, progress]);

  return {
    opacity: progress,
    transform: [{ translateY: progress.interpolate({ inputRange: [Numbers.zero, Numbers.one], outputRange: [offset, Numbers.zero] }) }],
  };
};
