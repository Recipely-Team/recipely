import { useCallback } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import Ionicons from '@expo/vector-icons/Ionicons';
import { NoResultsState } from '@presentation/app/recipes/items/banners/no-results-state';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { WebRecipeListItem } from '@presentation/base/widgets/cards/web-recipe-list-item';
import { WebSectionHead } from '@presentation/app/recipes/items/web-section-head';
import { WebSortMenu } from '@presentation/app/recipes/items/filters/web-sort-menu';
import { SkeletonCard } from '@presentation/base/widgets/cards/skeleton-card';
import { difficultyLabel } from '@presentation/base/taxonomy/difficulty-label';
import { type SortKey } from '@presentation/app/recipes/model/sorting/sort-key';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { shadows } from '@presentation/base/theme/tokens/effects/shadows';
import { spacing, radii, fontSizes, fontWeights, iconSizes, controlSizes, borderWidths, zIndices, lineHeightFor, lineHeights } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { DIFFICULTY_VALUES, type Difficulty } from '@domain/recipes/difficulty';
import { ValueConstants } from '@core/constants';
import { ListConstants } from '@presentation/base/constants';

const GRID_GAP = spacing.lg2;
/** Skeleton rows shown in the grid area while the list (re)loads. */
const SKELETON_ROWS = ValueConstants.two;

export interface WebRecipeGridProps {
  recipes: RecipeSummaryEntity[];
  isSearching: boolean;
  /**
   * True while the recipe list is (re)loading — e.g. after a sort/filter
   * change. The grid area shows shimmer cards while the section head (and its
   * sort/filter controls) and the surrounding page stay in place.
   */
  isLoading: boolean;
  /**
   * True while a filter/sort change is refetching an already-loaded list
   * (`state.isRefreshing` in the store). Unlike `isLoading`, this never
   * replaces the grid — it only shows a small inline spinner next to the
   * section-head controls so the stale cards stay fully visible underneath.
   */
  isRefreshing: boolean;
  /** First applied cuisine key, or `null` — drives the section-head title. */
  activeCuisineLabel: string | null;
  sortBy: SortKey;
  /** Selects a sort option; the parent applies it and reloads the list. */
  onChangeSort: (key: SortKey) => void;
  /** Opens the full filter sheet (cuisine / category / difficulty / max-time). */
  onOpenFilter: () => void;
  /**
   * How many recipes match on the server — not how many pages have loaded.
   * The heading said "30 recipes" (the first page) over a feed with more.
   */
  total: number | undefined;
  /** Count of applied filters; shown as a badge on the filter button when > 0. */
  activeFilterCount: number;
  activeDifficulty: Difficulty | null;
  onDifficultyChange: (d: Difficulty | null) => void;
  gridColumns: number;
  /** Cap for one card — `numColumns` does not pad a short last row. */
  gridCellMaxWidth: number;
  onOpenRecipe: (id: string) => void;
  /** The query these results answer; an empty answer offers to create it with AI. */
  query: string;
  onCreateWithAi: (query: string) => void;
  onToggleSave: (id: string) => void;
}

/**
 * Web-only recipe grid: section head + difficulty segmented control + sort menu
 * above an auto-fill card grid of `WebRecipeCard`s.
 */
export const WebRecipeGrid = ({
  recipes, isSearching, activeCuisineLabel, sortBy, onChangeSort,
  onOpenFilter, activeFilterCount, activeDifficulty, onDifficultyChange,
  gridColumns, gridCellMaxWidth, isLoading, isRefreshing, onOpenRecipe, onToggleSave, query, onCreateWithAi, total,
}: WebRecipeGridProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;

  const title = isSearching
    ? t.recipes.webSearchResults
    : activeCuisineLabel !== null
      ? t.recipes.webCuisineRecipes.replace('{cuisine}', activeCuisineLabel)
      : t.recipes.webAllRecipes;

  const renderItem = useCallback(
    ({ item }: { item: RecipeSummaryEntity }): React.JSX.Element => (
      <View style={[styles.gridCell, { maxWidth: gridCellMaxWidth }]}>
        <WebRecipeListItem
          recipe={item}
          onOpen={onOpenRecipe}
          onToggleSave={onToggleSave}
        />
      </View>
    ),
    [onOpenRecipe, onToggleSave, gridCellMaxWidth],
  );

  const segButton = (key: string, label: string, isActive: boolean, onPress: () => void): React.JSX.Element => (
    <Pressable
      key={key}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.segBtn, isActive ? [shadows.sm, { backgroundColor: colors.cardBackground }] : null]}
    >
      <ThemedText style={[styles.segText, { color: colors.text, fontWeight: isActive ? fontWeights.bold : fontWeights.regular }]}>
        {label}
      </ThemedText>
    </Pressable>
  );

  const right = (
    <View style={styles.controls}>
      {isRefreshing ? (
        <ActivityIndicator
          size="small"
          color={colors.primary}
          testID="web-recipe-grid-refresh-indicator"
          accessibilityLabel={t.recipes.refreshing}
        />
      ) : null}
      <View style={[styles.segment, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
        {segButton('ALL', t.recipes.difficultyAll, activeDifficulty === null, () => onDifficultyChange(null))}
        {DIFFICULTY_VALUES.map((d) =>
          segButton(d, difficultyLabel(t, d), activeDifficulty === d, () => onDifficultyChange(d)),
        )}
      </View>
      <Pressable
        onPress={onOpenFilter}
        accessibilityRole="button"
        accessibilityLabel={t.recipes.filter}
        style={[styles.filterBtn, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}
      >
        <Ionicons name="funnel-outline" size={iconSizes.md} color={colors.textMuted} />
        <ThemedText style={[styles.filterLabel, { color: colors.text }]}>
          {t.recipes.filter}
        </ThemedText>
        {activeFilterCount > ValueConstants.zero ? (
          <View style={[styles.filterBadge, { backgroundColor: colors.primary }]}>
            <ThemedText
              style={[styles.filterBadgeText, { color: colors.primaryText }]}
              numberOfLines={ValueConstants.one}
            >
              {activeFilterCount}
            </ThemedText>
          </View>
        ) : null}
      </Pressable>
      <WebSortMenu current={sortBy} onChange={onChangeSort} />
    </View>
  );

  return (
    <View>
      {/* Lift the section head (which hosts the sort dropdown) above the recipe
          grid: the grid is a later sibling and would otherwise paint over the
          absolutely-positioned popover. */}
      <View style={styles.headRow}>
        <WebSectionHead
          title={title}
          // No count while reloading.
          sub={isLoading ? undefined : t.recipes.webRecipesCount.replace('{n}', String(total ?? recipes.length))}
          right={right}
        />
      </View>
      {isLoading ? (
        <View style={styles.skeletonGrid}>
          {Array.from({ length: SKELETON_ROWS }, (_, row) => (
            <View key={row} style={styles.skeletonRow}>
              {Array.from({ length: gridColumns }, (_, col) => (
                <View key={col} style={styles.gridCell}>
                  <SkeletonCard />
                </View>
              ))}
            </View>
          ))}
        </View>
      ) : recipes.length === ValueConstants.zero ? (
        <View style={[styles.empty, { borderColor: colors.border }]}>
          <NoResultsState query={query} onCreateWithAi={onCreateWithAi} />
        </View>
      ) : (
        <FlatList
          // Explicit: FlatList clips by default on Android, which crashes Fabric (rule R).
          removeClippedSubviews={false}
          initialNumToRender={ListConstants.initialRows}
          maxToRenderPerBatch={ListConstants.rowsPerBatch}
          windowSize={ListConstants.windowSize}
          key={`web-grid-${gridColumns}`}
          data={recipes}
          keyExtractor={(r) => r.id}
          renderItem={renderItem}
          numColumns={gridColumns}
          scrollEnabled={false}
          columnWrapperStyle={gridColumns > ValueConstants.one ? styles.gridRow : undefined}
          contentContainerStyle={styles.gridContent}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  // Own stacking context so the sort popover paints over the cards.
  headRow: {
    position: 'relative',
    zIndex: zIndices.raised,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: spacing.md,
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    height: controlSizes.webSortBtn,
    paddingHorizontal: spacing.md,
    borderWidth: borderWidths.hairline,
    borderRadius: radii.lg,
  },
  filterLabel: {
    fontSize: fontSizes.caption,
    fontWeight: fontWeights.semibold,
  },
  filterBadge: {
    minWidth: iconSizes.lg,
    height: iconSizes.lg,
    paddingHorizontal: spacing.xs,
    borderRadius: radii.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadgeText: {
    fontSize: fontSizes.small,
    lineHeight: lineHeightFor(fontSizes.small, lineHeights.solid),
    fontWeight: fontWeights.bold,
    textAlign: 'center',
    includeFontPadding: false,
  },
  segment: {
    flexDirection: 'row',
    borderWidth: borderWidths.hairline,
    borderRadius: radii.lg,
    padding: spacing.xxs,
  },
  segBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs2,
    borderRadius: radii.md,
  },
  segText: {
    fontSize: fontSizes.caption,
  },
  gridContent: {
    gap: GRID_GAP,
    paddingBottom: spacing.xxl,
  },
  skeletonGrid: {
    gap: GRID_GAP,
    paddingBottom: spacing.xxl,
  },
  // Skeleton rows lay their cells out themselves (no numColumns).
  skeletonRow: {
    flexDirection: 'row',
    gap: GRID_GAP,
  },
  gridRow: {
    gap: GRID_GAP,
  },
  gridCell: {
    flex: ValueConstants.one,
    minWidth: ValueConstants.zero,
  },
  empty: {
    borderWidth: borderWidths.thin,
    borderStyle: 'dashed',
    borderRadius: radii.xl,
  },
});
