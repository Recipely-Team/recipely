import { useState } from 'react';
import { router, type Href } from 'expo-router';
import { CharConstants } from '@core/constants';
import { ConflictFailure, type Failure } from '@core/failure';
import { CollectionName } from '@domain/collections/collection-name';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import type { AssistantActionResultType } from '@domain/assistant/actions/assistant-action-result';
import { StoreStatus } from '@application/store/store-status';
import { loadedItems } from '@application/store/paging/loaded-items';
import { RoutePaths } from '@presentation/base/constants/route-paths';
import { parseKeyValue } from '@presentation/base/hooks/assistant/args/resolving/parse-key-value';
import { useAssistantAction } from '@presentation/base/hooks/assistant/actions/use-assistant-action';
import { useAssistantConfirmation } from '@presentation/base/hooks/assistant/actions/use-assistant-confirmation';
import { useSignedInUserId } from '@presentation/base/hooks/auth/use-signed-in-user-id';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { useStores } from '@presentation/bootstrap/use-stores';

/** A name the user said resolved to one of their collections, or the answer to give instead. */
type CollectionLookupType = { found: CollectionEntity } | { answer: AssistantActionResultType };

/** What the host renders: the collection waiting for a spoken (or tapped) yes. */
interface AssistantCollectionActions {
  pendingDelete: CollectionEntity | null;
  confirmDelete: () => void;
  cancelDelete: () => void;
}

const failed = (failure: Failure): AssistantActionResultType => ({
  ok: false,
  error: failure instanceof ConflictFailure ? AssistantActionError.NameTaken : AssistantActionError.Failed,
});

/**
 * Collections by voice, from anywhere: make, open, rename and delete one by its name.
 *
 * @remarks
 * - **Global, registered beside the pill** (`AssistantCollectionsHost`): "open my desserts
 *   collection" is said from the feed as often as from My Recipes, and none of these needs a
 *   recipe on screen. Saving the open recipe into one is the recipe screen's
 *   (`useAssistantSaveToCollection`).
 * - **A name is matched ignoring case** among the loaded collections, loading them first when
 *   nothing has yet (`CollectionEntity.isNamed`).
 * - **Delete asks first.** It is in `CONFIRMED_ACTIONS`: the handler only marks the collection
 *   pending and answers `awaiting`; the host's sheet and a spoken yes do the deleting.
 * - **Rename takes `old=new`**, the key=value shape the other two-part actions use.
 */
export const useAssistantCollectionActions = (): AssistantCollectionActions => {
  const { collectionsStore } = useStores();
  const userId = useSignedInUserId();
  const [pendingDelete, setPendingDelete] = useState<CollectionEntity | null>(null);

  const lookUp = async (raw: string | undefined): Promise<CollectionLookupType> => {
    if (userId === null) return { answer: { ok: false, error: AssistantActionError.SignedOut } };
    const name = CollectionName.create(raw ?? CharConstants.empty);
    if (!name.ok) return { answer: { ok: false, error: AssistantActionError.Empty } };
    if (collectionsStore.getState().collections.status !== StoreStatus.Loaded) await collectionsStore.getState().load();
    const collections = collectionsStore.getState().collections;
    if (collections.status === StoreStatus.Error) return { answer: { ok: false, error: AssistantActionError.Failed } };
    const found = loadedItems(collections).find((collection) => collection.isNamed(name.value));
    return found === undefined ? { answer: { ok: false, error: AssistantActionError.NotFound } } : { found };
  };

  useAssistantAction(AssistantAction.CreateCollection, async (arg?: string): Promise<AssistantActionResultType> => {
    if (userId === null) return { ok: false, error: AssistantActionError.SignedOut };
    const name = arg?.trim() ?? CharConstants.empty;
    if (name === CharConstants.empty) return { ok: false, error: AssistantActionError.Empty };
    const created = await collectionsStore.getState().create(name);
    return created.ok ? { ok: true, title: created.value.name } : failed(created.failure);
  });

  useAssistantAction(AssistantAction.OpenCollection, async (arg?: string): Promise<AssistantActionResultType> => {
    const lookup = await lookUp(arg);
    if ('answer' in lookup) return lookup.answer;
    router.navigate(RoutePaths.collection(lookup.found.id) as Href);
    return { ok: true, title: lookup.found.name };
  });

  useAssistantAction(AssistantAction.RenameCollection, async (arg?: string): Promise<AssistantActionResultType> => {
    const parsed = parseKeyValue(arg);
    if (parsed === null) return { ok: false, error: AssistantActionError.ExpectedKeyEqualsValue };
    const lookup = await lookUp(parsed.key);
    if ('answer' in lookup) return lookup.answer;
    const renamed = await collectionsStore.getState().rename(lookup.found.id, parsed.value);
    return renamed.ok ? { ok: true, title: renamed.value.name } : failed(renamed.failure);
  });

  useAssistantAction(AssistantAction.DeleteCollection, async (arg?: string): Promise<AssistantActionResultType> => {
    const lookup = await lookUp(arg);
    if ('answer' in lookup) return lookup.answer;
    // Opens the confirm sheet; never deletes on the model's say-so.
    setPendingDelete(lookup.found);
    return { ok: true, awaiting: true, title: lookup.found.name };
  });

  const confirmDelete = (): void => {
    // The model already answered "awaiting": a failed delete must still reach the user.
    if (pendingDelete !== null) {
      void collectionsStore.getState().remove(pendingDelete.id).then((failure) => {
        if (failure !== null) showErrorToast(failure);
      });
    }
    setPendingDelete(null);
  };
  const cancelDelete = (): void => setPendingDelete(null);
  useAssistantConfirmation(pendingDelete !== null, confirmDelete, cancelDelete);

  return { pendingDelete, confirmDelete, cancelDelete };
};
