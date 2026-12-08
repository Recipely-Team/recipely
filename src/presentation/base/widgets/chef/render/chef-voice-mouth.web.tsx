import { ChefMotionGroup } from '@presentation/base/widgets/chef/render/chef-motion-group';
import type { ChefVoiceMouthProps } from '@presentation/base/widgets/chef/render/chef-voice-mouth-props';

/** On the web the speaking mouth keeps its talk loop; the voice level drives it on phones only. */
export const ChefVoiceMouth = ({ clock, track, rest, origin, children }: ChefVoiceMouthProps): React.JSX.Element => (
  <ChefMotionGroup clock={clock} track={track} rest={rest} origin={origin}>
    {children}
  </ChefMotionGroup>
);
