import { useCallback, useMemo } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { StoreStatus } from '@application/store/store-status';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { ValueConstants } from '@core/constants';
import { ListConstants } from '@presentation/base/constants';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { useLayout } from '@presentation/base/responsive/use-layout';
import { fontSizes, spacing } from '@presentation/base/theme';
import { failureContent, failureIcon, failureSeverity, failureToastMessage } from '@presentation/base/errors/failure-lookups';
import { ErrorState } from '@presentation/base/widgets/feedback/error-state';
import { FeedFooter } from '@presentation/base/widgets/lists/feed-footer';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import type { AssistantScrollableProps } from '@presentation/base/hooks/assistant/actions/assistant-scrollable-props';
import { useTranslations } from '@presentation/i18n';
import { CreatorProfileSummary } from '@presentation/app/creators/[userId]/body/creator-profile-summary';
import { CreatorRecipeCell } from '@presentation/app/creators/[userId]/items/creator-recipe-cell';
import { CreatorProfileSkeleton } from '@presentation/app/creators/[userId]/items/creator-profile-skeleton';
import { CreatorProfileMetrics } from '@presentation/app/creators/[userId]/model/creator-profile-metrics';
import type { UseCreatorProfileResult } from '@presentation/app/creators/[userId]/model/use-creator-profile-result';

export interface CreatorProfileBodyProps {
  vm: UseCreatorProfileResult;
  scrollable: AssistantScrollableProps;
}

/** An empty cell that keeps a short last row at the grid's column width. */
interface GridFiller {
  readonly filler: true;
  readonly id: string;
}

type GridCell = RecipeSummaryEntity | GridFiller;

const isFiller = (cell: GridCell): cell is GridFiller => 'filler' in cell;
const keyOf = (cell: GridCell): string => cell.id;

/**
 * The creator page below its top bar, by profile state: a spinner, the error
 * with a retry, or the page — summary on top, recipe grid under it, paging as
 * it scrolls and pull-to-refresh throughout. Someone the viewer blocked has no grid.
 */
export const CreatorProfileBody = ({ vm, scrollable }: CreatorProfileBodyProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const { isExpanded } = useLayout();
  const { profileState, recipesState, gridColumns, onOpenRecipe, onToggleSave } = vm;
  const rowGap = isExpanded ? CreatorProfileMetrics.gapExpanded : CreatorProfileMetrics.rowGap;
  const columnGap = isExpanded ? CreatorProfileMetrics.gapExpanded : CreatorProfileMetrics.columnGap;

  const isBlocked = profileState.status === StoreStatus.Loaded && profileState.viewed.isBlockedByMe;
  const cells = useMemo<GridCell[]>(() => {
    if (isBlocked) return [];
    const short = (gridColumns - (vm.recipes.length % gridColumns)) % gridColumns;
    return [...vm.recipes, ...Array.from({ length: short }, (_, index) => ({ filler: true as const, id: `filler-${index}` }))];
  }, [vm.recipes, gridColumns, isBlocked]);

  const renderItem = useCallback(
    ({ item }: { item: GridCell }) =>
      isFiller(item) ? (
        <View style={styles.filler} />
      ) : (
        <CreatorRecipeCell
          recipe={item}
          expanded={isExpanded}
          onOpen={onOpenRecipe}
          onToggleSave={onToggleSave}
        />
      ),
    [isExpanded, onOpenRecipe, onToggleSave],
  );

  if (profileState.status === StoreStatus.Error) {
    const content = failureContent(t, profileState.failure);
    return (
      <ErrorState
        severity={failureSeverity(profileState.failure)}
        icon={failureIcon(profileState.failure)}
        title={content.title}
        body={content.body}
        primaryLabel={t.errors.retry}
        onPrimary={vm.onRefresh}
      />
    );
  }
  if (profileState.status !== StoreStatus.Loaded) {
    return <CreatorProfileSkeleton isExpanded={isExpanded} columns={gridColumns} />;
  }

  const emptyNote =
    recipesState.status === StoreStatus.Error ? failureToastMessage(t, recipesState.failure) : t.creators.noRecipes;

  return (
    <FlatList
      // Explicit: FlatList clips by default on Android, which crashes Fabric (rule R).
      removeClippedSubviews={false}
      {...scrollable}
      key={`recipes-${gridColumns}`}
      data={cells}
      keyExtractor={keyOf}
      numColumns={gridColumns}
      renderItem={renderItem}
      ListHeaderComponent={<CreatorProfileSummary viewed={profileState.viewed} vm={vm} />}
      ListEmptyComponent={
        isBlocked ? undefined : recipesState.status === StoreStatus.Loaded || recipesState.status === StoreStatus.Error ? (
          <SizedText size={fontSizes.body} color={colors.textSubtle} style={styles.note}>
            {emptyNote}
          </SizedText>
        ) : (
          <ActivityIndicator color={colors.primary} style={styles.spinner} />
        )
      }
      columnWrapperStyle={[styles.row, { gap: columnGap }]}
      contentContainerStyle={[styles.content, { gap: rowGap }]}
      refreshControl={
        <RefreshControl refreshing={vm.isPullRefreshing} onRefresh={vm.onRefresh} tintColor={colors.textMuted} colors={[colors.primary]} />
      }
      onEndReached={vm.onEndReached}
      onEndReachedThreshold={ListConstants.endReachedThreshold}
      ListFooterComponent={
        <FeedFooter
          isLoadingMore={recipesState.status === StoreStatus.Loaded && recipesState.isLoadingMore === true}
          failure={recipesState.status === StoreStatus.Loaded ? recipesState.moreFailure : null}
          onRetry={vm.onEndReached}
        />
      }
      initialNumToRender={ListConstants.initialRows}
      maxToRenderPerBatch={ListConstants.rowsPerBatch}
      windowSize={ListConstants.windowSize}
    />
  );
};

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.xxl,
  },
  row: {
    paddingHorizontal: CreatorProfileMetrics.gutter,
  },
  filler: {
    flex: ValueConstants.one,
  },
  spinner: {
    paddingVertical: spacing.xxl,
  },
  note: {
    textAlign: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: CreatorProfileMetrics.gutter,
  },
});
