import type { StoreApi } from 'zustand/vanilla';
import { createStore } from 'zustand/vanilla';
import { ValueConstants } from '@core/constants';
import { CancelledFailure } from '@core/failure';
import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import { fail, ok } from '@core/result/result-helpers';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import type { CollectionChoice } from '@domain/collections/collection-choice';
import { CollectionName } from '@domain/collections/collection-name';
import { loadedItems } from '@application/store/paging/loaded-items';
import { StoreStatus } from '@application/store/store-status';
import { RequestEpoch } from '@application/store/request-epoch';
import { PagedListLoader } from '@application/store/paging/paged-list-loader';
import { ListPosition } from '@application/store/paging/list-position';
import type { SaveToStore } from '@application/collections/filing/save-to-store-contract';
import type { FiledByName } from '@application/collections/filing/filed-by-name';
import type { ListCollectionChoicesUseCase } from '@application/collections/filing/list-collection-choices-use-case';
import type { SetRecipeFiledUseCase } from '@application/collections/filing/set-recipe-filed-use-case';

interface SaveToStoreDeps {
  choices: ListCollectionChoicesUseCase;
  setFiled: SetRecipeFiledUseCase;
  create: (rawName: string) => Promise<Result<CollectionEntity, Failure>>;
  /** A recipe went into or out of a collection (filing also saved it). */
  onFiled: (recipeId: string, collectionId: string, isFiled: boolean) => void;
}

/**
 * The Save to sheet: which collections hold one recipe, and ticking them.
 *
 * @remarks
 * - **A tick lands at once** — the row flips when the server answers, never before, so
 *   a refused tick never shows as done.
 * - **Each row is guarded on its own** (`pending`): a second tap while one is on its way is dropped.
 * - **`fileByName` is the spoken path** ("save it to Desserts"): it reads the choices without
 *   opening the sheet, files the recipe only when it is not already there, and makes the
 *   collection when no name matches.
 */
export const configureSaveToStore = (deps: SaveToStoreDeps): StoreApi<SaveToStore> => {
  const sessions = new RequestEpoch();
  let isSessionCurrent = sessions.start();

  return createStore<SaveToStore>((set, get) => {
    const loader = new PagedListLoader<CollectionChoice>(
      () => get().choices,
      (choices) => set({ choices }),
      (choice) => choice.collection.id,
    );
    const start = (recipeId: string, isOpen: boolean): Promise<void> => {
      loader.reset();
      set({ recipeId, isOpen, pending: new Set<string>() });
      return loader.load((page) => deps.choices.execute(recipeId, page));
    };
    const setPending = (collectionId: string, isOn: boolean): void => {
      const pending = new Set(get().pending);
      if (isOn) pending.add(collectionId);
      else pending.delete(collectionId);
      set({ pending });
    };

    const findOnLaterPages = async (recipeId: string, lastPage: number, name: CollectionName): Promise<Result<CollectionChoice | undefined, Failure>> => {
      for (let page = lastPage + ValueConstants.one; ; page += ValueConstants.one) {
        const read = await deps.choices.execute(recipeId, page);
        if (!read.ok) return read;
        const found = read.value.items.find((item) => item.collection.isNamed(name));
        if (found !== undefined || !read.value.hasMore || read.value.items.length === ValueConstants.zero) return ok(found);
      }
    };
    const fileFoundLater = async (recipeId: string, choice: CollectionChoice): Promise<Result<FiledByName, Failure>> => {
      if (!choice.holdsRecipe) {
        const filed = await deps.setFiled.execute(choice.collection.id, recipeId, true);
        if (!filed.ok) return filed;
        deps.onFiled(recipeId, choice.collection.id, true);
      }
      return ok({ collection: choice.collection, wasCreated: false });
    };

    return {
      recipeId: null,
      isOpen: false,
      choices: { status: StoreStatus.Idle },
      pending: new Set<string>(),
      open: (recipeId) => start(recipeId, true),
      offer: async (recipeId) => {
        await start(recipeId, false);
        const choices = get().choices;
        // A failed read is not "no collections": the sheet opens on its error and Retry.
        const hasAny = choices.status === StoreStatus.Error || (choices.status === StoreStatus.Loaded && choices.total > ValueConstants.zero);
        if (get().recipeId === recipeId) set({ isOpen: hasAny });
        return hasAny;
      },
      loadMore: () => loader.loadMore(),
      toggle: async (collectionId) => {
        const { recipeId, choices, pending } = get();
        if (recipeId === null || pending.has(collectionId) || choices.status !== StoreStatus.Loaded) return null;
        const choice = choices.items.find((item) => item.collection.id === collectionId);
        if (choice === undefined) return null;
        const isCurrent = isSessionCurrent;
        const shouldFile = !choice.holdsRecipe;
        setPending(collectionId, true);
        const result = await deps.setFiled.execute(collectionId, recipeId, shouldFile);
        setPending(collectionId, false);
        if (!result.ok) return result.failure;
        if (!isCurrent()) return null;
        const delta = shouldFile ? ValueConstants.one : -ValueConstants.one;
        if (get().recipeId === recipeId) loader.upsertItem({ collection: choice.collection.withCountChangedBy(delta), holdsRecipe: shouldFile });
        deps.onFiled(recipeId, collectionId, shouldFile);
        return null;
      },
      createAndFile: async (rawName) => {
        const recipeId = get().recipeId;
        const isCurrent = isSessionCurrent;
        const created = await deps.create(rawName);
        if (!created.ok || recipeId === null || !isCurrent()) return created;
        const filed = await deps.setFiled.execute(created.value.id, recipeId, true);
        if (!isCurrent()) return filed.ok ? created : filed;
        if (!filed.ok) {
          // It exists now: show it unticked, or a retry with the same name answers "taken".
          if (get().recipeId === recipeId) loader.upsertItem({ collection: created.value, holdsRecipe: false }, ListPosition.Start);
          return filed;
        }
        if (get().recipeId === recipeId) {
          loader.upsertItem({ collection: created.value.withCountChangedBy(ValueConstants.one), holdsRecipe: true }, ListPosition.Start);
        }
        deps.onFiled(recipeId, created.value.id, true);
        return ok(created.value);
      },
      fileByName: async (recipeId, rawName) => {
        const name = CollectionName.create(rawName);
        if (!name.ok) return name;
        const { recipeId: current, choices: held, isOpen } = get();
        // Only an open sheet is current: collections made, renamed or deleted since an offer are not in it.
        const isSheetCurrent = current === recipeId && isOpen && held.status === StoreStatus.Loaded;
        if (!isSheetCurrent) await start(recipeId, current === recipeId && isOpen);
        const choices = get().choices;
        if (choices.status === StoreStatus.Error) return fail(choices.failure);
        // Reset under us (another recipe's sheet, a sign-out): nothing proves the name is missing.
        if (choices.status !== StoreStatus.Loaded || get().recipeId !== recipeId) return fail(new CancelledFailure());
        const choice = loadedItems(choices).find((item) => item.collection.isNamed(name.value));
        if (choice === undefined && choices.hasMore) {
          // Past the loaded pages: read on without touching the sheet's list, so a scroll in flight is not disturbed.
          const isCurrent = isSessionCurrent;
          const later = await findOnLaterPages(recipeId, choices.page, name.value);
          if (!later.ok) return later;
          if (!isCurrent() || get().recipeId !== recipeId) return fail(new CancelledFailure());
          if (later.value !== undefined) return fileFoundLater(recipeId, later.value);
        }
        if (choice === undefined) {
          const created = await get().createAndFile(name.value.value);
          return created.ok ? ok({ collection: created.value, wasCreated: true }) : created;
        }
        if (!choice.holdsRecipe) {
          const failure = await get().toggle(choice.collection.id);
          if (failure !== null) return fail(failure);
        }
        return ok({ collection: choice.collection, wasCreated: false });
      },
      close: () => set({ isOpen: false }),
      clear: () => {
        isSessionCurrent = sessions.start();
        loader.reset();
        set({ recipeId: null, isOpen: false, pending: new Set<string>() });
      },
    };
  });
};
