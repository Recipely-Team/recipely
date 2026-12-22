import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { Page } from '@domain/common/page';
import type { CollectionChoice } from '@domain/collections/collection-choice';
import type { CollectionRepositoryInterface } from '@domain/collections/collection-repository-interface';
import { PageSizes } from '@application/config/page-sizes';

/** The Save to sheet's rows: each collection, ticked when it holds the recipe. */
export class ListCollectionChoicesUseCase {
  constructor(private readonly repo: CollectionRepositoryInterface) {}

  execute(recipeId: string, page: number): Promise<Result<Page<CollectionChoice>, Failure>> {
    return this.repo.listChoices(recipeId, page, PageSizes.collections);
  }
}
