import { ValueConstants } from '@core/constants';
import { useFrameCallback, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { ChefMotionPace } from '@presentation/base/widgets/chef/model/chef-motion-pace';

/**
 * Milliseconds since this chef started moving, on the UI thread.
 *
 * @remarks
 * - **One clock per moving chef**, read by every animated group of it; nothing
 *   runs on the JS thread while the chef animates. A still chef has no clock.
 * - **Ticks at `ChefMotionPace`**, not every screen frame: each tick commits every
 *   animated group of the chef, and the assistant's chef never leaves the screen.
 */
export const useChefClock = (): SharedValue<number> => {
  const clock = useSharedValue<number>(ValueConstants.zero);
  const frameMs = ChefMotionPace.frameMs;
  useFrameCallback((frame) => {
    const now = frame.timeSinceFirstFrame;
    if (now - clock.get() >= frameMs) clock.set(now);
  });
  return clock;
};
