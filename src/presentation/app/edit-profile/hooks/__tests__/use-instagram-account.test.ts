/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@presentation/base/hooks/instagram/use-instagram-connection', () => ({ useInstagramConnection: () => ({ status: 'idle' }) }));
jest.mock('@presentation/base/hooks/instagram/use-instagram-connect', () => ({ useInstagramConnect: () => ({ phase: 'idle', connect: jest.fn() }) }));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn(), showSuccessToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure, type Failure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import type { ApplicationStores } from '@application/di/application-stores';
import { RoutePaths } from '@presentation/base/constants';
import { showErrorToast, showSuccessToast } from '@presentation/base/feedback/show-toast';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useInstagramAccount } from '@presentation/app/edit-profile/hooks/use-instagram-account';
import { t } from '@presentation/i18n';

const mount = (disconnect: () => Promise<Result<void, Failure>>) => {
  const refreshCreatorClaim = jest.fn(async () => null);
  const stores = {
    instagramStore: createStore(() => ({ disconnect })),
    authStore: createStore(() => ({ refreshCreatorClaim })),
  } as unknown as Partial<ApplicationStores>;
  return { hook: renderHookIn(() => useInstagramAccount(), stores), refreshCreatorClaim };
};

describe('useInstagramAccount', () => {
  beforeEach(() => jest.clearAllMocks());

  it('opens and closes the disconnect question', () => {
    const { hook } = mount(async () => ok(undefined));

    act(() => hook.current.openDisconnect());
    expect(hook.current.isDisconnectOpen).toBe(true);
    act(() => hook.current.closeDisconnect());

    expect(hook.current.isDisconnectOpen).toBe(false);
  });

  it('disconnects, re-reads the creator claims and says so', async () => {
    const { hook, refreshCreatorClaim } = mount(async () => ok(undefined));
    act(() => hook.current.openDisconnect());

    await act(async () => hook.current.confirmDisconnect());

    expect(hook.current.isDisconnectOpen).toBe(false);
    expect(hook.current.isDisconnecting).toBe(false);
    expect(refreshCreatorClaim).toHaveBeenCalledTimes(1);
    expect(showSuccessToast).toHaveBeenCalledWith(t().instagram.disconnectedToast);
  });

  it('shows the failure and leaves the claims alone when the server refuses', async () => {
    const failure = new NetworkFailure('offline');
    const { hook, refreshCreatorClaim } = mount(async () => fail(failure));
    act(() => hook.current.openDisconnect());

    await act(async () => hook.current.confirmDisconnect());

    expect(showErrorToast).toHaveBeenCalledWith(failure);
    expect(showSuccessToast).not.toHaveBeenCalled();
    expect(refreshCreatorClaim).not.toHaveBeenCalled();
    expect(hook.current.isDisconnecting).toBe(false);
  });

  it('sends one disconnect request however many times the button is pressed while it is in flight', async () => {
    let finish: (result: Result<void, Failure>) => void = () => undefined;
    const disconnect = jest.fn(() => new Promise<Result<void, Failure>>((resolve) => { finish = resolve; }));
    const { hook } = mount(disconnect);

    act(() => {
      hook.current.confirmDisconnect();
      hook.current.confirmDisconnect();
    });
    expect(hook.current.isDisconnecting).toBe(true);
    await act(async () => finish(ok(undefined)));

    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it('opens the automations page', () => {
    const { hook } = mount(async () => ok(undefined));

    hook.current.openAutomations();

    expect(mockPush).toHaveBeenCalledWith(RoutePaths.automations);
  });
});
