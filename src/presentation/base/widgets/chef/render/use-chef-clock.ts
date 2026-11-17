import { ValueConstants } from '@core/constants';
import { useFrameCallback, useSharedValue, type SharedValue } from 'react-native-reanimated';

/**
 * Milliseconds since this chef started moving, on the UI thread.
 *
 * @remarks
 * - **One clock per chef**, read by every animated group of it; nothing runs on
 *   the JS thread while the chef animates.
 * - **Stopped when still** (reduced motion, or a transcript portrait), so a
 *   still chef costs no frames at all.
 */
export const useChefClock = (isRunning: boolean): SharedValue<number> => {
  const clock = useSharedValue<number>(ValueConstants.zero);
  useFrameCallback((frame) => {
    clock.set(frame.timeSinceFirstFrame);
  }, isRunning);
  return clock;
};
