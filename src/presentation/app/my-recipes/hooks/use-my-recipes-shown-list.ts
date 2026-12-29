import { ValueConstants } from '@core/constants';
import { StoreStatus } from '@application/store/store-status';
import { loadedItems } from '@application/store/paging/loaded-items';
import { useListSearch } from '@presentation/base/hooks/recipes/use-list-search';
import { useMyRecipesLists } from '@presentation/app/my-recipes/hooks/use-my-recipes-lists';
import { useMyRecipesPaging } from '@presentation/app/my-recipes/hooks/use-my-recipes-paging';
import { useMyRecipesRefresh } from '@presentation/app/my-recipes/hooks/use-my-recipes-refresh';
import { useMyRecipesTabDefs } from '@presentation/app/my-recipes/hooks/use-my-recipes-tab-defs';
import { SEARCHABLE_LIST } from '@presentation/app/my-recipes/model/searchable-list';
import { TabType } from '@presentation/app/my-recipes/model/tab-type';

/**
 * The list My Recipes is showing: the tab's own, or the search inside it.
 *
 * @remarks
 * - **Search replaces the rows, not the tabs**: the counts stay the lists' own
 *   totals, and the words survive a tab change.
 * - **An empty list offers no search**; there is nothing to find in it.
 */
export const useMyRecipesShownList = (tab: TabType) => {
  const lists = useMyRecipesLists();
  const paging = useMyRecipesPaging(tab);
  const search = useListSearch(SEARCHABLE_LIST[tab]);
  const { isRefreshing, onRefresh } = useMyRecipesRefresh(tab, search.isSearching ? search.refresh : null);

  const { savedRecipes, likedRecipes, createdRecipes, drafts, draftsListState } = lists;
  const ownItems = tab === TabType.Saved ? savedRecipes : tab === TabType.Liked ? likedRecipes : createdRecipes;
  // Each tab owns its load, so skeleton and error read the shown tab.
  const ownState =
    tab === TabType.Saved
      ? lists.savedListState
      : tab === TabType.Liked
        ? lists.likedListState
        : tab === TabType.Created
          ? lists.createdListState
          : draftsListState;
  const { results } = search;
  const found = results.status === StoreStatus.Loaded ? results : null;
  const items = search.isSearching ? loadedItems(results) : ownItems;
  const draftsTotal = draftsListState.status === StoreStatus.Loaded ? draftsListState.total : drafts.length;
  const loadedCounts = { saved: savedRecipes.length, liked: likedRecipes.length, created: createdRecipes.length };

  return {
    search,
    isSearchOffered: tab !== TabType.Drafts && (search.isSearching || ownItems.length > ValueConstants.zero),
    drafts,
    draftsListState,
    loadMoreDrafts: lists.loadMoreDrafts,
    items,
    state: search.isSearching ? results : ownState,
    itemsFooter: search.isSearching
      ? { isLoadingMoreItems: found?.isLoadingMore === true, itemsMoreFailure: found?.moreFailure ?? null }
      : paging.itemsFooter,
    onItemsEndReached: search.isSearching ? search.onLoadMore : paging.onItemsEndReached,
    isRefreshing,
    onRefresh,
    tabDefs: useMyRecipesTabDefs(loadedCounts, draftsTotal, paging.totals),
  };
};
