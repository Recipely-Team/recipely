import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import { useAssistantAction } from '@presentation/base/hooks/assistant/actions/use-assistant-action';

/** "Add a photo of what I cooked": opens the same picker as the tile; the cook still presses Share. */
export const useAssistantCookedPhoto = (isEnabled: boolean, isSignedIn: boolean, recipeName: string, onAdd: () => void): void => {
  useAssistantAction(
    AssistantAction.AddCookedPhoto,
    async () => {
      if (!isSignedIn) return { ok: false, error: AssistantActionError.SignedOut };
      onAdd();
      return { ok: true, awaiting: true, title: recipeName };
    },
    isEnabled,
  );
};
