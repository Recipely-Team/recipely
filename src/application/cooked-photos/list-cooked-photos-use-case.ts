import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import type { Page } from '@domain/common/page';
import type { CookedPhotoEntity } from '@domain/cooked-photos/cooked-photo-entity';
import type { CookedPhotoRepositoryInterface } from '@domain/cooked-photos/cooked-photo-repository-interface';
import { PageSizes } from '@application/config/page-sizes';

/** One page of a recipe's cooked photos, newest first. */
export class ListCookedPhotosUseCase {
  constructor(private readonly repo: CookedPhotoRepositoryInterface) {}

  execute(recipeId: string, page: number): Promise<Result<Page<CookedPhotoEntity>, Failure>> {
    return this.repo.listByRecipe(recipeId, page, PageSizes.cookedPhotos);
  }
}
