import type { StoreApi } from 'zustand/vanilla';
import { createStore } from 'zustand/vanilla';
import { CharConstants } from '@core/constants';
import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { Page } from '@domain/common/page';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { StoreStatus } from '@application/store/store-status';
import { PagedListLoader } from '@application/store/paging/paged-list-loader';
import type { RecipeListSearchStore } from '@application/recipes/list-search/recipe-list-search-store-contract';

interface RecipeListSearchStoreDeps {
  fetch: (listId: string, term: string, page: number) => Promise<Result<Page<RecipeSummaryEntity>, Failure>>;
  /** Told the rows on screen: a match from a saved list is saved, and its bookmark must say so. */
  onFound: (listId: string, recipeIds: readonly string[]) => void;
}

/**
 * A search inside one of the viewer's own recipe lists: Saved, Liked, Created or a collection.
 *
 * @remarks
 * - **Beside the list, never in it.** The saved list's rows decide which bookmarks are filled, so
 *   search results written over them would empty every other bookmark in the app.
 * - **The server searches**, names and ingredients both; nothing filters the loaded rows.
 */
export const configureRecipeListSearchStore = (deps: RecipeListSearchStoreDeps): StoreApi<RecipeListSearchStore> =>
  createStore<RecipeListSearchStore>((set, get) => {
    const loader = new PagedListLoader<RecipeSummaryEntity>(
      () => get().results,
      (results) => {
        set({ results });
        const { listId } = get();
        if (listId !== null && results.status === StoreStatus.Loaded) deps.onFound(listId, results.items.map((recipe) => recipe.id));
      },
      (recipe) => recipe.id,
    );
    const fetcher = (list: string, term: string) => (page: number) => deps.fetch(list, term, page);

    return {
      results: { status: StoreStatus.Idle },
      listId: null,
      term: CharConstants.empty,
      search: async (listId, term) => {
        const isSame = get().listId === listId && get().term === term;
        set({ listId, term });
        if (isSame) await loader.refresh(fetcher(listId, term));
        else await loader.load(fetcher(listId, term));
      },
      loadMore: () => loader.loadMore(),
      refresh: async () => {
        const { listId, term } = get();
        return listId === null ? null : loader.refresh(fetcher(listId, term));
      },
      drop: (recipeId) => loader.removeItem(recipeId),
      clear: () => {
        loader.reset();
        set({ listId: null, term: CharConstants.empty });
      },
    };
  });
