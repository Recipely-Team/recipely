import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useStore } from 'zustand';
import Ionicons from '@expo/vector-icons/Ionicons';
import { CharConstants, ValueConstants } from '@core/constants';
import type { CollectionChoice } from '@domain/collections/collection-choice';
import { StoreStatus } from '@application/store/store-status';
import { useStores } from '@presentation/bootstrap/use-stores';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { ListConstants } from '@presentation/base/constants';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, collectionSizes, iconSizes, radii, spacing } from '@presentation/base/theme';
import { PrimaryButton } from '@presentation/base/widgets/buttons/primary-button';
import { FeedFooter } from '@presentation/base/widgets/lists/feed-footer';
import { BottomSheet } from '@presentation/base/widgets/sheets/bottom-sheet';
import { CollectionCover } from '@presentation/base/widgets/collections/collection-cover';
import { CollectionNameForm } from '@presentation/base/widgets/collections/collection-name-form';
import { SaveToRow } from '@presentation/base/widgets/collections/save-to-row';
import { pluralCount, useTranslations } from '@presentation/i18n';

const keyOf = (choice: CollectionChoice): string => choice.collection.id;
const NO_CHOICES: readonly CollectionChoice[] = [];

/**
 * Save to — which collections hold the recipe just saved. Mounted once in the root layout;
 * `saveToStore` opens it (a bottom sheet on a phone, a centred dialog on the web).
 *
 * @remarks
 * - **Saved is always on**: every recipe in a collection is saved; the row only says so.
 * - **A tick saves at once**; Done only closes.
 * - **New collection swaps the body for the name form** instead of stacking a second sheet,
 *   and the made collection comes back ticked.
 */
export const SaveToSheet = (): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const { saveToStore } = useStores();
  const isOpen = useStore(saveToStore, (s) => s.isOpen);
  const recipeId = useStore(saveToStore, (s) => s.recipeId);
  const choices = useStore(saveToStore, (s) => s.choices);
  const pending = useStore(saveToStore, (s) => s.pending);
  const [namingFor, setNamingFor] = useState<string | null>(null);
  const isNaming = namingFor !== null && namingFor === recipeId;
  const items = choices.status === StoreStatus.Loaded ? choices.items : NO_CHOICES;
  const close = (): void => {
    setNamingFor(null);
    saveToStore.getState().close();
  };
  const toggle = (collectionId: string): void => {
    void saveToStore.getState().toggle(collectionId).then((failure) => {
      if (failure !== null) showErrorToast(failure);
    });
  };
  const thumb = (node: React.JSX.Element): React.JSX.Element => <View style={styles.thumb}>{node}</View>;

  const header = (
    <View>
      <SaveToRow
        name={t.collections.allSaved}
        detail={t.collections.allSavedNote}
        isChecked
        disabled
        leading={thumb(
          <View style={[styles.badge, { backgroundColor: colors.chipBackground }]}>
            <Ionicons name="bookmark" size={iconSizes.xl} color={colors.primary} />
          </View>,
        )}
      />
      <View style={[styles.divider, { backgroundColor: colors.border }]} />
    </View>
  );
  const footerRow = (
    <View>
      {choices.status === StoreStatus.Loaded ? (
        <FeedFooter isLoadingMore={choices.isLoadingMore} failure={choices.moreFailure} onRetry={() => void saveToStore.getState().loadMore()} />
      ) : (
        <FeedFooter isLoadingMore={choices.status === StoreStatus.Loading} failure={choices.status === StoreStatus.Error ? choices.failure : null} onRetry={() => recipeId !== null && void saveToStore.getState().open(recipeId)} />
      )}
      <SaveToRow
        name={t.collections.newCollection}
        detail={t.collections.nameHint}
        isChecked={false}
        onPress={() => setNamingFor(recipeId)}
        leading={thumb(
          <View style={[styles.badge, styles.dashed, { borderColor: colors.primary, backgroundColor: colors.chipBackground }]}>
            <Ionicons name="add" size={iconSizes.xxl} color={colors.primary} />
          </View>,
        )}
      />
    </View>
  );

  return (
    <BottomSheet
      visible={isOpen}
      title={isNaming ? t.collections.newCollection : t.collections.saveTo}
      onClose={close}
      showCloseButton
      dialogMaxWidth={collectionSizes.dialogMaxWidth}
      scrollsItself={!isNaming}
      contentKey={isNaming ? 'name' : 'list'}
      footer={isNaming ? undefined : <PrimaryButton label={t.collections.done} onPress={close} />}
    >
      {isNaming ? (
        <CollectionNameForm
          initialName={CharConstants.empty}
          confirmLabel={t.collections.create}
          onCancel={() => setNamingFor(null)}
          onSubmit={async (name) => {
            const result = await saveToStore.getState().createAndFile(name);
            if (!result.ok) return result.failure;
            setNamingFor(null);
            return null;
          }}
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={keyOf}
          removeClippedSubviews={false}
          initialNumToRender={ListConstants.initialRows}
          maxToRenderPerBatch={ListConstants.rowsPerBatch}
          windowSize={ListConstants.windowSize}
          onEndReached={() => void saveToStore.getState().loadMore()}
          onEndReachedThreshold={ListConstants.endReachedThreshold}
          ListHeaderComponent={header}
          ListFooterComponent={footerRow}
          renderItem={({ item }) => (
            <SaveToRow
              name={item.collection.name}
              detail={pluralCount(t.recipes.resultsCount, item.collection.recipeCount)}
              isChecked={item.holdsRecipe}
              disabled={pending.has(item.collection.id)}
              onPress={() => toggle(item.collection.id)}
              leading={thumb(<CollectionCover covers={item.collection.covers} style={styles.cover} iconSize={iconSizes.xl} />)}
            />
          )}
        />
      )}
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  thumb: { width: collectionSizes.rowCover, height: collectionSizes.rowCover },
  cover: { width: collectionSizes.rowCover, borderRadius: radii.md },
  badge: { flex: ValueConstants.one, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center' },
  dashed: { borderWidth: borderWidths.thin, borderStyle: 'dashed' },
  divider: { height: borderWidths.hairline, marginVertical: spacing.xs },
});
