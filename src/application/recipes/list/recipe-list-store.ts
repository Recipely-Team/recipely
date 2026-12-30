import { appendById } from '@application/store/paging/append-by-id';
import type { RecipeListLoaded } from '@application/recipes/list/states/recipe-list-loaded';
import type { RecipeListError } from '@application/recipes/list/states/recipe-list-error';
import type { StoreApi } from 'zustand/vanilla';
import { StoreStatus } from '@application/store/store-status';
import { createStore } from 'zustand/vanilla';
import type { RecipeFilters } from '@domain/recipes/list/recipe-filters';
import type { RecipeListStore } from '@application/recipes/list/recipe-list-store-contract';
import { CharConstants, ValueConstants } from '@core/constants';
import { RequestEpoch } from '@application/store/request-epoch';

import type { ListRecipesUseCase } from '@application/recipes/list/list-recipes-use-case';

interface RecipeListStoreDeps {
  listRecipes: ListRecipesUseCase;
}

export const configureRecipeListStore = (deps: RecipeListStoreDeps): StoreApi<RecipeListStore> => {
  // Only the latest load may write; `isLatestLoad` is that load's check, which an append borrows.
  const epoch = new RequestEpoch();
  let isLatestLoad = epoch.start();
  let lastFilters: RecipeFilters | undefined;

  return createStore<RecipeListStore>((set, get) => ({
    state: { status: StoreStatus.Idle },
    // A filter change re-fetches in place (isRefreshing) instead of blanking the list.
    load: async (filters?: RecipeFilters) => {
      // Responses can arrive out of order: only the latest request may write.
      const isCurrent = epoch.start();
      isLatestLoad = isCurrent;
      lastFilters = filters;

      const current = get().state;
      if (current.status === StoreStatus.Loaded) {
        set({ state: { ...current, isRefreshing: true, refreshFailure: undefined } });
      } else {
        set({ state: { status: StoreStatus.Loading } });
      }
      const result = await deps.listRecipes.execute(filters);
      if (!isCurrent()) return;
      if (!result.ok) {
        set((s) => {
          if (s.state.status === StoreStatus.Loaded) {
            // A failed refresh keeps the rows on screen and says why.
            const kept: RecipeListLoaded = { ...s.state, isRefreshing: false, refreshFailure: result.failure };
            return { state: kept };
          }
          const failed: RecipeListError = { status: StoreStatus.Error, failure: result.failure };
          return { state: failed };
        });
        return;
      }
      const loaded: RecipeListLoaded = {
        status: StoreStatus.Loaded,
        recipes: [...result.value.items],
        query: filters?.search ?? CharConstants.empty,
        page: result.value.page,
        hasMore: result.value.hasMore,
        total: result.value.total,
      };
      set({ state: loaded });
    },

    reread: async () => {
      if (get().state.status !== StoreStatus.Idle) await get().load(lastFilters);
    },

    /**
     * Appends the next page to what is already on screen.
     *
     * Separate from `load` because it must NOT blank the list or start a
     * new request epoch the way `load` does: an appending fetch is not a new
     * question, so a filter change landing mid-append should win, and this
     * one's answer is dropped if it does. A no-op unless a loaded page says
     * there is more and nothing is already appending.
     */
    loadMore: async (filters?: RecipeFilters) => {
      const current = get().state;
      if (current.status !== StoreStatus.Loaded || !current.hasMore || current.isLoadingMore === true) return;

      const isCurrent = isLatestLoad;
      const nextPage = current.page + ValueConstants.one;
      set({ state: { ...current, isLoadingMore: true } });

      const result = await deps.listRecipes.execute({ ...filters, page: nextPage });
      if (!isCurrent()) return;

      const state = get().state;
      if (state.status !== StoreStatus.Loaded) return;
      if (!result.ok) {
        set({ state: { ...state, isLoadingMore: false, refreshFailure: result.failure } });
        return;
      }
      const appended: RecipeListLoaded = {
        ...state,
        // A recipe published between two pages shifts the server's offsets; never show a row twice.
        recipes: appendById(state.recipes, result.value.items),
        page: result.value.page,
        hasMore: result.value.hasMore,
        total: result.value.total,
        isLoadingMore: false,
      };
      set({ state: appended });
    },
    remove: (id) =>
      set((s) => {
        if (s.state.status !== StoreStatus.Loaded) return s;
        return {
          state: {
            ...s.state,
            recipes: s.state.recipes.filter((r) => r.id !== id),
          },
        };
      }),
  }));
};
