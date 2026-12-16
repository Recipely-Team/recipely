import { gridTileWidth } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/grid-tile-width';
import { cookedPhotoSizes } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-sizes';
import { spacing } from '@presentation/base/theme';

describe('gridTileWidth', () => {
  it.each([320, 560, 700, 1100])('fills a %i-wide row with whole columns no narrower than the minimum', (row) => {
    const width = gridTileWidth(row);
    const columns = Math.round((row + spacing.md) / (width + spacing.md));
    expect(width).toBeGreaterThanOrEqual(Math.floor(cookedPhotoSizes.gridTileMin));
    expect(columns * width + (columns - 1) * spacing.md).toBeLessThanOrEqual(row);
  });
});
