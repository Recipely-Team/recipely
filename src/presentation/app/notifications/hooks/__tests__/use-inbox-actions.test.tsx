/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { ApplicationStores } from '@application/di/application-stores';
import type { NotificationsStore } from '@application/notifications/notifications-store-contract';
import { createStore } from 'zustand/vanilla';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useInboxActions } from '@presentation/app/notifications/hooks/use-inbox-actions';

const storeWith = (actions: Pick<NotificationsStore, 'load' | 'markAllRead'>): Partial<ApplicationStores> => ({
  notificationsStore: createStore<NotificationsStore>(() => actions as unknown as NotificationsStore),
});

describe('useInboxActions', () => {
  beforeEach(() => jest.clearAllMocks());

  it('is refreshing from the pull until the first page has been read again', async () => {
    let finish: () => void = () => undefined;
    const hook = renderHookIn(() => useInboxActions(), storeWith({ load: () => new Promise<void>((resolve) => { finish = resolve; }), markAllRead: async () => ok(undefined) }));

    act(() => hook.current.refresh());
    expect(hook.current.isRefreshing).toBe(true);
    await act(async () => finish());

    expect(hook.current.isRefreshing).toBe(false);
  });

  it('marks everything read without a message when it works', async () => {
    const markAllRead = jest.fn(async () => ok(undefined));
    const hook = renderHookIn(() => useInboxActions(), storeWith({ load: async () => undefined, markAllRead }));

    await act(async () => hook.current.markAll());

    expect(markAllRead).toHaveBeenCalledTimes(1);
    expect(showErrorToast).not.toHaveBeenCalled();
  });

  it('says so when the server refuses, since the store has put the badge back', async () => {
    const failure = new NetworkFailure('offline');
    const hook = renderHookIn(() => useInboxActions(), storeWith({ load: async () => undefined, markAllRead: async () => fail(failure) }));

    await act(async () => hook.current.markAll());

    expect(showErrorToast).toHaveBeenCalledWith(failure);
  });
});
