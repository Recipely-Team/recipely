import type { Container } from '@core/di/container';
import { TOKENS } from '@application/di/tokens';
import type { ApplicationStores } from '@application/di/application-stores';
import { configureBlocksStore } from '@application/blocks/blocks-store';
import { ListBlockedPeopleUseCase } from '@application/blocks/list-blocked-people-use-case';
import { SetBlockedUseCase } from '@application/blocks/set-blocked-use-case';
import type { BlockRepositoryInterface } from '@domain/blocks/block-repository-interface';

/** What a block reaches: the lists that already hold the person. */
type BlockedPeopleHolders = Pick<ApplicationStores, 'commentsStore' | 'cookedPhotosStore' | 'creatorProfileStore'>;

/**
 * **Blocks composition** — the blocked people store, wired to the stores a
 * blocked person has to leave. Feeds and the creators list are re-read by
 * their screens on focus.
 */
export const registerBlocks = (container: Container, holders: BlockedPeopleHolders): Pick<ApplicationStores, 'blocksStore'> => {
  const repo = container.resolve<BlockRepositoryInterface>(TOKENS.BlockRepository);
  const blocksStore = configureBlocksStore({
    list: new ListBlockedPeopleUseCase(repo),
    setBlocked: new SetBlockedUseCase(repo),
    onChanged: (userId, isBlocked) => {
      holders.creatorProfileStore.getState().applyBlock(userId, isBlocked);
      if (isBlocked) {
        holders.commentsStore.getState().removeAuthor(userId);
        holders.cookedPhotosStore.getState().removeCook(userId);
      } else {
        // Their comments were left out of every cached thread: drop them, and open pages ask again.
        holders.commentsStore.getState().clear();
      }
    },
  });
  return { blocksStore };
};
