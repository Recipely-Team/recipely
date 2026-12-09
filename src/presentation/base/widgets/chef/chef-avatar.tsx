import type { SharedValue } from 'react-native-reanimated';
import type { ChefLook } from '@domain/chef/chef-look';
import { defaultChefLook } from '@domain/chef/default-chef-look';
import { useReduceMotion } from '@presentation/base/hooks/accessibility/use-reduce-motion';
import { ChefFrame, type ChefFrameType } from '@presentation/base/widgets/chef/model/chef-frame';
import { ChefMood, type ChefMoodType } from '@presentation/base/widgets/chef/model/chef-mood';
import { ChefMoving } from '@presentation/base/widgets/chef/render/chef-moving';
import { ChefStill } from '@presentation/base/widgets/chef/render/chef-still';

export interface ChefAvatarProps {
  /** Width in points; a full-body chef is taller than wide. */
  size: number;
  mood?: ChefMoodType;
  look?: ChefLook;
  frame?: ChefFrameType;
  /** False for portraits (a transcript avatar, a wardrobe tile): the chef holds its pose. */
  isAnimated?: boolean;
  /** The live voice level while speaking; a moving chef's mouth follows it (lip-sync). */
  voice?: SharedValue<number> | null;
}

/**
 * The Recipely chef — the assistant's character — in one mood and one outfit.
 *
 * @remarks
 * - **Drawn from data.** `chefScene` builds the drawing and `chefMotion` its
 *   loops (`ChefDrawing`), so a game can draw the same chef from the same data.
 * - **Moving or still are different components.** A still chef (`ChefStill`)
 *   mounts no clock and no animated group and redraws only when its outfit
 *   changes; a moving one (`ChefMoving`) ticks at `ChefMotionPace`.
 * - **Still under Reduce Motion**: every group holds its pose, and a speaking
 *   chef keeps its mouth half open so speaking still reads as speaking.
 */
export const ChefAvatar = ({ size, mood = ChefMood.Idle, look = defaultChefLook, frame = ChefFrame.Bust, isAnimated = true, voice = null }: ChefAvatarProps): React.JSX.Element => {
  const shouldReduceMotion = useReduceMotion();
  return isAnimated && !shouldReduceMotion ? (
    <ChefMoving size={size} mood={mood} look={look} frame={frame} voice={voice} />
  ) : (
    <ChefStill size={size} mood={mood} look={look} frame={frame} />
  );
};
