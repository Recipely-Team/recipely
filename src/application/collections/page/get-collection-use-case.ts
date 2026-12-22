import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import type { CollectionRepositoryInterface } from '@domain/collections/collection-repository-interface';

export class GetCollectionUseCase {
  constructor(private readonly repo: CollectionRepositoryInterface) {}

  execute(collectionId: string): Promise<Result<CollectionEntity, Failure>> {
    return this.repo.get(collectionId);
  }
}
