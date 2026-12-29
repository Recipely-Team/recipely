/**
 * Contract test for `NotificationService`. It must conform to the
 * `NotificationServiceInterface` port, be a full no-op on web (where local
 * notifications are unsupported), and on native delegate permission checks and
 * scheduling to the platform notification API. `expo-notifications` is mocked so
 * nothing touches a real device or push service.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationCategoryAsync: jest.fn((): Promise<void> => Promise.resolve()),
  setNotificationChannelAsync: jest.fn((): Promise<void> => Promise.resolve()),
  getPermissionsAsync: jest.fn((): Promise<{ status: string }> => Promise.resolve({ status: 'granted' })),
  requestPermissionsAsync: jest.fn((): Promise<{ status: string }> => Promise.resolve({ status: 'granted' })),
  scheduleNotificationAsync: jest.fn((): Promise<string> => Promise.resolve('scheduled-id')),
  dismissNotificationAsync: jest.fn((): Promise<void> => Promise.resolve()),
  cancelScheduledNotificationAsync: jest.fn((): Promise<void> => Promise.resolve()),
  getAllScheduledNotificationsAsync: jest.fn((): Promise<unknown[]> => Promise.resolve([])),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  getLastNotificationResponseAsync: jest.fn((): Promise<unknown> => Promise.resolve(null)),
  AndroidImportance: { MAX: 5, HIGH: 4, DEFAULT: 3 },
  SchedulableTriggerInputTypes: { TIME_INTERVAL: 'timeInterval', DATE: 'date' },
}));

import { Platform } from 'react-native';
import * as ExpoNotifications from 'expo-notifications';
import { NotificationService } from '@infrastructure/notifications/notification-service';
import { pinClock } from '@core/__fixtures__/pin-clock';

const NOW = new Date('2026-06-15T12:00:00.000Z');

beforeEach(() => {
  pinClock(NOW);
});

afterEach(() => {
  jest.useRealTimers();
});

const notifications = jest.mocked(ExpoNotifications);
const platform = Platform as { OS: string };
const originalOS = platform.OS;

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new NotificationService();
  });

  afterEach(() => {
    platform.OS = originalOS;
  });

  it('exposes the NotificationServiceInterface port shape', () => {
    expect(typeof service.init).toBe('function');
    expect(typeof service.requestPermissions).toBe('function');
    expect(typeof service.scheduleTimerComplete).toBe('function');
    expect(typeof service.cancel).toBe('function');
    expect(typeof service.hasPermission).toBe('function');
    expect(typeof service.scheduleTimerWarnings).toBe('function');
    expect(typeof service.replaceReminders).toBe('function');
  });

  describe('on web', () => {
    beforeEach(() => {
      platform.OS = 'web';
    });

    it('reports permission as not granted without calling the platform API', async () => {
      await expect(service.requestPermissions()).resolves.toBe(false);
      expect(notifications.getPermissionsAsync).not.toHaveBeenCalled();
    });

    it('schedules nothing and returns no ids', async () => {
      await expect(
        service.scheduleTimerComplete('t1', 'Pasta', NOW.getTime() + 60_000, 'Timer is done!'),
      ).resolves.toEqual([]);
      expect(notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    });

    it('has no permission, no warnings, no reminders and no listeners', async () => {
      await expect(service.hasPermission()).resolves.toBe(false);
      await expect(service.scheduleTimerWarnings('t1', 'Pasta', [{ fireAtMs: NOW.getTime() + 1000, body: 'b' }])).resolves.toEqual([]);
      await expect(service.replaceReminders([])).resolves.toBeUndefined();
      const opened = jest.fn();
      const received = jest.fn();
      expect(() => service.onReminderOpened(opened)()).not.toThrow();
      expect(() => service.onPushReceived(received)()).not.toThrow();
      expect(notifications.addNotificationReceivedListener).not.toHaveBeenCalled();
      expect(notifications.addNotificationResponseReceivedListener).not.toHaveBeenCalled();
      expect(notifications.getAllScheduledNotificationsAsync).not.toHaveBeenCalled();
    });

    it('init and cancel resolve without touching the platform API', async () => {
      await expect(service.init({ dismissAction: 'Dismiss', channelName: 'Cooking timer', timerDoneBody: 'Timer is done!', warningChannelName: 'Heads-up', reminderChannelName: 'Ideas' })).resolves.toBeUndefined();
      await expect(service.cancel(['id'])).resolves.toBeUndefined();
      expect(notifications.dismissNotificationAsync).not.toHaveBeenCalled();
    });
  });

  describe('on native', () => {
    beforeEach(() => {
      platform.OS = 'ios';
    });

    it('reports permission granted when the platform already granted it', async () => {
      notifications.getPermissionsAsync.mockResolvedValueOnce({ status: 'granted' } as never);

      await expect(service.requestPermissions()).resolves.toBe(true);
      expect(notifications.requestPermissionsAsync).not.toHaveBeenCalled();
    });

    it('requests permission and reports denial when the user declines', async () => {
      notifications.getPermissionsAsync.mockResolvedValueOnce({ status: 'undetermined' } as never);
      notifications.requestPermissionsAsync.mockResolvedValueOnce({ status: 'denied' } as never);

      await expect(service.requestPermissions()).resolves.toBe(false);
      expect(notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    });

    it('schedules the completion notification and returns its id', async () => {
      const ids = await service.scheduleTimerComplete(
        't1',
        'Pasta',
        NOW.getTime() + 60_000,
        'Timer is done!',
      );

      expect(ids).toEqual(['scheduled-id']);
      expect(notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    });

    describe('foreground handler', () => {
      const showFor = async (type: string): Promise<{ shouldShowBanner: boolean }> => {
        await service.init({ dismissAction: 'Dismiss', channelName: 'c', timerDoneBody: 'b', warningChannelName: 'w', reminderChannelName: 'r' });
        const handler = notifications.setNotificationHandler.mock.calls[0]![0]!;
        return (await handler.handleNotification({ request: { content: { data: { type } } } } as never)) as { shouldShowBanner: boolean };
      };

      it.each(['like', 'comment', 'follow', 'import_done', 'creator_recipe'])(
        'shows no OS banner for %s, the app draws its own',
        async (type) => {
          expect((await showFor(type)).shouldShowBanner).toBe(false);
        },
      );

      it('still shows a timer alarm in the foreground', async () => {
        expect((await showFor('timer-complete')).shouldShowBanner).toBe(true);
      });
    });

    it('tells the listener about a received social push, and only that', () => {
      const listener = jest.fn();
      service.onPushReceived(listener);
      const received = notifications.addNotificationReceivedListener.mock.calls[0]![0]!;
      received({ request: { content: { data: { type: 'timer-complete' } } } } as never);
      expect(listener).not.toHaveBeenCalled();
      received({ request: { content: { data: { type: 'like' } } } } as never);
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('dismisses and cancels every id on cancel', async () => {
      await service.cancel(['a', 'b']);

      expect(notifications.dismissNotificationAsync).toHaveBeenCalledTimes(2);
      expect(notifications.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(2);
    });

    it('checks permission without ever prompting', async () => {
      notifications.getPermissionsAsync.mockResolvedValueOnce({ status: 'undetermined' } as never);
      await expect(service.hasPermission()).resolves.toBe(false);
      expect(notifications.requestPermissionsAsync).not.toHaveBeenCalled();
    });

    it('schedules a silent heads-up per alert, tagged as a timer warning', async () => {
      const ids = await service.scheduleTimerWarnings('t1', 'Pasta', [
        { fireAtMs: NOW.getTime() + 300_000, body: '5 minutes left' },
        { fireAtMs: NOW.getTime() + 540_000, body: '1 minute left' },
      ]);
      expect(ids).toEqual(['scheduled-id', 'scheduled-id']);
      const [first] = notifications.scheduleNotificationAsync.mock.calls[0]!;
      expect(first.content).toMatchObject({ body: '5 minutes left', data: { type: 'timer-warning', timerId: 't1' } });
      expect(first.content.sound).toBeUndefined();
    });

    it('replaces only pending reminders, leaving timer alarms alone', async () => {
      notifications.getAllScheduledNotificationsAsync.mockResolvedValueOnce([
        { identifier: 'old-reminder', content: { data: { type: 'engagement-reminder' } } },
        { identifier: 'timer-alarm', content: { data: { type: 'timer-complete' } } },
      ] as never);
      await service.replaceReminders([{ fireAtMs: NOW.getTime() + 86_400_000, title: 'T', body: 'B', day: 2, variant: 0 }]);
      expect(notifications.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(1);
      expect(notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('old-reminder');
      const [request] = notifications.scheduleNotificationAsync.mock.calls[0]!;
      expect(request.trigger).toMatchObject({ type: 'date' });
      expect(request.content.data).toEqual({ type: 'engagement-reminder', day: 2, variant: 0 });
    });

    it('keeps heads-ups quiet and reminders hidden while the app is open', async () => {
      await service.init({ dismissAction: 'Dismiss', channelName: 'Cooking timer', timerDoneBody: 'Timer is done!', warningChannelName: 'Heads-up', reminderChannelName: 'Ideas' });
      const { handleNotification } = notifications.setNotificationHandler.mock.calls[0]![0]!;
      const of = (type: string) => handleNotification({ request: { content: { data: { type } } } } as never);
      await expect(of('timer-complete')).resolves.toMatchObject({ shouldPlaySound: true, shouldShowBanner: true });
      await expect(of('timer-warning')).resolves.toMatchObject({ shouldPlaySound: false, shouldShowBanner: true });
      await expect(of('engagement-reminder')).resolves.toMatchObject({ shouldPlaySound: false, shouldShowBanner: false });
    });

    it('reports a tapped reminder once, even when the launch tap arrives twice', async () => {
      const tap = { notification: { request: { identifier: 'r-1', content: { data: { type: 'engagement-reminder', day: 4, variant: 2 } } } } };
      notifications.getLastNotificationResponseAsync.mockResolvedValueOnce(tap as never);
      const opened = jest.fn();
      service.onReminderOpened(opened);
      const [[deliver]] = notifications.addNotificationResponseReceivedListener.mock.calls as unknown as [[(r: unknown) => void]];
      deliver(tap);
      deliver({ notification: { request: { identifier: 't-1', content: { data: { type: 'timer-complete' } } } } });
      await Promise.resolve();
      await Promise.resolve();
      expect(opened).toHaveBeenCalledTimes(1);
      expect(opened).toHaveBeenCalledWith({ day: 4, variant: 2 });
    });

    it('sets the iOS alarm sound on the content, and no Android channel on the trigger', async () => {
      await service.scheduleTimerComplete('t1', 'Pasta', NOW.getTime() + 60_000, 'Done');
      const [request] = notifications.scheduleNotificationAsync.mock.calls[0]!;
      expect(request.content.sound).toBe('default');
      expect(request.trigger).not.toHaveProperty('channelId');
    });

    it('never schedules in the past: a timer that already elapsed fires one second from now', async () => {
      await service.scheduleTimerComplete('t1', 'Pasta', NOW.getTime() - 600_000, 'Done');
      const [request] = notifications.scheduleNotificationAsync.mock.calls[0]!;
      expect(request.trigger).toMatchObject({ seconds: 1 });
    });

    it('returns only the ids the OS accepted when it refuses one of the warnings', async () => {
      notifications.scheduleNotificationAsync.mockRejectedValueOnce(new Error('rejected')).mockResolvedValueOnce('ok-id');
      const ids = await service.scheduleTimerWarnings('t1', 'Pasta', [
        { fireAtMs: NOW.getTime() + 300_000, body: 'a' },
        { fireAtMs: NOW.getTime() + 540_000, body: 'b' },
      ]);
      expect(ids).toEqual(['ok-id']);
    });

    it('treats a platform failure while checking permission as "not granted", never a crash', async () => {
      notifications.getPermissionsAsync.mockRejectedValueOnce(new Error('unavailable'));
      await expect(service.hasPermission()).resolves.toBe(false);
      notifications.getPermissionsAsync.mockRejectedValueOnce(new Error('unavailable'));
      await expect(service.requestPermissions()).resolves.toBe(false);
    });

    it('reports permission granted by a fresh prompt', async () => {
      notifications.getPermissionsAsync.mockResolvedValueOnce({ status: 'undetermined' } as never);
      notifications.requestPermissionsAsync.mockResolvedValueOnce({ status: 'granted' } as never);
      await expect(service.requestPermissions()).resolves.toBe(true);
    });

    it('init survives a platform that cannot register the category (Expo Go)', async () => {
      notifications.setNotificationCategoryAsync.mockRejectedValueOnce(new Error('unsupported'));
      await expect(service.init({ dismissAction: 'Dismiss', channelName: 'Cooking timer', timerDoneBody: 'Timer is done!', warningChannelName: 'Heads-up', reminderChannelName: 'Ideas' })).resolves.toBeUndefined();
    });

    it('stops listening to received pushes when the returned unsubscribe runs', () => {
      const remove = jest.fn();
      notifications.addNotificationReceivedListener.mockReturnValueOnce({ remove });
      service.onPushReceived(jest.fn())();
      expect(remove).toHaveBeenCalledTimes(1);
    });

    it('ignores a received notification with no data at all', () => {
      const listener = jest.fn();
      service.onPushReceived(listener);
      const received = notifications.addNotificationReceivedListener.mock.calls[0]![0]!;
      received({ request: { content: {} } } as never);
      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('on Android', () => {
    beforeEach(() => {
      platform.OS = 'android';
    });

    it('registers the notification channels at init, so alarms keep their sound', async () => {
      await service.init({ dismissAction: 'Dismiss', channelName: 'Cooking timer', timerDoneBody: 'Timer is done!', warningChannelName: 'Heads-up', reminderChannelName: 'Ideas' });
      expect(notifications.setNotificationChannelAsync).toHaveBeenCalled();
    });

    it('takes the alarm sound from the channel, schedules on that channel, and puts none on the content', async () => {
      await service.scheduleTimerComplete('t1', 'Pasta', NOW.getTime() + 60_000, 'Done');
      const [request] = notifications.scheduleNotificationAsync.mock.calls[0]!;
      expect(request.content.sound).toBeUndefined();
      expect(request.trigger).toHaveProperty('channelId');
    });
  });
});
