import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import type { CookedPhotoRepositoryInterface } from '@domain/cooked-photos/cooked-photo-repository-interface';

/** Takes a photo off a recipe: the cook's own, or any on the viewer's recipe. */
export class RemoveCookedPhotoUseCase {
  constructor(private readonly repo: CookedPhotoRepositoryInterface) {}

  execute(recipeId: string, photoId: string): Promise<Result<void, Failure>> {
    return this.repo.remove(recipeId, photoId);
  }
}
