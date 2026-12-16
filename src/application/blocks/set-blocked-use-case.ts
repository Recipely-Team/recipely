import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import type { BlockRepositoryInterface } from '@domain/blocks/block-repository-interface';

/** Blocks (`true`) or unblocks (`false`) a user as the signed-in caller. */
export class SetBlockedUseCase {
  constructor(private readonly repo: BlockRepositoryInterface) {}

  execute(userId: string, shouldBlock: boolean): Promise<Result<void, Failure>> {
    return shouldBlock ? this.repo.block(userId) : this.repo.unblock(userId);
  }
}
