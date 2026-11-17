import { useId } from 'react';
import { View } from 'react-native';
import Svg from 'react-native-svg';
import type { ChefLook } from '@domain/chef/chef-look';
import { defaultChefLook } from '@domain/chef/default-chef-look';
import { useReduceMotion } from '@presentation/base/hooks/accessibility/use-reduce-motion';
import { chefScene } from '@presentation/base/widgets/chef/art/scene-geometry';
import { ChefFrame, type ChefFrameType } from '@presentation/base/widgets/chef/model/chef-frame';
import { chefGeometry } from '@presentation/base/widgets/chef/model/chef-geometry';
import { ChefMood, type ChefMoodType } from '@presentation/base/widgets/chef/model/chef-mood';
import { chefMotion } from '@presentation/base/widgets/chef/motion/chef-motion-animation';
import { ChefDefs } from '@presentation/base/widgets/chef/render/chef-defs';
import { ChefNodeView } from '@presentation/base/widgets/chef/render/chef-node-view';
import { useChefClock } from '@presentation/base/widgets/chef/render/use-chef-clock';

export interface ChefAvatarProps {
  /** Width in points; a full-body chef is taller than wide. */
  size: number;
  mood?: ChefMoodType;
  look?: ChefLook;
  frame?: ChefFrameType;
  /** False for portraits (a transcript avatar): the chef holds its pose. */
  isAnimated?: boolean;
}

/**
 * The Recipely chef — the assistant's character — in one mood and one outfit.
 *
 * @remarks
 * - **Drawn from data.** `chefScene` builds the drawing and `chefMotion` its
 *   loops; this component only puts them on screen, so a game can draw the same
 *   chef from the same data.
 * - **Still under Reduce Motion**: every group holds its pose, and a speaking
 *   chef keeps its mouth half open so speaking still reads as speaking.
 * - **Decorative to screen readers.** The surface around it says what the
 *   assistant is doing; the chef only shows it.
 */
export const ChefAvatar = ({ size, mood = ChefMood.Idle, look = defaultChefLook, frame = ChefFrame.Bust, isAnimated = true }: ChefAvatarProps): React.JSX.Element => {
  const prefix = `chef${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const shouldReduceMotion = useReduceMotion();
  const isMoving = isAnimated && !shouldReduceMotion;
  const clock = useChefClock(isMoving);
  const scene = chefScene(look, mood);
  const motion = chefMotion(mood);
  const isBust = frame === ChefFrame.Bust;
  const height = isBust ? size : size * chefGeometry.fullAspect;
  return (
    <View style={{ width: size, height }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
      <Svg width={size} height={height} viewBox={isBust ? chefGeometry.viewBox.bust : chefGeometry.viewBox.full}>
        <ChefDefs gradients={scene.gradients} prefix={prefix} />
        <ChefNodeView node={scene.root} context={{ prefix, clock, tracks: isMoving ? motion.tracks : null, rest: motion.rest }} />
      </Svg>
    </View>
  );
};
