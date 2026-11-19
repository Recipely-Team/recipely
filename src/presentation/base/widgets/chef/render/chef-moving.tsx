import type { ChefLook } from '@domain/chef/chef-look';
import type { ChefFrameType } from '@presentation/base/widgets/chef/model/chef-frame';
import type { ChefMoodType } from '@presentation/base/widgets/chef/model/chef-mood';
import { ChefDrawing } from '@presentation/base/widgets/chef/render/chef-drawing';
import { useChefClock } from '@presentation/base/widgets/chef/render/use-chef-clock';

export interface ChefMovingProps {
  size: number;
  mood: ChefMoodType;
  look: ChefLook;
  frame: ChefFrameType;
}

/** A chef that plays its mood's loops, driven by its own clock (`useChefClock`). */
export const ChefMoving = (props: ChefMovingProps): React.JSX.Element => {
  const clock = useChefClock();
  return <ChefDrawing {...props} clock={clock} />;
};
