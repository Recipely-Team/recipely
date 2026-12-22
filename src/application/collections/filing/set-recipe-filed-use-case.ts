import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { CollectionRepositoryInterface } from '@domain/collections/collection-repository-interface';

/** Files a recipe in a collection (saving it too) or takes it out (it stays saved). */
export class SetRecipeFiledUseCase {
  constructor(private readonly repo: CollectionRepositoryInterface) {}

  execute(collectionId: string, recipeId: string, shouldFile: boolean): Promise<Result<void, Failure>> {
    return shouldFile ? this.repo.addRecipe(collectionId, recipeId) : this.repo.removeRecipe(collectionId, recipeId);
  }
}
