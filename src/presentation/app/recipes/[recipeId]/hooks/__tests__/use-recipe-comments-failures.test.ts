/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { ApplicationStores } from '@application/di/application-stores';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { failureToastMessage } from '@presentation/base/errors/failure-lookups';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { t } from '@presentation/i18n';
import { useRecipeComments } from '@presentation/app/recipes/[recipeId]/hooks/comments/use-recipe-comments';

const offline = new NetworkFailure('offline');

const mount = (userId: string | null = 'u1', requestGate = jest.fn((run: () => void) => run())) => {
  const state = { byRecipe: {} as Record<string, { error?: unknown }> };
  const actions = {
    addComment: jest.fn(async () => true),
    deleteComment: jest.fn(async () => true),
    toggleLike: jest.fn(async () => ok(undefined) as unknown),
    loadMore: jest.fn(async () => undefined),
  };
  const commentsStore = createStore(() => ({ ...state, ...actions }));
  const hook = renderHookIn(() => useRecipeComments({ recipeId: 'r1', userId, requestGate }), { commentsStore } as unknown as Partial<ApplicationStores>);
  return { hook, actions, commentsStore, requestGate };
};

describe('useRecipeComments failure paths', () => {
  beforeEach(() => jest.clearAllMocks());

  it('posts through the guest gate, trimmed, and runs the follow-up only once it landed', async () => {
    const { hook, actions } = mount();
    const onPosted = jest.fn();

    await act(async () => hook.current.onAddComment('  Harika olmuş  ', onPosted));

    expect(actions.addComment).toHaveBeenCalledWith('r1', 'Harika olmuş');
    expect(onPosted).toHaveBeenCalledTimes(1);
    expect(hook.current.submitError).toBeNull();
  });

  it('keeps the follow-up and shows the store reason when the post failed', async () => {
    const { hook, actions, commentsStore } = mount();
    actions.addComment.mockResolvedValue(false);
    commentsStore.setState({ byRecipe: { r1: { error: offline } } } as never);
    const onPosted = jest.fn();

    await act(async () => hook.current.onAddComment('Harika', onPosted));

    expect(onPosted).not.toHaveBeenCalled();
    expect(hook.current.submitError).toBe(failureToastMessage(t(), offline));
  });

  it('shows the generic error when the post failed with no reason on record', async () => {
    const { hook, actions } = mount();
    actions.addComment.mockResolvedValue(false);

    await act(async () => hook.current.onPostComment('Harika'));

    expect(hook.current.submitError).toBe(t().comments.error);
  });

  it('does not post a blank comment', async () => {
    const { hook, actions } = mount();

    await act(async () => hook.current.onPostComment('   '));

    expect(actions.addComment).not.toHaveBeenCalled();
  });

  it('does not post while the gate holds a guest', async () => {
    const { hook, actions } = mount('u1', jest.fn());

    await act(async () => hook.current.onPostComment('Harika'));

    expect(actions.addComment).not.toHaveBeenCalled();
  });

  describe('liking', () => {
    it('toggles the like of the comment', async () => {
      const { hook, actions } = mount();

      await act(async () => hook.current.onToggleCommentLike('c1'));

      expect(actions.toggleLike).toHaveBeenCalledWith('r1', 'c1');
      expect(showErrorToast).not.toHaveBeenCalled();
    });

    it('tells the user when the like was not saved', async () => {
      const { hook, actions } = mount();
      actions.toggleLike.mockResolvedValue(fail(offline));

      await act(async () => hook.current.onToggleCommentLike('c1'));

      expect(showErrorToast).toHaveBeenCalledWith(offline);
    });

    it('does nothing for a guest who got past the gate', async () => {
      const { hook, actions } = mount(null);

      await act(async () => hook.current.onToggleCommentLike('c1'));

      expect(actions.toggleLike).not.toHaveBeenCalled();
    });
  });

  it('loads the next page of comments', () => {
    const { hook, actions } = mount();

    hook.current.onLoadMoreComments();

    expect(actions.loadMore).toHaveBeenCalledWith('r1');
  });

  describe('removing a comment', () => {
    it('shows the failure when the removal was refused', async () => {
      const { hook, actions, commentsStore } = mount();
      actions.deleteComment.mockResolvedValue(false);
      commentsStore.setState({ byRecipe: { r1: { error: offline } } } as never);

      act(() => hook.current.removal.request('c1'));
      await act(async () => hook.current.removal.confirm());

      expect(showErrorToast).toHaveBeenCalledWith(offline);
    });
  });
});
