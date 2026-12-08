import type { SharedValue } from 'react-native-reanimated';
import type { ChefMotionGroupProps } from '@presentation/base/widgets/chef/render/chef-motion-group-props';

/** The speaking mouth, on phones (`.tsx`) and on the web (`.web.tsx`). */
export interface ChefVoiceMouthProps extends ChefMotionGroupProps {
  /** The live voice level, 0 (silence) to 1. */
  voice: SharedValue<number>;
}
