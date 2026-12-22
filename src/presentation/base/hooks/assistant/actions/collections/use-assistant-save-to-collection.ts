import { useStore } from 'zustand';
import { CharConstants } from '@core/constants';
import { ConflictFailure } from '@core/failure';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import type { AssistantActionResultType } from '@domain/assistant/actions/assistant-action-result';
import { AssistantModelNote } from '@application/assistant/actions/assistant-model-note';
import { useAssistantAction } from '@presentation/base/hooks/assistant/actions/use-assistant-action';
import { useSignedInUserId } from '@presentation/base/hooks/auth/use-signed-in-user-id';
import { useStores } from '@presentation/bootstrap/use-stores';

/**
 * "Save it to Desserts" on the recipe screen: files the recipe in a collection by name.
 *
 * @remarks
 * - **The recipe on screen is the subject**, like `save`; the argument is only the collection.
 * - **No such collection means make it**, and the model is told it was made
 *   (`AssistantModelNote.collectionMadeForRecipe`) so a misheard name does not go unnoticed.
 * - **Filing never un-files.** A recipe already in that collection stays there; the sheet's
 *   toggle is the tap path, and "save it to X" twice must not take it out again.
 * - **The Save to sheet does not open**: the voice path reads the choices without it.
 */
export const useAssistantSaveToCollection = (recipeId: string): void => {
  const { saveToStore } = useStores();
  const userId = useSignedInUserId();
  const fileByName = useStore(saveToStore, (s) => s.fileByName);

  useAssistantAction(AssistantAction.SaveToCollection, async (arg?: string): Promise<AssistantActionResultType> => {
    if (userId === null) return { ok: false, error: AssistantActionError.SignedOut };
    const name = arg?.trim() ?? CharConstants.empty;
    if (name === CharConstants.empty) return { ok: false, error: AssistantActionError.Empty };

    const result = await fileByName(recipeId, name);
    // A name another request took a moment ago is 'taken', not a generic failure.
    if (!result.ok) return { ok: false, error: result.failure instanceof ConflictFailure ? AssistantActionError.NameTaken : AssistantActionError.Failed };
    const { collection, wasCreated } = result.value;
    return wasCreated
      ? { ok: true, title: collection.name, summary: AssistantModelNote.collectionMadeForRecipe(collection.name) }
      : { ok: true, title: collection.name };
  });
};
