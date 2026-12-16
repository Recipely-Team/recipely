import { ok } from '@core/result/result-helpers';
import type { BlockRepositoryInterface } from '@domain/blocks/block-repository-interface';
import type { BlockedPersonEntity } from '@domain/blocks/blocked-person-entity';

type Port = BlockRepositoryInterface;

/** A backend where `people` are blocked, paged as the real one is. Every method is a `jest.fn` a test can re-answer. */
export const fakeBlockRepository = (people: readonly BlockedPersonEntity[] = []): jest.Mocked<BlockRepositoryInterface> => ({
  list: jest.fn(async (page: number, pageSize: number) =>
    ok({
      items: people.slice((page - 1) * pageSize, page * pageSize),
      total: people.length,
      page,
      pageSize,
      hasMore: page * pageSize < people.length,
    }),
  ),
  block: jest.fn<ReturnType<Port['block']>, Parameters<Port['block']>>(async () => ok(undefined)),
  unblock: jest.fn<ReturnType<Port['unblock']>, Parameters<Port['unblock']>>(async () => ok(undefined)),
});
