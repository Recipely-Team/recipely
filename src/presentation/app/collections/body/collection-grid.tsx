import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { ValueConstants } from '@core/constants';
import type { Failure } from '@core/failure';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { ListConstants } from '@presentation/base/constants';
import { failureContent, failureIcon, failureSeverity } from '@presentation/base/errors/failure-lookups';
import type { AssistantScrollableProps } from '@presentation/base/hooks/assistant/actions/assistant-scrollable-props';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { spacing } from '@presentation/base/theme';
import { ErrorState } from '@presentation/base/widgets/feedback/error-state';
import { FeedFooter } from '@presentation/base/widgets/lists/feed-footer';
import { CollectionEmpty } from '@presentation/app/collections/body/collection-empty';
import { CollectionRecipeTile } from '@presentation/app/collections/items/collection-recipe-tile';
import { useTranslations } from '@presentation/i18n';

export interface CollectionGridProps {
  recipes: readonly RecipeSummaryEntity[];
  columns: number;
  isLoadingFirst: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  loadFailure: Failure | null;
  moreFailure: Failure | null;
  scrollable: AssistantScrollableProps;
  onOpen: (recipeId: string) => void;
  onToggleSave: (recipeId: string) => void;
  onLoadMore: () => void;
  onRefresh: () => void;
  onBrowse: () => void;
  /** Shown for an empty grid while searching, instead of "nothing here yet". */
  noMatches: React.JSX.Element | null;
}

const idKey = (recipe: RecipeSummaryEntity): string => recipe.id;

/** The collection's recipes: two across on a phone, three on an expanded width; paged on scroll. */
export const CollectionGrid = (props: CollectionGridProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const { recipes, columns, isLoadingFirst, loadFailure } = props;
  const refreshControl = <RefreshControl refreshing={false} onRefresh={props.onRefresh} tintColor={colors.textMuted} colors={[colors.primary]} />;

  // A failed header read shows here too, with Retry, so a dropped connection never reads as "gone".
  if (loadFailure !== null && recipes.length === ValueConstants.zero) {
    const content = failureContent(t, loadFailure);
    return (
      <ErrorState
        severity={failureSeverity(loadFailure)}
        icon={failureIcon(loadFailure)}
        title={content.title}
        body={content.body}
        primaryLabel={t.errors.retry}
        onPrimary={props.onRefresh}
      />
    );
  }
  if (recipes.length === ValueConstants.zero) {
    return (
      <ScrollView {...props.scrollable} style={styles.list} contentContainerStyle={styles.grow} refreshControl={refreshControl}>
        {isLoadingFirst ? <FeedFooter isLoadingMore failure={null} onRetry={props.onRefresh} /> : (props.noMatches ?? <CollectionEmpty onBrowse={props.onBrowse} />)}
      </ScrollView>
    );
  }
  return (
    <FlashList
      {...props.scrollable}
      key={`grid-${columns}`}
      data={recipes}
      keyExtractor={idKey}
      numColumns={columns}
      renderItem={({ item }) => <CollectionRecipeTile recipe={item} onOpen={props.onOpen} onToggleSave={props.onToggleSave} />}
      refreshControl={refreshControl}
      onEndReached={props.onLoadMore}
      onEndReachedThreshold={ListConstants.endReachedThreshold}
      ListFooterComponent={<FeedFooter isLoadingMore={props.isLoadingMore} hasMore={props.hasMore} failure={props.moreFailure} onRetry={props.onLoadMore} />}
      contentContainerStyle={styles.content}
      style={styles.list}
    />
  );
};

const styles = StyleSheet.create({
  list: { flex: ValueConstants.one },
  grow: { flexGrow: ValueConstants.one },
  // Cells pad `sm` all round; this brings the outer edge to `lg`.
  content: { paddingHorizontal: spacing.sm, paddingBottom: spacing.xxl },
});
