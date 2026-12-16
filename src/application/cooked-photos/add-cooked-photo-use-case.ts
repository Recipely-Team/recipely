import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import type { CookedPhotoEntity } from '@domain/cooked-photos/cooked-photo-entity';
import type { CookedPhotoRepositoryInterface } from '@domain/cooked-photos/cooked-photo-repository-interface';
import type { PhotoFile } from '@domain/cooked-photos/photo-file';

/** Adds the cook's photo to a recipe; the server checks it before anyone can see it. */
export class AddCookedPhotoUseCase {
  constructor(private readonly repo: CookedPhotoRepositoryInterface) {}

  execute(recipeId: string, photo: PhotoFile): Promise<Result<CookedPhotoEntity, Failure>> {
    return this.repo.add(recipeId, photo);
  }
}
