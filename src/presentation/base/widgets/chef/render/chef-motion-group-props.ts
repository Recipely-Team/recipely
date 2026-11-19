import type { SharedValue } from 'react-native-reanimated';
import type { ChefKeyframe } from '@presentation/base/widgets/chef/motion/chef-keyframe';
import type { ChefTrack } from '@presentation/base/widgets/chef/motion/chef-track';

/** What a motion group of the chef needs, on phones (`.tsx`) and on the web (`.web.tsx`). */
export interface ChefMotionGroupProps {
  /** The chef's UI-thread clock; the web version reads the shared `chefTicker` instead. */
  clock: SharedValue<number>;
  track: ChefTrack | undefined;
  rest: Omit<ChefKeyframe, 'at'> | undefined;
  origin: readonly [number, number] | undefined;
  children: React.ReactNode;
}
