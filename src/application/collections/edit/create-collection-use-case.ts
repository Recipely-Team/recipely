import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import { CollectionName } from '@domain/collections/collection-name';
import type { CollectionRepositoryInterface } from '@domain/collections/collection-repository-interface';

/** Makes a collection; a blank or over-long name never reaches the server. */
export class CreateCollectionUseCase {
  constructor(private readonly repo: CollectionRepositoryInterface) {}

  execute(rawName: string): Promise<Result<CollectionEntity, Failure>> {
    const name = CollectionName.create(rawName);
    return name.ok ? this.repo.create(name.value) : Promise.resolve(name);
  }
}
