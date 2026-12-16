import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import type { Page } from '@domain/common/page';
import type { BlockedPersonEntity } from '@domain/blocks/blocked-person-entity';
import type { BlockRepositoryInterface } from '@domain/blocks/block-repository-interface';
import { PageSizes } from '@application/config/page-sizes';

/** One page of the people the viewer blocked, newest first. */
export class ListBlockedPeopleUseCase {
  constructor(private readonly repo: BlockRepositoryInterface) {}

  execute(page: number): Promise<Result<Page<BlockedPersonEntity>, Failure>> {
    return this.repo.list(page, PageSizes.blockedPeople);
  }
}
