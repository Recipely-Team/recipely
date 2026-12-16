import type { StoreApi } from 'zustand/vanilla';
import { createStore } from 'zustand/vanilla';
import { ValueConstants } from '@core/constants';
import type { Failure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import { RequestEpoch } from '@application/store/request-epoch';
import { PagedListLoader } from '@application/store/paging/paged-list-loader';
import type { BlocksStore } from '@application/blocks/blocks-store-contract';
import type { ListBlockedPeopleUseCase } from '@application/blocks/list-blocked-people-use-case';
import type { SetBlockedUseCase } from '@application/blocks/set-blocked-use-case';

interface BlocksStoreDeps {
  list: ListBlockedPeopleUseCase;
  setBlocked: SetBlockedUseCase;
  /** Takes the person out of (or lets them back into) what the other stores already hold. */
  onChanged: (userId: string, isBlocked: boolean) => void;
}

/**
 * **Blocked people** — the viewer's list, and the block itself.
 *
 * @remarks
 * - **Nothing is optimistic.** A person is gone once the server agreed; a
 *   refused block that had already hidden them would read as protection.
 * - **An answer from a session that ended** changes nothing.
 */
export const configureBlocksStore = (deps: BlocksStoreDeps): StoreApi<BlocksStore> => {
  const sessions = new RequestEpoch();
  let isSessionCurrent = sessions.start();

  return createStore<BlocksStore>((set, get) => {
    const loader = new PagedListLoader(
      () => get().people,
      (people) => set({ people }),
      (person) => person.id,
    );
    const change = async (userId: string, isBlocked: boolean): Promise<Failure | null> => {
      const isCurrent = isSessionCurrent;
      const result = await deps.setBlocked.execute(userId, isBlocked);
      if (!result.ok) return result.failure;
      if (!isCurrent()) return null;
      if (!isBlocked) loader.removeItem(userId);
      deps.onChanged(userId, isBlocked);
      set((state) => ({ changes: state.changes + ValueConstants.one }));
      return null;
    };

    return {
      people: { status: StoreStatus.Idle },
      changes: ValueConstants.zero,
      load: async () => {
        await loader.refresh((page) => deps.list.execute(page));
      },
      loadMore: () => loader.loadMore(),
      block: (userId) => change(userId, true),
      unblock: (userId) => change(userId, false),
      clear: () => {
        isSessionCurrent = sessions.start();
        loader.reset();
      },
    };
  });
};
