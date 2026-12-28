import { useEffect, useRef } from 'react';
import { useStore } from 'zustand';
import { StoreStatus } from '@application/store/store-status';
import { useSignedInUserId } from '@presentation/base/hooks/auth/use-signed-in-user-id';
import { useStores } from '@presentation/bootstrap/use-stores';
import type { CookRecipeState } from '@presentation/app/recipes/[recipeId]/cook/model/cook-recipe-state';
import { CookRecipeStatus } from '@presentation/app/recipes/[recipeId]/cook/model/cook-recipe-status';
import { ValueConstants } from '@core/constants';

/**
 * The recipe cook mode walks through, from the same stores the recipe page reads.
 *
 * @remarks
 * - **Usually already loaded**: cook mode is opened from the recipe page, so
 *   the detail store holds it. Opened cold (a reload on the web, a deep link)
 *   it loads the recipe itself, and again once the session is restored: the
 *   first answer was a guest's, without the cook's own note.
 * - **A local recipe wins**, as on the recipe page: one the user created is
 *   read from their own list, never fetched.
 */
export const useCookRecipe = (recipeId: string): CookRecipeState => {
  const { recipeDetailStore, recipeAuthoringStore } = useStores();
  const networkState = useStore(recipeDetailStore, (s) => s.byId[recipeId]);
  const load = useStore(recipeDetailStore, (s) => s.load);
  const localRecipe = useStore(recipeAuthoringStore, (s) => s.findById(recipeId));

  const userId = useSignedInUserId();
  const isLocal = localRecipe !== undefined;
  const didLoadHere = useRef(false);
  useEffect(() => {
    if (isLocal || recipeId.length === ValueConstants.zero) return;
    if (recipeDetailStore.getState().byId[recipeId] !== undefined && !didLoadHere.current) return;
    didLoadHere.current = true;
    void load(recipeId);
  }, [isLocal, load, recipeId, recipeDetailStore, userId]);

  const recipe = localRecipe ?? (networkState?.status === StoreStatus.Loaded ? networkState.recipe : undefined);
  if (recipe !== undefined) {
    return recipe.instructions.length > ValueConstants.zero
      ? { status: CookRecipeStatus.Ready, recipe }
      : { status: CookRecipeStatus.Empty, recipe };
  }
  if (networkState?.status === StoreStatus.Error) return { status: CookRecipeStatus.Error, failure: networkState.failure };
  return { status: CookRecipeStatus.Loading };
};
