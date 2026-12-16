import { ActivityIndicator, FlatList, RefreshControl, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StoreStatus } from '@application/store/store-status';
import type { BlockedPersonEntity } from '@domain/blocks/blocked-person-entity';
import { ListConstants } from '@presentation/base/constants';
import { failureContent, failureIcon, failureSeverity } from '@presentation/base/errors/failure-lookups';
import type { AssistantScrollableProps } from '@presentation/base/hooks/assistant/actions/assistant-scrollable-props';
import { ErrorState } from '@presentation/base/widgets/feedback/error-state';
import { FeedFooter } from '@presentation/base/widgets/lists/feed-footer';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { spacing } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';
import type { useBlockedPeople } from '@presentation/app/blocked/hooks/use-blocked-people';
import { BlockedPeopleEmpty } from '@presentation/app/blocked/body/blocked-people-empty';
import { BlockedPersonRow } from '@presentation/app/blocked/items/blocked-person-row';

export interface BlockedPeopleListProps {
  vm: ReturnType<typeof useBlockedPeople>;
  scrollable: AssistantScrollableProps;
}

const keyOf = (person: BlockedPersonEntity): string => person.id;

/** The page under its bar: a spinner, the error with a retry, or the people, paged on scroll. */
export const BlockedPeopleList = ({ vm, scrollable }: BlockedPeopleListProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const insets = useSafeAreaInsets();
  const { list } = vm;

  if (list.status === StoreStatus.Error) {
    const content = failureContent(t, list.failure);
    return (
      <ErrorState
        icon={failureIcon(list.failure)}
        severity={failureSeverity(list.failure)}
        title={content.title}
        body={content.body}
        primaryLabel={t.errors.retry}
        onPrimary={vm.onRetry}
      />
    );
  }
  if (list.status !== StoreStatus.Loaded) return <ActivityIndicator color={colors.primary} style={styles.spinner} />;

  return (
    <FlatList
      // Explicit: FlatList clips by default on Android, which crashes Fabric (rule R).
      removeClippedSubviews={false}
      initialNumToRender={ListConstants.initialRows}
      maxToRenderPerBatch={ListConstants.rowsPerBatch}
      windowSize={ListConstants.windowSize}
      {...scrollable}
      data={list.items}
      keyExtractor={keyOf}
      renderItem={({ item }) => <BlockedPersonRow person={item} isPending={vm.pendingId === item.id} onUnblock={vm.unblock} />}
      ListEmptyComponent={BlockedPeopleEmpty}
      refreshControl={<RefreshControl refreshing={vm.isPullRefreshing} onRefresh={vm.onRefresh} tintColor={colors.textMuted} colors={[colors.primary]} />}
      onEndReached={vm.onEndReached}
      onEndReachedThreshold={ListConstants.endReachedThreshold}
      ListFooterComponent={<FeedFooter isLoadingMore={list.isLoadingMore} failure={list.moreFailure} onRetry={vm.onEndReached} />}
      contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: insets.bottom + spacing.xxl }}
    />
  );
};

const styles = StyleSheet.create({
  spinner: { paddingVertical: spacing.xxl },
});
