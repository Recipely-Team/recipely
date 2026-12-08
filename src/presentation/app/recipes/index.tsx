import { ListState } from '@presentation/base/hooks/assistant/args/describing/list-state';
import { useStore } from 'zustand';
import { useAssistantFeedActions } from '@presentation/app/recipes/hooks/use-assistant-feed-actions';
import { useMemo } from 'react';
import { StoreStatus } from '@application/store/store-status';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { SCREEN_PART_SEPARATOR } from '@presentation/base/hooks/assistant/args/describing/screen-line';
import { useStores } from '@presentation/bootstrap/use-stores';
import { useAssistantListRecipeActions } from '@presentation/base/hooks/assistant/actions/use-assistant-list-recipe-actions';
import { useAssistantScreenContent } from '@presentation/base/hooks/assistant/use-assistant-screen-content';
import { useAssistantScreenReading } from '@presentation/base/hooks/assistant/use-assistant-screen-reading';
import { listReading } from '@presentation/base/hooks/assistant/args/describing/list-reading';
import { useAssistantScroll } from '@presentation/base/hooks/assistant/actions/use-assistant-scroll';
import { recipeRoster } from '@presentation/base/hooks/assistant/args/describing/recipe-roster';
import { useRecipeList } from '@presentation/app/recipes/hooks/use-recipe-list';
import { RecipeSheet } from '@presentation/app/recipes/model/recipe-sheet';
import { RecipeListBody } from '@presentation/app/recipes/body/recipe-list-body';
import { MobileFilterSheet } from '@presentation/app/recipes/sheets/mobile-filter-sheet';
import { WebFilterModal } from '@presentation/app/recipes/sheets/web-filter-modal';
import { SignInPromptSheet } from '@presentation/base/widgets/sheets/sign-in-prompt-sheet';
import { RemindersOfferSheet } from '@presentation/app/recipes/sheets/reminders-offer-sheet';
import { countActiveFilters } from '@presentation/app/recipes/model/filtering/filter-mutations';
import { ValueConstants } from '@core/constants';

/** What the editorial hero renders: one featured recipe and two runners-up. */
const HERO_RECIPE_COUNT = 3;

export const RecipeListScreen = (): React.JSX.Element => {
  const { trendingRecipesStore } = useStores();
  const vm = useRecipeList();

  // Filter/sort by voice, registered by the screen that owns the filters.
  useAssistantFeedActions({
    filters: vm.filters,
    onToggleCuisineQuick: vm.onToggleCuisineQuick,
    onToggleCategory: vm.onToggleCategory,
    onDifficultyChange: vm.onDifficultyChange,
    onSetMaxTime: vm.onSetMaxTime,
    onRemoveCategory: vm.onRemoveCategory,
    onRemoveDifficulty: vm.onRemoveDifficulty,
    onRemoveMaxTime: vm.onRemoveMaxTime,
    onClearSearch: vm.onClearSearch,
    onClearAllFilters: vm.onClearAllFilters,
    onChangeSort: vm.onChangeSort,
    onRefresh: vm.onRefresh,
  });
  useAssistantScroll(vm.onAssistantScroll);

  // Hero rows are offered to the assistant only while the hero is rendered.
  const trendingState = useStore(trendingRecipesStore, (state) => state.state);
  const featured = useMemo<readonly RecipeSummaryEntity[]>(
    () =>
      vm.isExpanded && !vm.isSearching && trendingState.status === StoreStatus.Loaded
        ? trendingState.recipes.slice(ValueConstants.zero, HERO_RECIPE_COUNT)
        : [],
    [vm.isExpanded, vm.isSearching, trendingState],
  );

  // A reload that changes what the list holds empties it first.
  const feedListState =
    vm.state.status === StoreStatus.Error
      ? ListState.Failed
      : vm.state.status !== StoreStatus.Loaded || vm.isReloadingResults
        ? ListState.Loading
        : ListState.Ready;

  // Two numbered rosters (grid, hero) so the model can answer about rows.
  useAssistantScreenContent(() =>
    [
      ...(featured.length > ValueConstants.zero
        ? [recipeRoster('featured', featured.map((recipe) => recipe.name), feedListState)]
        : []),
      recipeRoster('recipes', vm.recipes.map((recipe) => recipe.name), feedListState),
    ].join(SCREEN_PART_SEPARATOR),
  );
  // The whole list for readScreen (the screen line is capped at eight).
  useAssistantScreenReading(() =>
    [
      ...(featured.length > ValueConstants.zero
        ? [listReading('featured', featured.map((recipe) => recipe.name), feedListState)]
        : []),
      listReading('recipes', vm.recipes.map((recipe) => recipe.name), feedListState),
    ].join(SCREEN_PART_SEPARATOR),
  );
  // Grid first so a bare "the second one" counts into it; hero rows resolve by name.
  useAssistantListRecipeActions(useMemo(() => [...vm.recipes, ...featured], [vm.recipes, featured]));

  return (
    <>
      <RecipeListBody vm={vm} />

      {/* Mobile filter bottom sheet (web uses the centered WebFilterModal below). */}
      <MobileFilterSheet
        visible={!vm.hasTopNavigation && vm.sheetOpen === RecipeSheet.Filter}
        activeFilterCount={vm.activeFilterCount}
        pendingFilters={vm.pendingFilters}
        pendingSort={vm.pendingSort}
        onSelectSort={vm.onSelectPendingSort}
        onToggleCuisine={vm.onTogglePendingCuisine}
        onToggleCategory={vm.onTogglePendingCategory}
        onToggleDifficulty={vm.onTogglePendingDifficulty}
        onSetMaxTime={vm.onSetPendingMaxTime}
        onApply={vm.onApplyFilters}
        onReset={vm.onResetFilters}
        onClose={vm.onCloseSheet}
      />

      {/* Web filter dialog — centered modal; mobile uses the bottom sheet above. */}
      <WebFilterModal
        visible={vm.hasTopNavigation && vm.sheetOpen === RecipeSheet.Filter}
        pending={vm.pendingFilters}
        hasActiveFilters={countActiveFilters(vm.pendingFilters) > ValueConstants.zero}
        onToggleCuisine={vm.onTogglePendingCuisine}
        onToggleCategory={vm.onTogglePendingCategory}
        onToggleDifficulty={vm.onTogglePendingDifficulty}
        onSetMaxTime={vm.onSetPendingMaxTime}
        onApply={vm.onApplyFilters}
        onReset={vm.onResetFilters}
        onClose={vm.onCloseSheet}
      />

      <SignInPromptSheet
        visible={vm.promptVisible}
        onClose={vm.onClosePrompt}
        onSignIn={vm.onGoToSignIn}
        message={vm.promptMessage}
      />

      <RemindersOfferSheet blocked={vm.sheetOpen !== null || vm.promptVisible} />
    </>
  );
};

export default RecipeListScreen;
