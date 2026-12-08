import { useSyncExternalStore } from 'react';
import { G } from 'react-native-svg';
import { ValueConstants } from '@core/constants';
import { sampleTrack } from '@presentation/base/widgets/chef/motion/sample-track-animation';
import { poseTransform, restPose } from '@presentation/base/widgets/chef/motion/rest-pose-animation';
import { chefTicker } from '@presentation/base/widgets/chef/render/chef-ticker';
import type { ChefMotionGroupProps } from '@presentation/base/widgets/chef/render/chef-motion-group-props';

const STILL = (): number => ValueConstants.zero;
const NEVER = (): (() => void) => () => undefined;

/**
 * A group of the chef that follows one animation track (web).
 *
 * @remarks
 * - **A plain SVG `transform` attribute.** Reanimated's animated props on an SVG
 *   group end up in the DOM style on the web, which throws ("Failed to set an
 *   indexed property on CSSStyleDeclaration") and took the whole page down.
 * - **Time comes from `chefTicker`**, one shared loop at `ChefMotionPace`; a group
 *   without a track never subscribes. Its children are the same elements every
 *   tick, so React skips them.
 * - **The server renders the rest pose** (`STILL` as the server snapshot): the
 *   static web export has no clock, and without it the /chef page failed to export.
 */
export const ChefMotionGroup = ({ track, rest, origin, children }: ChefMotionGroupProps): React.JSX.Element => {
  const isMoving = track !== undefined;
  const now = useSyncExternalStore(isMoving ? chefTicker.subscribe : NEVER, isMoving ? chefTicker.now : STILL, STILL);
  const resting = restPose(rest);
  const pose = track === undefined ? resting : sampleTrack(track, resting, now);
  return (
    <G transform={poseTransform(origin, pose)} opacity={pose.opacity}>
      {children}
    </G>
  );
};
