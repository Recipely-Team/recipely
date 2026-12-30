import type { Failure, Result } from '@shared-kernel/core';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import type { CollectionRepositoryInterface } from '@domain/collections/collection-repository-interface';

export class GetCollectionUseCase {
  constructor(private readonly repo: CollectionRepositoryInterface) {}

  execute(collectionId: string): Promise<Result<CollectionEntity, Failure>> {
    return this.repo.get(collectionId);
  }
}
