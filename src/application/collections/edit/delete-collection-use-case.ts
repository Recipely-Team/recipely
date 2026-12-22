import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { CollectionRepositoryInterface } from '@domain/collections/collection-repository-interface';

/** Deletes a collection; its recipes stay saved. */
export class DeleteCollectionUseCase {
  constructor(private readonly repo: CollectionRepositoryInterface) {}

  execute(collectionId: string): Promise<Result<void, Failure>> {
    return this.repo.delete(collectionId);
  }
}
