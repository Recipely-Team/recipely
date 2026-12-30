import type { Failure, Result } from '@shared-kernel/core';
import type { RecipeRepositoryInterface } from '@domain/recipes/recipe-repository-interface';

/** Removes the signed-in user's private note on a recipe. */
export class DeleteRecipeNoteUseCase {
  constructor(private readonly repo: RecipeRepositoryInterface) {}

  execute(recipeId: string): Promise<Result<void, Failure>> {
    return this.repo.deleteRecipeNote(recipeId);
  }
}
