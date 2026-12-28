import { ok } from '@core/result/result-helpers';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { recipePageOf } from '@application/__fixtures__/recipe-page-of';
import { configureRecipeListSearchStore } from '@application/recipes/list-search/recipe-list-search-store';

/** The list search store over a server that finds `found` for any words. */
export const recipeListSearchStoreOf = (found: readonly RecipeSummaryEntity[] = []): ReturnType<typeof configureRecipeListSearchStore> =>
  configureRecipeListSearchStore({ fetch: () => Promise.resolve(ok(recipePageOf([...found]))), onFound: () => undefined });
