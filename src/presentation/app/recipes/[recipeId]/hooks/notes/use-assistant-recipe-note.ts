import { useStore } from 'zustand';
import { CharConstants } from '@core/constants';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import type { AssistantActionResultType } from '@domain/assistant/actions/assistant-action-result';
import { useAssistantAction } from '@presentation/base/hooks/assistant/actions/use-assistant-action';
import { useSignedInUserId } from '@presentation/base/hooks/auth/use-signed-in-user-id';
import { useStores } from '@presentation/bootstrap/use-stores';

/** "Note: less salt next time", on the recipe page and in cook mode: writes the whole note; no words clears it. */
export const useAssistantRecipeNote = (recipeId: string): void => {
  const { recipeNoteStore } = useStores();
  const userId = useSignedInUserId();
  const save = useStore(recipeNoteStore, (s) => s.save);
  const remove = useStore(recipeNoteStore, (s) => s.remove);

  useAssistantAction(AssistantAction.SetRecipeNote, async (arg?: string): Promise<AssistantActionResultType> => {
    if (userId === null) return { ok: false, error: AssistantActionError.SignedOut };
    const text = arg?.trim() ?? CharConstants.empty;
    const failure = text === CharConstants.empty ? await remove(recipeId) : await save(recipeId, text);
    return failure === null ? { ok: true } : { ok: false, error: AssistantActionError.Failed };
  });
};
