import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { Page } from '@domain/common/page';
import type { CollectionRepositoryInterface } from '@domain/collections/collection-repository-interface';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { PageSizes } from '@application/config/page-sizes';

export class ListCollectionRecipesUseCase {
  constructor(private readonly repo: CollectionRepositoryInterface) {}

  execute(collectionId: string, page: number, search?: string): Promise<Result<Page<RecipeSummaryEntity>, Failure>> {
    return this.repo.listRecipes(collectionId, page, PageSizes.collectionRecipes, search);
  }
}
