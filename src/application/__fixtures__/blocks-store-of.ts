import type { StoreApi } from 'zustand/vanilla';
import type { BlocksStore } from '@application/blocks/blocks-store-contract';
import { configureBlocksStore } from '@application/blocks/blocks-store';
import { ListBlockedPeopleUseCase } from '@application/blocks/list-blocked-people-use-case';
import { SetBlockedUseCase } from '@application/blocks/set-blocked-use-case';
import type { BlockRepositoryInterface } from '@domain/blocks/block-repository-interface';
import { fakeBlockRepository } from '@application/__fixtures__/fake-block-repository';

/** The real blocks store over a repository the test supplies; nobody is blocked by default. */
export const blocksStoreOf = (
  repo: BlockRepositoryInterface = fakeBlockRepository(),
  onChanged: (userId: string, isBlocked: boolean) => void = () => undefined,
): StoreApi<BlocksStore> =>
  configureBlocksStore({ list: new ListBlockedPeopleUseCase(repo), setBlocked: new SetBlockedUseCase(repo), onChanged });
