import { memo } from 'react';
import type { ChefLook } from '@domain/chef/chef-look';
import type { ChefFrameType } from '@presentation/base/widgets/chef/model/chef-frame';
import type { ChefMoodType } from '@presentation/base/widgets/chef/model/chef-mood';
import { ChefDrawing } from '@presentation/base/widgets/chef/render/chef-drawing';

export interface ChefStillProps {
  size: number;
  mood: ChefMoodType;
  look: ChefLook;
  frame: ChefFrameType;
}

const isSameChef = (a: ChefStillProps, b: ChefStillProps): boolean =>
  a.size === b.size &&
  a.mood === b.mood &&
  a.frame === b.frame &&
  a.look.aura === b.look.aura &&
  a.look.hat === b.look.hat &&
  a.look.top === b.look.top &&
  a.look.apron === b.look.apron &&
  a.look.accessory === b.look.accessory;

const ChefStillDrawing = (props: ChefStillProps): React.JSX.Element => <ChefDrawing {...props} clock={null} />;

/**
 * A chef holding its pose: plain SVG, no clock, no animated groups.
 *
 * @remarks
 * - **`memo` compared by outfit value (escape hatch, rule 8).** Callers build a
 *   new look object each render (a wardrobe tile is "the current look with this
 *   item on"), so the compiler's reference checks would redraw every chef in the
 *   grid on every tap; a still chef only redraws when what it wears changes.
 */
export const ChefStill = memo(ChefStillDrawing, isSameChef);
