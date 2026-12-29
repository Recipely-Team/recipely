/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@infrastructure/constants/platform', () => ({ isWeb: () => true }));

import type { ApplicationStores } from '@application/di/application-stores';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useRemindersOffer } from '@presentation/app/recipes/hooks/use-reminders-offer';

describe('useRemindersOffer on the web', () => {
  it('never offers reminders, and does not even ask whether to, since a browser has no local reminders', async () => {
    const execute = jest.fn(async () => true);
    const hook = renderHookIn(() => useRemindersOffer(false), {
      shouldOfferReminders: { execute },
      setRemindersChoice: { execute: jest.fn() },
    } as unknown as Partial<ApplicationStores>);
    await Promise.resolve();

    expect(execute).not.toHaveBeenCalled();
    expect(hook.current.visible).toBe(false);
  });
});
