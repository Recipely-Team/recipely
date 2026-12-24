/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@presentation/base/feedback/show-toast', () => ({ showWarningToast: jest.fn() }));
jest.mock('@application/notifications/ensure-push-registration', () => ({ ensurePushRegistration: jest.fn() }));

import { act } from 'react-test-renderer';
import { ensurePushRegistration } from '@application/notifications/ensure-push-registration';
import type { ApplicationStores } from '@application/di/application-stores';
import { showWarningToast } from '@presentation/base/feedback/show-toast';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useRemindersSetting } from '@presentation/base/hooks/notifications/use-reminders-setting';
import { en } from '@presentation/i18n/locales/en';

const flush = async (): Promise<void> => {
  await act(async () => {
    await new Promise((resolve) => setImmediate(resolve));
  });
};

const stores = (stored: boolean, setTo: (next: boolean) => Promise<boolean>): Partial<ApplicationStores> => ({
  getRemindersEnabled: { execute: async () => stored } as unknown as ApplicationStores['getRemindersEnabled'],
  setRemindersChoice: { execute: setTo } as unknown as ApplicationStores['setRemindersChoice'],
});

describe('useRemindersSetting', () => {
  beforeEach(() => jest.clearAllMocks());

  it('shows the stored choice once it has been read', async () => {
    const hook = renderHookIn(() => useRemindersSetting(), stores(true, async () => true));
    await flush();

    expect(hook.current.enabled).toBe(true);
  });

  it('turns on at once, is busy while the permission is asked, and registers for push when it was granted', async () => {
    let answer: (isOn: boolean) => void = () => undefined;
    const hook = renderHookIn(() => useRemindersSetting(), stores(false, () => new Promise((resolve) => { answer = resolve; })));
    await flush();

    act(() => hook.current.onChange(true));
    expect([hook.current.enabled, hook.current.busy]).toEqual([true, true]);
    await act(async () => answer(true));

    expect([hook.current.enabled, hook.current.busy]).toEqual([true, false]);
    expect(ensurePushRegistration).toHaveBeenCalledTimes(1);
  });

  it('switches back off and says why when the system refused the permission', async () => {
    const hook = renderHookIn(() => useRemindersSetting(), stores(false, async () => false));
    await flush();

    act(() => hook.current.onChange(true));
    await flush();

    expect(hook.current.enabled).toBe(false);
    expect(showWarningToast).toHaveBeenCalledWith(en.reminders.permissionDenied);
    expect(ensurePushRegistration).not.toHaveBeenCalled();
  });

  it('turning off needs no permission and shows no warning', async () => {
    const hook = renderHookIn(() => useRemindersSetting(), stores(true, async () => false));
    await flush();

    act(() => hook.current.onChange(false));
    await flush();

    expect([hook.current.enabled, hook.current.busy]).toEqual([false, false]);
    expect(showWarningToast).not.toHaveBeenCalled();
  });

  it('falls back to off and stops being busy when saving the choice fails', async () => {
    const hook = renderHookIn(() => useRemindersSetting(), stores(false, async () => { throw new Error('disk full'); }));
    await flush();

    act(() => hook.current.onChange(true));
    await flush();

    expect([hook.current.enabled, hook.current.busy]).toEqual([false, false]);
  });

  it('ignores a stored answer that arrives after the screen was left', async () => {
    const hook = renderHookIn(() => useRemindersSetting(), stores(true, async () => true));
    hook.unmount();

    await expect(flush()).resolves.toBeUndefined();
  });
});
