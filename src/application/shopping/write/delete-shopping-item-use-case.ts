import type { Failure, Result } from '@shared-kernel/core';
import type { ShoppingListRepositoryInterface } from '@domain/shopping/shopping-list-repository-interface';

/** Removes one line. */
export class DeleteShoppingItemUseCase {
  constructor(private readonly repo: ShoppingListRepositoryInterface) {}

  execute(id: string): Promise<Result<void, Failure>> {
    return this.repo.remove(id);
  }
}
