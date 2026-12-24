/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockPush = jest.fn();
const mockRemove = jest.fn();
const mockLast = jest.fn();
let mockIsWeb = false;
let mockListener: ((response: unknown) => void) | null = null;
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@infrastructure/constants/platform', () => ({ isWeb: () => mockIsWeb, isIos: () => true }));
jest.mock('expo-notifications', () => ({
  addNotificationResponseReceivedListener: (fn: (response: unknown) => void) => {
    mockListener = fn;
    return { remove: mockRemove };
  },
  getLastNotificationResponseAsync: () => mockLast(),
}));

import { act } from 'react-test-renderer';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { RoutePaths } from '@presentation/base/constants';
import { usePushNotificationTap } from '@presentation/base/hooks/notifications/use-push-notification-tap';

const tap = (data: Record<string, unknown> | undefined) => ({ notification: { request: { content: { data } } } });

const mount = async (last: unknown = null) => {
  mockLast.mockResolvedValue(last);
  const hook = renderHookIn(() => usePushNotificationTap());
  await act(async () => undefined);
  return hook;
};

describe('usePushNotificationTap', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsWeb = false;
    mockListener = null;
  });

  it('listens for nothing on the web', async () => {
    mockIsWeb = true;
    await mount();
    expect(mockListener).toBeNull();
    expect(mockLast).not.toHaveBeenCalled();
  });

  it('opens the editor on the draft a finished import names', async () => {
    await mount();
    act(() => mockListener?.(tap({ type: 'import_done', draftId: 'd-1' })));
    expect(mockPush).toHaveBeenCalledWith({ pathname: RoutePaths.createRecipe, params: { draftId: 'd-1' } });
  });

  it('opens a recipe, encoding an id that would break the path', async () => {
    await mount();
    act(() => mockListener?.(tap({ type: 'like', recipeId: 'a/b c' })));
    expect(mockPush).toHaveBeenCalledWith(RoutePaths.recipeDetail('a%2Fb%20c'));
  });

  it('opens the recipe with the comment to highlight', async () => {
    await mount();
    act(() => mockListener?.(tap({ type: 'comment', recipeId: 'r1', commentId: 'c é' })));
    expect(mockPush).toHaveBeenCalledWith(`${RoutePaths.recipeDetail('r1')}?commentId=c%20%C3%A9`);
  });

  it('prefers the draft when a payload names both a draft and a recipe', async () => {
    await mount();
    act(() => mockListener?.(tap({ type: 'import_done', draftId: 'd-1', recipeId: 'r1' })));
    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith(expect.objectContaining({ pathname: RoutePaths.createRecipe }));
  });

  it.each([
    ['a payload with no data', undefined],
    ['a payload with no type', { recipeId: 'r1' }],
    ['an empty type', { type: '', recipeId: 'r1' }],
    ['a timer notification, which has its own handler', { type: 'timer_done', recipeId: 'r1' }],
    ['a type that names no destination', { type: 'like' }],
    ['a non-string recipe id', { type: 'like', recipeId: 42 }],
    ['an empty recipe id', { type: 'like', recipeId: '' }],
  ])('goes nowhere for %s', async (_name, data) => {
    await mount();
    act(() => mockListener?.(tap(data)));
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('handles the notification that launched the app from a cold start', async () => {
    await mount(tap({ type: 'import_done', draftId: 'cold-1' }));
    expect(mockPush).toHaveBeenCalledWith({ pathname: RoutePaths.createRecipe, params: { draftId: 'cold-1' } });
  });

  it('does nothing when the app was not launched by a notification', async () => {
    await mount(null);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('stops listening when it unmounts', async () => {
    const hook = await mount();
    expect(mockRemove).not.toHaveBeenCalled();
    hook.unmount();
    expect(mockRemove).toHaveBeenCalledTimes(1);
  });
});
