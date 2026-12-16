import { StyleSheet, View } from 'react-native';
import { SkeletonLoader } from '@presentation/base/widgets/loading/skeleton-loader';
import { radii, spacing } from '@presentation/base/theme';
import { cookedPhotoSizes } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-sizes';

const TILES = ['first', 'second', 'third'] as const;

/** Three tiles while the first page loads; the fourth would run off a phone. */
export const CookedPhotosSkeleton = (): React.JSX.Element => (
  <View style={styles.row}>
    {TILES.map((tile) => (
      <SkeletonLoader key={tile} width={cookedPhotoSizes.tileWidth} height={cookedPhotoSizes.tileWidth / cookedPhotoSizes.photoRatio} borderRadius={radii.lg} />
    ))}
  </View>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    overflow: 'hidden',
  },
});
