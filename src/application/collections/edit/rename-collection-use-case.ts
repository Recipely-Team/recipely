import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import { CollectionName } from '@domain/collections/collection-name';
import type { CollectionRepositoryInterface } from '@domain/collections/collection-repository-interface';

export class RenameCollectionUseCase {
  constructor(private readonly repo: CollectionRepositoryInterface) {}

  execute(collectionId: string, rawName: string): Promise<Result<CollectionEntity, Failure>> {
    const name = CollectionName.create(rawName);
    return name.ok ? this.repo.rename(collectionId, name.value) : Promise.resolve(name);
  }
}
