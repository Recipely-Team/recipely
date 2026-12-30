import { Chars } from '@shared-kernel/core';
import { useId } from 'react';
import { View } from 'react-native';
import Svg from 'react-native-svg';
import type { SharedValue } from 'react-native-reanimated';
import type { ChefLook } from '@domain/chef/chef-look';
import { chefScene } from '@presentation/base/widgets/chef/art/scene-geometry';
import { ChefFrame, type ChefFrameType } from '@presentation/base/widgets/chef/model/chef-frame';
import { chefGeometry } from '@presentation/base/widgets/chef/model/chef-geometry';
import type { ChefMoodType } from '@presentation/base/widgets/chef/model/chef-mood';
import { chefMotion } from '@presentation/base/widgets/chef/motion/chef-motion-animation';
import { ChefDefs } from '@presentation/base/widgets/chef/render/chef-defs';
import { ChefNodeView } from '@presentation/base/widgets/chef/render/chef-node-view';

export interface ChefDrawingProps {
  size: number;
  mood: ChefMoodType;
  look: ChefLook;
  frame: ChefFrameType;
  /** The moving chef's clock; null draws the chef still, with nothing animated. */
  clock: SharedValue<number> | null;
  /** The live voice level while speaking; absent, the mouth keeps its talk loop. */
  voice?: SharedValue<number> | null;
}

/**
 * The chef's SVG: `chefScene` for the drawing, `chefMotion` for its loops when it moves.
 *
 * @remarks
 * - **Decorative to screen readers.** The surface around it says what the
 *   assistant is doing; the chef only shows it.
 */
export const ChefDrawing = ({ size, mood, look, frame, clock, voice = null }: ChefDrawingProps): React.JSX.Element => {
  const prefix = `chef${useId().replace(/[^a-zA-Z0-9]/g, Chars.empty)}`;
  const scene = chefScene(look, mood);
  const motion = chefMotion(mood);
  const isBust = frame === ChefFrame.Bust;
  const height = isBust ? size : size * chefGeometry.fullAspect;
  return (
    <View style={{ width: size, height }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
      <Svg width={size} height={height} viewBox={isBust ? chefGeometry.viewBox.bust : chefGeometry.viewBox.full}>
        <ChefDefs gradients={scene.gradients} prefix={prefix} />
        <ChefNodeView node={scene.root} context={{ prefix, clock, voice, tracks: clock === null ? null : motion.tracks, rest: motion.rest }} />
      </Svg>
    </View>
  );
};
