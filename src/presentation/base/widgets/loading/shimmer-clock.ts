import { useEffect } from 'react';
import { cancelAnimation, makeMutable, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { durations } from '@presentation/base/theme';
import { ValueConstants } from '@core/constants';

/** 0 → 1 across one sweep; every skeleton on screen reads the same value. */
const clock = makeMutable(ValueConstants.zero);
let runningFor = ValueConstants.zero;

/**
 * The one clock every skeleton shimmer reads.
 *
 * @remarks
 * - **One animation, not one per bar.** A loading page is a dozen grey bars;
 *   each ran its own repeating animation, out of step with its neighbours and
 *   each a separate update on the UI thread. Now the bars sweep together.
 * - **Runs only while a moving skeleton is mounted**, and stops with the last.
 * - **Still under Reduce Motion**: a caller passes `isMoving: false` and the
 *   clock is not started for it.
 */
export const useShimmerClock = (isMoving: boolean): SharedValue<number> => {
  useEffect(() => {
    if (!isMoving) return undefined;
    runningFor += ValueConstants.one;
    if (runningFor === ValueConstants.one) {
      clock.set(ValueConstants.zero);
      clock.set(withRepeat(withTiming(ValueConstants.one, { duration: durations.shimmer }), ValueConstants.minusOne, false));
    }
    return () => {
      runningFor -= ValueConstants.one;
      if (runningFor === ValueConstants.zero) cancelAnimation(clock);
    };
  }, [isMoving]);
  return clock;
};
