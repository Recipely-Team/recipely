import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { Page } from '@domain/common/page';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import type { CollectionRepositoryInterface } from '@domain/collections/collection-repository-interface';
import { PageSizes } from '@application/config/page-sizes';

export class ListCollectionsUseCase {
  constructor(private readonly repo: CollectionRepositoryInterface) {}

  execute(page: number): Promise<Result<Page<CollectionEntity>, Failure>> {
    return this.repo.list(page, PageSizes.collections);
  }
}
