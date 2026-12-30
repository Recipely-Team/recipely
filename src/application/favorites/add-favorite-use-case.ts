import type { Failure, Result } from '@shared-kernel/core';
import type { FavoritesRepositoryInterface } from '@domain/favorites/favorites-repository-interface';

/**
 * Marks a recipe as a favorite for the given user.
 */
export class AddFavoriteUseCase {
  constructor(private readonly repo: FavoritesRepositoryInterface) {}

  execute(recipeId: string): Promise<Result<void, Failure>> {
    return this.repo.addFavorite(recipeId);
  }
}
