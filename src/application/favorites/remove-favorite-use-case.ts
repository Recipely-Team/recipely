import type { Failure, Result } from '@shared-kernel/core';
import type { FavoritesRepositoryInterface } from '@domain/favorites/favorites-repository-interface';

/**
 * Removes a recipe from the given user's favorites.
 */
export class RemoveFavoriteUseCase {
  constructor(private readonly repo: FavoritesRepositoryInterface) {}

  execute(recipeId: string): Promise<Result<void, Failure>> {
    return this.repo.removeFavorite(recipeId);
  }
}
