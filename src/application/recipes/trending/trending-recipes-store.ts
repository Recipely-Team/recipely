import type { StoreApi } from 'zustand/vanilla';
import { StoreStatus } from '@application/store/store-status';
import { RequestEpoch } from '@application/store/request-epoch';
import { createStore } from 'zustand/vanilla';
import type { TrendingRecipesStore } from '@application/recipes/trending/trending-recipes-store-contract';
import type { ListTrendingRecipesUseCase } from '@application/recipes/trending/list-trending-recipes-use-case';

interface TrendingRecipesStoreDeps {
  listTrendingRecipes: ListTrendingRecipesUseCase;
}

export const configureTrendingRecipesStore = (
  deps: TrendingRecipesStoreDeps,
): StoreApi<TrendingRecipesStore> => {
  // A switch of language asks again while the old answer may still be on its way.
  const epoch = new RequestEpoch();
  return createStore<TrendingRecipesStore>((set, get) => ({
    state: { status: StoreStatus.Idle },
    reread: async () => {
      if (get().state.status !== StoreStatus.Loaded) {
        if (get().state.status !== StoreStatus.Idle) await get().load();
        return;
      }
      const isCurrent = epoch.start();
      const result = await deps.listTrendingRecipes.execute();
      if (isCurrent() && result.ok) set({ state: { status: StoreStatus.Loaded, recipes: result.value } });
    },
    load: async (limit?: number) => {
      const isCurrent = epoch.start();
      set({ state: { status: StoreStatus.Loading } });
      const result = await deps.listTrendingRecipes.execute(limit);
      if (!isCurrent()) return;
      if (!result.ok) {
        set({ state: { status: StoreStatus.Error, failure: result.failure } });
        return;
      }
      set({ state: { status: StoreStatus.Loaded, recipes: result.value } });
    },
  }));
};
