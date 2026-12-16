import { spacing } from '@presentation/base/theme';
import { cookedPhotoSizes } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-sizes';
import { ValueConstants } from '@core/constants';

/** How wide each tile is so whole columns, none narrower than the minimum, fill `rowWidth`. */
export const gridTileWidth = (rowWidth: number): number => {
  const gap = spacing.md;
  const columns = Math.max(ValueConstants.one, Math.floor((rowWidth + gap) / (cookedPhotoSizes.gridTileMin + gap)));
  return Math.floor((rowWidth - gap * (columns - ValueConstants.one)) / columns);
};
