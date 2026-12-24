/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showSuccessToast: jest.fn() }));

import { Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { act } from 'react-test-renderer';
import { shoppingItemOf } from '@application/shopping/__fixtures__/shopping-fixtures';
import { showSuccessToast } from '@presentation/base/feedback/show-toast';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { t } from '@presentation/i18n';
import { useShareShoppingList } from '@presentation/app/shopping-list/hooks/use-share-shopping-list';

const ITEMS = [shoppingItemOf({ id: 'i1', label: 'Domates' })];

const settle = (): Promise<void> => act(async () => void (await Promise.resolve()));

describe('useShareShoppingList', () => {
  afterEach(() => jest.restoreAllMocks());
  beforeEach(() => jest.clearAllMocks());

  it('shares the list as text under the list title', () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    const hook = renderHookIn(() => useShareShoppingList(ITEMS));

    expect(hook.current()).toBe(true);

    const [content] = share.mock.calls[0] ?? [];
    expect(content?.title).toBe(t().shopping.title);
    expect(content?.message).toContain('Domates');
  });

  it('shares nothing for an empty list, and says so', () => {
    const share = jest.spyOn(Share, 'share');
    const hook = renderHookIn(() => useShareShoppingList([]));

    expect(hook.current()).toBe(false);
    expect(share).not.toHaveBeenCalled();
  });

  it('copies the list to the clipboard and says so when the share sheet is unavailable', async () => {
    jest.spyOn(Share, 'share').mockRejectedValue(new Error('no share sheet'));
    const hook = renderHookIn(() => useShareShoppingList(ITEMS));

    hook.current();
    await settle();

    expect(Clipboard.setStringAsync).toHaveBeenCalledWith(expect.stringContaining('Domates'));
    expect(showSuccessToast).toHaveBeenCalledWith(t().recipes.shareCopied);
  });

  it('stays quiet, rather than crashing, when neither sharing nor the clipboard works', async () => {
    jest.spyOn(Share, 'share').mockRejectedValue(new Error('no share sheet'));
    jest.mocked(Clipboard.setStringAsync).mockRejectedValue(new Error('no clipboard'));
    const hook = renderHookIn(() => useShareShoppingList(ITEMS));

    hook.current();
    await settle();
    await settle();

    expect(showSuccessToast).not.toHaveBeenCalled();
  });
});
