import { FlatList, StyleSheet, View } from 'react-native';
import type { CookedPhotoEntity } from '@domain/cooked-photos/cooked-photo-entity';
import { ListConstants } from '@presentation/base/constants';
import { spacing } from '@presentation/base/theme';
import { AddCookedPhotoTile } from '@presentation/app/recipes/[recipeId]/items/cooked-photos/add-cooked-photo-tile';
import { CookedPhotoTile } from '@presentation/app/recipes/[recipeId]/items/cooked-photos/cooked-photo-tile';
import { cookedPhotoSizes } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-sizes';

export interface CookedPhotosStripProps {
  photos: readonly CookedPhotoEntity[];
  userId: string | null;
  onAdd: () => void;
  onOpen: (index: number) => void;
  onLoadMore: () => void;
}

const photoKey = (photo: CookedPhotoEntity): string => photo.id;
const Gap = (): React.JSX.Element => <View style={styles.gap} />;

/** The phone's row of photos: it runs off the screen's edge and pages as it is scrolled. */
export const CookedPhotosStrip = ({ photos, userId, onAdd, onOpen, onLoadMore }: CookedPhotosStripProps): React.JSX.Element => (
  <FlatList
    horizontal
    data={photos}
    keyExtractor={photoKey}
    removeClippedSubviews={false}
    initialNumToRender={ListConstants.initialRows}
    maxToRenderPerBatch={ListConstants.rowsPerBatch}
    windowSize={ListConstants.windowSize}
    showsHorizontalScrollIndicator={false}
    style={styles.strip}
    contentContainerStyle={styles.content}
    ListHeaderComponent={<AddCookedPhotoTile width={cookedPhotoSizes.tileWidth} onPress={onAdd} />}
    ListHeaderComponentStyle={styles.add}
    ItemSeparatorComponent={Gap}
    renderItem={({ item, index }) => (
      <CookedPhotoTile photo={item} isOwn={item.isCookedBy(userId)} width={cookedPhotoSizes.tileWidth} onPress={() => onOpen(index)} />
    )}
    onEndReached={onLoadMore}
    onEndReachedThreshold={ListConstants.endReachedThreshold}
  />
);

const styles = StyleSheet.create({
  strip: {
    marginHorizontal: -spacing.lg,
  },
  content: {
    paddingHorizontal: spacing.lg,
  },
  add: {
    marginEnd: spacing.md,
  },
  gap: {
    width: spacing.md,
  },
});
