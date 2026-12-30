import type { TrendingRecipesState } from '@application/recipes/trending/trending-recipes-state';

export interface TrendingRecipesStore {
  state: TrendingRecipesState;
  load: (limit?: number) => Promise<void>;
  /** Again, in place: the language changed. A failure keeps the ones shown; a no-op before the first load. */
  reread: () => Promise<void>;
}
