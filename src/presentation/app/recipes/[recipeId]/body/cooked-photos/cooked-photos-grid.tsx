import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { CookedPhotoEntity } from '@domain/cooked-photos/cooked-photo-entity';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, controlSizes, fontSizes, fontWeights, opacities, radii, spacing } from '@presentation/base/theme';
import { AddCookedPhotoTile } from '@presentation/app/recipes/[recipeId]/items/cooked-photos/add-cooked-photo-tile';
import { CookedPhotoTile } from '@presentation/app/recipes/[recipeId]/items/cooked-photos/cooked-photo-tile';
import { gridTileWidth } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/grid-tile-width';
import { useTranslations } from '@presentation/i18n';
import { ValueConstants } from '@core/constants';

export interface CookedPhotosGridProps {
  photos: readonly CookedPhotoEntity[];
  userId: string | null;
  hasMore: boolean;
  isLoadingMore: boolean;
  onAdd: () => void;
  onOpen: (index: number) => void;
  onLoadMore: () => void;
}

/** The wide page's photos: whole columns across the content, the next page on a button. */
export const CookedPhotosGrid = (props: CookedPhotosGridProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const [rowWidth, setRowWidth] = useState(ValueConstants.zero);
  const tileWidth = gridTileWidth(rowWidth);

  return (
    <View onLayout={(event) => setRowWidth(event.nativeEvent.layout.width)} style={styles.root}>
      {rowWidth > ValueConstants.zero ? (
        <View style={styles.grid}>
          <AddCookedPhotoTile width={tileWidth} onPress={props.onAdd} />
          {props.photos.map((photo, index) => (
            <CookedPhotoTile key={photo.id} photo={photo} isOwn={photo.isCookedBy(props.userId)} width={tileWidth} onPress={() => props.onOpen(index)} />
          ))}
        </View>
      ) : null}
      {props.hasMore ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: props.isLoadingMore }}
          onPress={props.onLoadMore}
          style={({ pressed }) => [styles.more, { borderColor: colors.border, opacity: pressed ? opacities.pressedStrong : opacities.full }]}
        >
          <SizedText size={fontSizes.medium} weight={fontWeights.semibold} color={colors.textMuted}>
            {props.isLoadingMore ? t.common.loading : t.cookedPhotos.loadMore}
          </SizedText>
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    gap: spacing.lg,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  more: {
    alignSelf: 'center',
    minHeight: controlSizes.touchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg2,
    borderRadius: radii.round,
    borderWidth: borderWidths.hairline,
  },
});
