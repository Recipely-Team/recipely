import { memo } from 'react';
import { StyleSheet } from 'react-native';
import { ValueConstants } from '@core/constants';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { fontSizes, fontWeights, iconSizes, opacities, radii, spacing } from '@presentation/base/theme';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { CollectionCover } from '@presentation/base/widgets/collections/collection-cover';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { pluralCount, useTranslations } from '@presentation/i18n';

export interface CollectionTileProps {
  collection: CollectionEntity;
  width: number;
  onOpen: (collectionId: string) => void;
}

/** A collection in the strip: square cover, name (two lines at most), recipe count. */
const CollectionTileComponent = ({ collection, width, onOpen }: CollectionTileProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const count = pluralCount(t.recipes.resultsCount, collection.recipeCount);
  return (
    <Pressable
      onPress={() => onOpen(collection.id)}
      accessibilityRole="button"
      accessibilityLabel={`${collection.name}, ${count}`}
      style={({ pressed }) => [styles.tile, { width, opacity: pressed ? opacities.pressedSubtle : opacities.full }]}
    >
      <CollectionCover covers={collection.covers} style={styles.cover} iconSize={iconSizes.brandInline} />
      <SizedText size={fontSizes.medium} weight={fontWeights.bold} numberOfLines={ValueConstants.two}>
        {collection.name}
      </SizedText>
      <SizedText size={fontSizes.caption} color={colors.textSubtle} numberOfLines={ValueConstants.one}>
        {count}
      </SizedText>
    </Pressable>
  );
};

export const CollectionTile = memo(CollectionTileComponent);

const styles = StyleSheet.create({
  tile: { gap: spacing.xs },
  cover: { width: '100%', borderRadius: radii.lg },
});
