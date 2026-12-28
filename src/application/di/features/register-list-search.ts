import type { Container } from '@core/di/container';
import { TOKENS } from '@application/di/tokens';
import type { ApplicationStores } from '@application/di/application-stores';
import type { CollectionRepositoryInterface } from '@domain/collections/collection-repository-interface';
import type { LikeRepositoryInterface } from '@domain/likes/like-repository-interface';
import type { RecipeRepositoryInterface } from '@domain/recipes/recipe-repository-interface';
import { ListCollectionRecipesUseCase } from '@application/collections/page/list-collection-recipes-use-case';
import { LoadLikedRecipesUseCase } from '@application/likes/load-liked-recipes-use-case';
import { ListMyRecipesUseCase } from '@application/recipes/my-recipes/list-my-recipes-use-case';
import { RecipeListScope } from '@application/recipes/list-search/recipe-list-scope';
import { configureRecipeListSearchStore } from '@application/recipes/list-search/recipe-list-search-store';

/** **List search composition** — one search store over Saved, Liked, Created and every collection. */
export const registerListSearch = (
  container: Container,
  { savedRecipesStore, loadFavoritesUseCase }: Pick<ApplicationStores, 'savedRecipesStore' | 'loadFavoritesUseCase'>,
): Pick<ApplicationStores, 'recipeListSearchStore'> => {
  const liked = new LoadLikedRecipesUseCase(container.resolve<LikeRepositoryInterface>(TOKENS.LikeRepository));
  const mine = new ListMyRecipesUseCase(container.resolve<RecipeRepositoryInterface>(TOKENS.RecipeRepository));
  const inCollection = new ListCollectionRecipesUseCase(container.resolve<CollectionRepositoryInterface>(TOKENS.CollectionRepository));

  const recipeListSearchStore = configureRecipeListSearchStore({
    fetch: (listId, term, page) => {
      if (listId === RecipeListScope.Saved) return loadFavoritesUseCase.execute(page, term);
      if (listId === RecipeListScope.Liked) return liked.execute(page, term);
      if (listId === RecipeListScope.Created) return mine.execute(page, term);
      return inCollection.execute(listId, page, term);
    },
    // Saved, or in a collection, which only takes saved recipes: the bookmark is filled.
    onFound: (listId, recipeIds) => {
      if (listId === RecipeListScope.Liked || listId === RecipeListScope.Created) return;
      for (const id of recipeIds) savedRecipesStore.getState().addLocal(id);
    },
  });
  return { recipeListSearchStore };
};
