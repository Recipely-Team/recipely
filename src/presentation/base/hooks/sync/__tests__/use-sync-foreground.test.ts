import { AppState, type AppStateStatus } from 'react-native';
import { createStore } from 'zustand/vanilla';
import { StoreStatus } from '@application/store/store-status';
import { container } from '@core/di/container';
import { TOKENS } from '@application/di/tokens';
import { FakeNotificationService } from '@application/__fixtures__/fake-notification-service';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useShoppingOutboxSync } from '@presentation/base/hooks/sync/use-shopping-outbox-sync';
import { useUnreadNotificationsSync } from '@presentation/base/hooks/sync/use-unread-notifications-sync';

const authOf = (status: string) => createStore(() => ({ state: { status } }));

const listenToAppState = () => {
  let onChange: (next: AppStateStatus) => void = () => undefined;
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((_event: string, handler: (next: AppStateStatus) => void) => {
    onChange = handler;
    return { remove: jest.fn() };
  }) as unknown as typeof AppState.addEventListener);
  return (next: AppStateStatus): void => onChange(next);
};

describe('syncing when the app comes back to the foreground', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    container.reset();
  });

  describe('the unread badge', () => {
    const mount = (status: string) => {
      container.reset();
      const service = new FakeNotificationService();
      container.register(TOKENS.NotificationService, () => service);
      const refreshUnread = jest.fn(async () => undefined);
      const emit = listenToAppState();
      renderHookIn(() => useUnreadNotificationsSync(createStore(() => ({ refreshUnread })) as never, authOf(status) as never));
      refreshUnread.mockClear();
      return { refreshUnread, emit };
    };

    it('refreshes the badge the moment the app becomes active again', () => {
      const { refreshUnread, emit } = mount(StoreStatus.Authenticated);

      emit('active');

      expect(refreshUnread).toHaveBeenCalledTimes(1);
    });

    it('does not refresh when the app goes to the background', () => {
      const { refreshUnread, emit } = mount(StoreStatus.Authenticated);

      emit('background');

      expect(refreshUnread).not.toHaveBeenCalled();
    });

    it('asks the server for nobody when signed out', () => {
      const { refreshUnread, emit } = mount(StoreStatus.Unauthenticated);

      emit('active');

      expect(refreshUnread).not.toHaveBeenCalled();
    });
  });

  describe('the shopping outbox', () => {
    const mount = (status: string) => {
      const syncPending = jest.fn(async () => undefined);
      const emit = listenToAppState();
      renderHookIn(() => useShoppingOutboxSync(createStore(() => ({ syncPending })) as never, authOf(status) as never));
      syncPending.mockClear();
      return { syncPending, emit };
    };

    it('sends the items saved while offline the moment the app becomes active again', () => {
      const { syncPending, emit } = mount(StoreStatus.Authenticated);

      emit('active');

      expect(syncPending).toHaveBeenCalledTimes(1);
    });

    it('waits while the app is in the background, and while signed out', () => {
      const background = mount(StoreStatus.Authenticated);
      background.emit('inactive');
      const guest = mount(StoreStatus.Unauthenticated);
      guest.emit('active');

      expect(background.syncPending).not.toHaveBeenCalled();
      expect(guest.syncPending).not.toHaveBeenCalled();
    });
  });
});
