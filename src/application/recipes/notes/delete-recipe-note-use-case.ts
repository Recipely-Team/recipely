import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { RecipeRepositoryInterface } from '@domain/recipes/recipe-repository-interface';

/** Removes the signed-in user's private note on a recipe. */
export class DeleteRecipeNoteUseCase {
  constructor(private readonly repo: RecipeRepositoryInterface) {}

  execute(recipeId: string): Promise<Result<void, Failure>> {
    return this.repo.deleteRecipeNote(recipeId);
  }
}
