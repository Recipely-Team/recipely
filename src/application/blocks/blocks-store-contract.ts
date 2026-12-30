import type { Failure } from '@shared-kernel/core';
import type { BlockedPersonEntity } from '@domain/blocks/blocked-person-entity';
import type { PagedList } from '@application/store/paging/paged-list';

export interface BlocksStore {
  /** The people the viewer blocked, newest first, paged on scroll. */
  people: PagedList<BlockedPersonEntity>;
  /** Counts blocks and unblocks, so a list that hides blocked people knows to ask again. */
  changes: number;
  /** Reads the first page; a loaded list stays on screen meanwhile. */
  load: () => Promise<void>;
  loadMore: () => Promise<void>;
  /** Null when the person is blocked, or why not. */
  block: (userId: string) => Promise<Failure | null>;
  unblock: (userId: string) => Promise<Failure | null>;
  /** Forgets the list. Called when the session ends. */
  clear: () => void;
}
