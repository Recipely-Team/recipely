/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockShareKey = jest.fn((): string => 'share-key');
jest.mock('expo-share-intent', () => ({ getShareExtensionKey: () => mockShareKey() }));

import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { OsIntentId } from '@domain/assistant/os/os-intent-id';
import { RoutePaths } from '@presentation/base/constants';
import { PendingOsIntent } from '@presentation/navigation/pending-os-intent';
import { redirectSystemPath } from '@presentation/app/+native-intent';

describe('redirectSystemPath', () => {
  beforeEach(() => {
    mockShareKey.mockReset();
    mockShareKey.mockReturnValue('share-key');
    PendingOsIntent.take();
  });

  it('parks an assistant shortcut for later and lands on the feed', () => {
    const route = redirectSystemPath({ path: 'recipely://assistant/run?id=searchRecipes&action=search&arg=mercimek', initial: true });

    expect(route).toBe(RoutePaths.recipes);
    expect(PendingOsIntent.take()).toEqual({ id: OsIntentId.SearchRecipes, action: AssistantAction.Search, arg: 'mercimek' });
  });

  it('sends the iOS share extension pointer to the import screen', () => {
    expect(redirectSystemPath({ path: 'recipely:///dataUrl=share-key?nonce=1', initial: false })).toBe(RoutePaths.importRecipe);
    expect(PendingOsIntent.take()).toBeNull();
  });

  it('sends a tap on the lock-screen card to cooking mode at its step', () => {
    expect(redirectSystemPath({ path: 'recipely:///cooking/abc?step=3', initial: true })).toBe('/recipes/abc/cook?step=3');
  });

  it('leaves an ordinary link for the router to match', () => {
    expect(redirectSystemPath({ path: '/recipes/abc', initial: true })).toBe('/recipes/abc');
  });

  it('does not treat a different share key as ours', () => {
    expect(redirectSystemPath({ path: 'recipely:///dataUrl=someone-else', initial: false })).toBe('recipely:///dataUrl=someone-else');
  });

  it('opens on the feed when the share key cannot be read on a cold start', () => {
    mockShareKey.mockImplementation(() => {
      throw new Error('no app group');
    });

    expect(redirectSystemPath({ path: 'recipely:///dataUrl=x', initial: true })).toBe(RoutePaths.recipes);
  });

  it('keeps the incoming path when the share key cannot be read on a warm start', () => {
    mockShareKey.mockImplementation(() => {
      throw new Error('no app group');
    });

    expect(redirectSystemPath({ path: '/profile', initial: false })).toBe('/profile');
  });

  it('opens the app on a broken lock-screen card link instead of stopping it', () => {
    expect(redirectSystemPath({ path: 'recipely://cooking/%', initial: false })).toBe('recipely://cooking/%');
  });
});
