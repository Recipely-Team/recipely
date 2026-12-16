import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import type { Page } from '@domain/common/page';
import type { BlockedPersonEntity } from '@domain/blocks/blocked-person-entity';

/** Who the signed-in viewer has blocked. A block works both ways and ends follows both ways. */
export interface BlockRepositoryInterface {
  /** The viewer's blocked people, newest first. `page` is 1-based. */
  list(page: number, pageSize: number): Promise<Result<Page<BlockedPersonEntity>, Failure>>;
  block(userId: string): Promise<Result<void, Failure>>;
  unblock(userId: string): Promise<Result<void, Failure>>;
}
