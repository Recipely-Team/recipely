import { useCallback } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { ShoppingListSkeleton } from '@presentation/app/shopping-list/items/shopping-list-skeleton';
import { FlashList } from '@shopify/flash-list';
import { ValueConstants } from '@core/constants';
import { StoreStatus } from '@application/store/store-status';
import type { ShoppingItemEntity } from '@domain/shopping/items/shopping-item-entity';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import type { AssistantScrollableProps } from '@presentation/base/hooks/assistant/actions/assistant-scrollable-props';
import { SharedThing } from '@application/households/shared-thing';
import { useSignedInUserId } from '@presentation/base/hooks/auth/use-signed-in-user-id';
import { useHousehold } from '@presentation/base/hooks/household/use-household';
import { HouseholdStrip } from '@presentation/base/widgets/household/household-strip';
import { ListConstants } from '@presentation/base/constants/list-constants';
import { ErrorState } from '@presentation/base/widgets/feedback/error-state';
import { SeverityType } from '@presentation/base/theme/colors/surfaces/severity-type';
import { FeedFooter } from '@presentation/base/widgets/lists/feed-footer';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { spacing } from '@presentation/base/theme';
import type { UseShoppingListResult } from '@presentation/app/shopping-list/model/use-shopping-list-result';
import type { ShoppingRow } from '@presentation/app/shopping-list/model/shopping-row';
import { ShoppingAddField } from '@presentation/app/shopping-list/body/shopping-add-field';
import { ShoppingListActions } from '@presentation/app/shopping-list/body/shopping-list-actions';
import { ShoppingItemRow } from '@presentation/app/shopping-list/items/shopping-item-row';
import { useTranslations } from '@presentation/i18n';

export interface ShoppingListBodyProps {
  vm: UseShoppingListResult;
  scrollable: AssistantScrollableProps;
  onEdit: (item: ShoppingItemEntity) => void;
}

/**
 * The loaded list: the add field and the clears above, what is to buy aisle
 * by aisle, then "Completed", the next page on scroll and pull-to-refresh. A FlashList: rows
 * are recycled, and `getItemType` keeps a heading's view out of an item's.
 * `renderRow` and `keyExtractor` keep their identity so the memoised rows hold.
 */
export const ShoppingListBody = ({ vm, scrollable, onEdit }: ShoppingListBodyProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const list = vm.list;
  const copy = t.shopping;
  const { onToggle, onRemove } = vm;
  const viewerId = useSignedInUserId();
  const household = useHousehold();
  const renderRow = useCallback(
    ({ item: row }: { item: ShoppingRow }): React.JSX.Element =>
      row.kind === 'heading' ? (
        <ThemedText variant="label" muted accessibilityRole="header" style={styles.heading}>
          {`${row.title} (${String(row.count)})`}
        </ThemedText>
      ) : (
        <ShoppingItemRow item={row.item} onToggle={onToggle} onEdit={onEdit} onRemove={onRemove} addedBy={household?.addedBy(row.item.addedBy, viewerId) ?? null} />
      ),
    [household, onToggle, onEdit, onRemove, viewerId],
  );
  return (
    <FlashList
      {...scrollable}
      data={vm.rows}
      keyExtractor={rowKey}
      getItemType={rowType}
      renderItem={renderRow}
      ItemSeparatorComponent={Separator}
      ListHeaderComponent={
        <View style={styles.header}>
          <HouseholdStrip of={SharedThing.Shopping} />
          <ShoppingAddField />
          <ShoppingListActions checkedCount={vm.checkedCount} itemCount={vm.items.length} onAsk={vm.onAskConfirm} />
        </View>
      }
      ListEmptyComponent={
        list.status === StoreStatus.Loaded ? (
          <ErrorState icon="cart-outline" severity={SeverityType.Neutral} title={copy.emptyTitle} body={copy.emptyBody} />
        ) : (
          <ShoppingListSkeleton />
        )
      }
      ListFooterComponent={
        <FeedFooter
          isLoadingMore={list.status === StoreStatus.Loaded && list.isLoadingMore}
          failure={list.status === StoreStatus.Loaded ? list.moreFailure : null}
          onRetry={vm.onEndReached}
        />
      }
      refreshControl={<RefreshControl refreshing={vm.isRefreshing} onRefresh={vm.onRefresh} tintColor={colors.primary} />}
      onEndReached={vm.onEndReached}
      onEndReachedThreshold={ListConstants.endReachedThreshold}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.content}
    />
  );
};

const Separator = (): React.JSX.Element => <View style={styles.separator} />;
const rowKey = (row: ShoppingRow): string => row.key;
const rowType = (row: ShoppingRow): string => row.kind;

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing.xxl, flexGrow: ValueConstants.one },
  header: { gap: spacing.md, marginBottom: spacing.md },
  heading: { marginTop: spacing.sm },
  separator: { height: spacing.sm },
});
