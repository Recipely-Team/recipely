/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ replace: mockReplace }) }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import type { Failure } from '@shared-kernel/core';
import { NetworkFailure } from '@core/failure';
import type { ApplicationStores } from '@application/di/application-stores';
import type { AuthStore } from '@application/auth/auth-store-contract';
import { failureToastMessage } from '@presentation/base/errors/failure-lookups';
import { RoutePaths } from '@presentation/base/constants';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useDeleteAccount } from '@presentation/base/hooks/auth/use-delete-account';
import { t } from '@presentation/i18n';

const mount = (outcome: Failure | null): ReturnType<typeof renderHookIn<ReturnType<typeof useDeleteAccount>>> => {
  const authStore = createStore<Pick<AuthStore, 'deleteAccount'>>(() => ({ deleteAccount: async () => outcome }));
  return renderHookIn(() => useDeleteAccount(), { authStore } as unknown as Partial<ApplicationStores>);
};

describe('useDeleteAccount', () => {
  beforeEach(() => {
    mockReplace.mockClear();
  });

  it('starts closed, idle and without an error', () => {
    const hook = mount(null);

    expect(hook.current).toMatchObject({ visible: false, deleting: false, error: undefined });
  });

  it('opens and closes the confirmation sheet', () => {
    const hook = mount(null);

    act(() => hook.current.open());
    expect(hook.current.visible).toBe(true);
    act(() => hook.current.close());

    expect(hook.current.visible).toBe(false);
  });

  it('closes the sheet and sends the user to sign-in once the account is gone', async () => {
    const hook = mount(null);
    act(() => hook.current.open());

    await act(async () => hook.current.confirm());

    expect(hook.current.visible).toBe(false);
    expect(hook.current.deleting).toBe(false);
    expect(mockReplace).toHaveBeenCalledWith(RoutePaths.login);
  });

  it('keeps the sheet open and shows the reason when the server refuses, without leaving the page', async () => {
    const failure = new NetworkFailure('offline');
    const hook = mount(failure);
    act(() => hook.current.open());

    await act(async () => hook.current.confirm());

    expect(hook.current.visible).toBe(true);
    expect(hook.current.deleting).toBe(false);
    expect(hook.current.error).toBe(failureToastMessage(t(), failure));
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('clears an earlier error when the sheet is opened again', async () => {
    const hook = mount(new NetworkFailure('offline'));
    act(() => hook.current.open());
    await act(async () => hook.current.confirm());

    act(() => hook.current.close());
    act(() => hook.current.open());

    expect(hook.current.error).toBeUndefined();
  });
});
