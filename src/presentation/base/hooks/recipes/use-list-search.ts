import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useStore } from 'zustand';
import { CharConstants } from '@core/constants';
import type { PagedList } from '@application/store/paging/paged-list';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { StoreStatus } from '@application/store/store-status';
import { useStores } from '@presentation/bootstrap/use-stores';
import { SEARCH_DEBOUNCE_MS } from '@presentation/base/constants/search-debounce';
import { useDebouncedValue } from '@presentation/base/hooks/interaction/use-debounced-value';
import { useAssistantListSearch } from '@presentation/base/hooks/assistant/actions/use-assistant-list-search';
import type { UseListSearchResult } from '@presentation/base/hooks/recipes/use-list-search-result';

const NOTHING_YET: PagedList<RecipeSummaryEntity> = { status: StoreStatus.Idle };

/**
 * Search inside one of the viewer's own recipe lists; `null` when the list on
 * screen cannot be searched (Drafts).
 *
 * @remarks
 * - **Re-read on focus**, like the lists themselves: a recipe unsaved on its own
 *   page is gone from the results on return.
 * - **One store for every list**, so rows found in another list are not this
 *   one's: until its own answer lands, the list is still loading.
 */
export const useListSearch = (listId: string | null): UseListSearchResult => {
  const { recipeListSearchStore } = useStores();
  const [text, setText] = useState<string>(CharConstants.empty);
  const term = text.trim();
  const asked = useDebouncedValue(term, SEARCH_DEBOUNCE_MS);
  const foundList = useStore(recipeListSearchStore, (s) => s.listId);
  const found = useStore(recipeListSearchStore, (s) => s.results);

  useFocusEffect(
    useCallback(() => {
      const store = recipeListSearchStore.getState();
      if (listId === null || asked === CharConstants.empty) store.clear();
      else void store.search(listId, asked);
    }, [recipeListSearchStore, listId, asked]),
  );
  useAssistantListSearch(listId, setText);

  return {
    text,
    onChangeText: setText,
    onClear: () => setText(CharConstants.empty),
    term,
    isSearching: listId !== null && term !== CharConstants.empty,
    results: foundList === listId ? found : NOTHING_YET,
    onLoadMore: () => void recipeListSearchStore.getState().loadMore(),
    refresh: () => recipeListSearchStore.getState().refresh(),
    drop: (recipeId) => recipeListSearchStore.getState().drop(recipeId),
  };
};
