/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockCalls: string[] = [];
const mockRemoval: { wait: Promise<void> } = { wait: Promise.resolve() };
jest.mock('@infrastructure/notifications/push-token-registrar', () => ({
  registerPushToken: async () => {
    mockCalls.push('register');
  },
  unregisterPushToken: async () => {
    mockCalls.push('remove');
    await mockRemoval.wait;
    mockCalls.push('removed');
  },
}));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { ensurePushRegistration } from '@application/notifications/ensure-push-registration';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { usePushRegistration } from '@presentation/bootstrap/use-push-registration';

const signedIn = (id: string) => ({ state: { status: StoreStatus.Authenticated, session: { user: { id } } } });
const signedOut = { state: { status: StoreStatus.Unauthenticated } };
const loading = { state: { status: StoreStatus.Loading } };

const open = () => {
  const authStore = createStore<object>(() => loading);
  const stores = { authStore, registerDeviceToken: { execute: jest.fn() } } as unknown as ApplicationStores;
  const Probe = (): null => {
    usePushRegistration(stores);
    return null;
  };
  renderComponent(<Probe />);
  return (next: object) => act(async () => authStore.setState(next));
};

describe('usePushRegistration', () => {
  beforeEach(() => {
    mockCalls.length = 0;
    mockRemoval.wait = Promise.resolve();
  });

  it('stops a signed-out account from notifying this phone', async () => {
    const become = open();
    await become(signedIn('ada'));
    await become(signedOut);
    expect(mockCalls).toEqual(['register', 'remove', 'removed']);
  });

  it('registers the next person who signs in, after the old token is gone', async () => {
    const become = open();
    let finishRemoval = (): void => undefined;
    mockRemoval.wait = new Promise((resolve) => {
      finishRemoval = resolve;
    });
    await become(signedIn('ada'));
    await become(signedOut);
    await become(loading);
    await become(signedIn('bob'));
    expect(mockCalls).toEqual(['register', 'remove']);
    await act(async () => finishRemoval());
    expect(mockCalls).toEqual(['register', 'remove', 'removed', 'register']);
  });

  it('leaves a guest and a renewed session alone', async () => {
    const become = open();
    await become(signedOut);
    expect(mockCalls).toEqual([]);
    await become(signedIn('ada'));
    await become(signedIn('ada'));
    expect(mockCalls).toEqual(['register']);
  });

  it('tries again when a screen has just been given permission', async () => {
    const become = open();
    await become(signedIn('ada'));
    await act(async () => ensurePushRegistration());
    expect(mockCalls).toEqual(['register', 'register']);
  });
});
