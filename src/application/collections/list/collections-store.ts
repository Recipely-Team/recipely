import type { StoreApi } from 'zustand/vanilla';
import { createStore } from 'zustand/vanilla';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import { StoreStatus } from '@application/store/store-status';
import { RequestEpoch } from '@application/store/request-epoch';
import { PagedListLoader } from '@application/store/paging/paged-list-loader';
import { ListPosition } from '@application/store/paging/list-position';
import type { CollectionsStore } from '@application/collections/list/collections-store-contract';
import type { ListCollectionsUseCase } from '@application/collections/list/list-collections-use-case';
import type { CreateCollectionUseCase } from '@application/collections/edit/create-collection-use-case';
import type { RenameCollectionUseCase } from '@application/collections/edit/rename-collection-use-case';
import type { DeleteCollectionUseCase } from '@application/collections/edit/delete-collection-use-case';

interface CollectionsStoreDeps {
  list: ListCollectionsUseCase;
  create: CreateCollectionUseCase;
  rename: RenameCollectionUseCase;
  remove: DeleteCollectionUseCase;
  /** A collection was renamed or deleted: the open collection page follows. */
  onChanged: (collectionId: string, renamed: CollectionEntity | null) => void;
}

/**
 * The viewer's collections — the strip on My Recipes › Saved.
 *
 * @remarks
 * - **Edits land in the loaded list at once** (new first, renamed in place, deleted gone),
 *   so the strip never waits for a re-read.
 * - **An answer from a signed-out session is dropped** (`RequestEpoch`).
 */
export const configureCollectionsStore = (deps: CollectionsStoreDeps): StoreApi<CollectionsStore> => {
  const sessions = new RequestEpoch();
  let isSessionCurrent = sessions.start();

  return createStore<CollectionsStore>((set, get) => {
    const loader = new PagedListLoader(
      () => get().collections,
      (collections) => set({ collections }),
      (collection) => collection.id,
    );
    const fetchPage = (page: number) => deps.list.execute(page);

    return {
      collections: { status: StoreStatus.Idle },
      load: async () => {
        await loader.refresh(fetchPage);
      },
      loadMore: () => loader.loadMore(),
      refreshIfLoaded: () => {
        if (get().collections.status === StoreStatus.Loaded) void loader.refresh(fetchPage);
      },
      create: async (rawName) => {
        const isCurrent = isSessionCurrent;
        const result = await deps.create.execute(rawName);
        if (result.ok && isCurrent()) loader.upsertItem(result.value, ListPosition.Start);
        return result;
      },
      rename: async (collectionId, rawName) => {
        const isCurrent = isSessionCurrent;
        const result = await deps.rename.execute(collectionId, rawName);
        if (!result.ok || !isCurrent()) return result;
        loader.upsertItem(result.value);
        deps.onChanged(collectionId, result.value);
        return result;
      },
      remove: async (collectionId) => {
        const isCurrent = isSessionCurrent;
        const result = await deps.remove.execute(collectionId);
        if (!result.ok) return result.failure;
        if (!isCurrent()) return null;
        loader.removeItem(collectionId);
        deps.onChanged(collectionId, null);
        return null;
      },
      clear: () => {
        isSessionCurrent = sessions.start();
        loader.reset();
      },
    };
  });
};
