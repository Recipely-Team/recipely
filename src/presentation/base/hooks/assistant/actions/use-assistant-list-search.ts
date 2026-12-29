import { useCallback } from 'react';
import { CharConstants, ValueConstants } from '@core/constants';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import type { AssistantActionResultType } from '@domain/assistant/actions/assistant-action-result';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import { AssistantModelNote } from '@application/assistant/actions/assistant-model-note';
import { StoreStatus } from '@application/store/store-status';
import { useStores } from '@presentation/bootstrap/use-stores';
import { useAssistantAction } from '@presentation/base/hooks/assistant/actions/use-assistant-action';

/**
 * "Find the chicken ones in my saved recipes": searches the list on screen, not
 * every recipe (`search` does that). No words clears the search.
 *
 * @remarks
 * - **It answers with the count**, waiting for the server, so the model speaks
 *   about rows that are there. The words also land in the field.
 */
export const useAssistantListSearch = (listId: string | null, onChangeText: (text: string) => void): void => {
  const { recipeListSearchStore } = useStores();
  useAssistantAction(
    AssistantAction.SearchHere,
    useCallback(
      async (arg?: string): Promise<AssistantActionResultType> => {
        const words = (arg ?? CharConstants.empty).trim();
        onChangeText(words);
        if (listId === null || words === CharConstants.empty) return { ok: true };
        await recipeListSearchStore.getState().search(listId, words);
        const { results } = recipeListSearchStore.getState();
        if (results.status === StoreStatus.Error) return { ok: false, error: AssistantActionError.NotReady };
        if (results.status !== StoreStatus.Loaded) return { ok: true };
        const found = results.total;
        return found === ValueConstants.zero
          ? { ok: true, n: { found }, summary: AssistantModelNote.searchFoundNothing(words) }
          : { ok: true, n: { found } };
      },
      [listId, onChangeText, recipeListSearchStore],
    ),
    listId !== null,
  );
};
