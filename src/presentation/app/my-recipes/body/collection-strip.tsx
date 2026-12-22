import { CharConstants } from '@core/constants';
import { FlatList, StyleSheet, View } from 'react-native';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import { ListConstants } from '@presentation/base/constants';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { collectionSizes, controlSizes, fontSizes, fontWeights, opacities, spacing } from '@presentation/base/theme';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { CollectionNameSheet } from '@presentation/base/widgets/collections/collection-name-sheet';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { CollectionTile } from '@presentation/app/my-recipes/items/collection-tile';
import { NewCollectionTile } from '@presentation/app/my-recipes/items/new-collection-tile';
import { useCollectionStrip } from '@presentation/app/my-recipes/hooks/use-collection-strip';
import { GRID_CELL_INSET } from '@presentation/app/my-recipes/model/grid-metrics';
import { useTranslations } from '@presentation/i18n';

export interface CollectionStripProps {
  isExpanded: boolean;
}

/** Sentinel row for the New collection tile, first in the strip. */
const NEW_TILE = 'new';
type StripRow = CollectionEntity | typeof NEW_TILE;
const keyOf = (row: StripRow): string => (row === NEW_TILE ? NEW_TILE : row.id);

/**
 * Collections, above the saved grid: a sideways strip on a phone (tile 120), wrapped
 * tiles on an expanded width (tile 168). The first tile always makes a new collection.
 */
export const CollectionStrip = ({ isExpanded }: CollectionStripProps): React.JSX.Element | null => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const strip = useCollectionStrip();
  if (!strip.isLoaded) return null;
  const width = isExpanded ? collectionSizes.tileWide : collectionSizes.tilePhone;
  const rows: readonly StripRow[] = [NEW_TILE, ...strip.collections];
  const renderRow = (row: StripRow): React.JSX.Element =>
    row === NEW_TILE ? (
      <NewCollectionTile key={NEW_TILE} width={width} onPress={strip.startNaming} />
    ) : (
      <CollectionTile key={row.id} collection={row} width={width} onOpen={strip.open} />
    );

  return (
    <View style={[styles.root, isExpanded ? styles.inset : null]}>
      <SizedText size={fontSizes.heading} weight={fontWeights.bold} accessibilityRole="header" style={styles.title}>
        {t.collections.title}
      </SizedText>
      {isExpanded ? (
        <View>
          <View style={styles.wrap}>{rows.map(renderRow)}</View>
          {strip.hasMore ? (
            <Pressable
              onPress={strip.loadMore}
              accessibilityRole="button"
              style={({ pressed }) => [styles.more, { opacity: pressed ? opacities.pressed : opacities.full }]}
            >
              <SizedText size={fontSizes.medium} weight={fontWeights.semibold} color={colors.primary}>
                {t.collections.seeAll}
              </SizedText>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <FlatList
          horizontal
          data={rows}
          keyExtractor={keyOf}
          renderItem={({ item }) => renderRow(item)}
          showsHorizontalScrollIndicator={false}
          removeClippedSubviews={false}
          initialNumToRender={ListConstants.initialRows}
          maxToRenderPerBatch={ListConstants.rowsPerBatch}
          windowSize={ListConstants.windowSize}
          onEndReached={strip.loadMore}
          onEndReachedThreshold={ListConstants.endReachedThreshold}
          style={styles.bleed}
          contentContainerStyle={styles.row}
        />
      )}
      <CollectionNameSheet
        visible={strip.isNaming}
        title={t.collections.newCollection}
        confirmLabel={t.collections.create}
        initialName={CharConstants.empty}
        onSubmit={strip.create}
        onClose={strip.stopNaming}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { gap: spacing.sm, paddingBottom: spacing.md },
  title: { paddingTop: spacing.md },
  // The wide grid's cells pad half the gutter; the strip lines up with them.
  inset: { paddingHorizontal: GRID_CELL_INSET },
  bleed: { marginHorizontal: -spacing.lg },
  row: { gap: spacing.md, paddingHorizontal: spacing.lg },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg },
  more: { alignSelf: 'flex-start', paddingTop: spacing.sm, minHeight: controlSizes.touchTarget, justifyContent: 'center' },
});
