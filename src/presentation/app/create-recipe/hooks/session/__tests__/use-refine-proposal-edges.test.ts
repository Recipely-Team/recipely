/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn(), showSuccessToast: jest.fn() }));

import { useState } from 'react';
import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { ChatRole } from '@domain/drafts/chat-role';
import { DietProfile } from '@domain/diet/diet-profile';
import type { ChatMessage } from '@domain/drafts/chat-message';
import { NetworkFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import type { ApplicationStores } from '@application/di/application-stores';
import { showErrorToast, showSuccessToast } from '@presentation/base/feedback/show-toast';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { emptyEditable } from '@presentation/app/create-recipe/model/drafting/empty-editable';
import { recipeToEditable } from '@presentation/app/create-recipe/model/drafting/recipe-to-editable';
import { useRefineProposal } from '@presentation/app/create-recipe/hooks/session/use-refine-proposal';

const REFINED = recipeEntityOf({ id: 'r', name: 'Daha baharatlı çorba' });

const mount = (options: { refined?: unknown; refineState?: unknown; chatExpanded?: boolean; history?: ChatMessage[]; diet?: DietProfile } = {}) => {
  const resetRefineState = jest.fn();
  const refineRecipe = jest.fn(async () => options.refined ?? null);
  const recipeAuthoringStore = createStore(() => ({ refineRecipe, resetRefineState, refineState: options.refineState ?? { status: StoreStatus.Idle } }));
  const hook = renderHookIn(
    () => {
      const [recipe, setRecipe] = useState(emptyEditable);
      const [chatHistory, setChatHistory] = useState<ChatMessage[]>(options.history ?? []);
      const refine = useRefineProposal({ recipe, setRecipe, chatHistory, setChatHistory, chatExpanded: options.chatExpanded ?? true, refining: false, readDiet: async () => options.diet });
      return { recipe, chatHistory, setChatHistory, ...refine };
    },
    { recipeAuthoringStore } as unknown as Partial<ApplicationStores>,
  );
  return { hook, refineRecipe, resetRefineState };
};

describe('useRefineProposal edge cases', () => {
  beforeEach(() => jest.clearAllMocks());

  it('says so in a toast when the answer landed behind a closed chat panel', async () => {
    const { hook } = mount({ refined: { recipe: REFINED }, chatExpanded: false });

    await act(async () => hook.current.onSubmitRefine('daha baharatlı yap'));

    expect(hook.current.proposal).not.toBeNull();
    expect(showSuccessToast).toHaveBeenCalledTimes(1);
  });

  it('stays quiet when the panel is open, since the user is looking at the answer', async () => {
    const { hook } = mount({ refined: { recipe: REFINED }, chatExpanded: true });

    await act(async () => hook.current.onSubmitRefine('daha baharatlı yap'));

    expect(showSuccessToast).not.toHaveBeenCalled();
  });

  it('answers in the chat but proposes nothing when the AI changed nothing', async () => {
    const { hook, resetRefineState } = mount({ refined: { recipe: REFINED } });
    await act(async () => hook.current.onSubmitRefine('daha baharatlı yap'));
    act(() => hook.current.onAcceptProposal());

    await act(async () => hook.current.onSubmitRefine('aynı kalsın'));

    expect(hook.current.proposal).toBeNull();
    expect(hook.current.chatHistory.at(-1)?.role).toBe(ChatRole.Assistant);
    expect(resetRefineState).toHaveBeenCalledTimes(2);
  });

  it('shows the generic AI error in the chat when the refine failed for no reason the store can name', async () => {
    const { hook } = mount({ refined: null, refineState: { status: StoreStatus.Idle } });

    await act(async () => hook.current.onSubmitRefine('daha baharatlı yap'));

    expect(hook.current.chatHistory.at(-1)).toMatchObject({ role: ChatRole.Assistant, error: true });
    expect(showErrorToast).not.toHaveBeenCalled();
    expect(hook.current.proposal).toBeNull();
  });

  it('toasts the failure and shows its reason in the chat when the store holds one', async () => {
    const failure = new NetworkFailure('offline');
    const { hook } = mount({ refined: null, refineState: { status: StoreStatus.Error, failure } });

    await act(async () => hook.current.onSubmitRefine('daha baharatlı yap'));

    expect(showErrorToast).toHaveBeenCalledWith(failure);
    expect(hook.current.chatHistory.at(-1)).toMatchObject({ error: true });
  });

  // "Your diet goes with the request" held for the first recipe only: a change could bring peanuts in.
  it('sends the diet with a change too', async () => {
    const diet = DietProfile.empty.withAvoided('peanuts', true);
    const { hook, refineRecipe } = mount({ diet });

    await act(async () => hook.current.onSubmitRefine('a crunchy topping'));

    expect(refineRecipe).toHaveBeenCalledWith(expect.anything(), 'a crunchy topping', [], diet);
  });

  it('does not ask the AI for a blank instruction', async () => {
    const { hook, refineRecipe } = mount();

    await act(async () => hook.current.onSubmitRefine('   '));

    expect(refineRecipe).not.toHaveBeenCalled();
    expect(hook.current.chatHistory).toEqual([]);
  });

  it('has nothing to accept or reject before a proposal exists', () => {
    const { hook } = mount();
    const before = hook.current.recipe;

    act(() => hook.current.onAcceptProposal());
    act(() => hook.current.onRejectProposal());

    expect(hook.current.recipe).toBe(before);
    expect(hook.current.proposal).toBeNull();
  });

  it('rejects a proposal even when the chat no longer holds an assistant turn to mark', async () => {
    const { hook } = mount({ refined: { recipe: REFINED } });
    await act(async () => hook.current.onSubmitRefine('daha baharatlı yap'));
    act(() => hook.current.setChatHistory([]));

    act(() => hook.current.onRejectProposal());

    expect(hook.current.proposal).toBeNull();
    expect(hook.current.recipe.name).toBe('');
  });

  it('accepts a proposal into the recipe', async () => {
    const { hook } = mount({ refined: { recipe: REFINED } });
    await act(async () => hook.current.onSubmitRefine('daha baharatlı yap'));

    act(() => hook.current.onAcceptProposal());

    expect(hook.current.recipe.name).toBe(recipeToEditable(REFINED, []).name);
    expect(hook.current.proposal).toBeNull();
  });
});
