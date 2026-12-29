import { noopNotificationService } from '@application/notifications/noop-notification-service';

describe('noopNotificationService', () => {
  it('has no permission and asks for none', async () => {
    expect(await noopNotificationService.requestPermissions()).toBe(false);
    expect(await noopNotificationService.hasPermission()).toBe(false);
  });

  it('schedules nothing and so has nothing to cancel', async () => {
    expect(await noopNotificationService.scheduleTimerComplete('r1', 'Çorba', 60_000, 'Hazır')).toEqual([]);
    expect(await noopNotificationService.scheduleTimerWarnings('r1', 'Çorba', [])).toEqual([]);
    await expect(noopNotificationService.cancel([])).resolves.toBeUndefined();
  });

  it('hands out listeners whose unsubscribe is safe to call', () => {
    const offOpened = noopNotificationService.onReminderOpened(() => undefined);
    const offPush = noopNotificationService.onPushReceived(() => undefined);

    expect(() => { offOpened(); offPush(); }).not.toThrow();
  });

  it('starts up and replaces reminders without doing anything', async () => {
    await expect(noopNotificationService.init({ dismissAction: 'Close', channelName: 'Timers', timerDoneBody: 'Done', warningChannelName: 'Heads-ups', reminderChannelName: 'Reminders' })).resolves.toBeUndefined();
    await expect(noopNotificationService.replaceReminders([])).resolves.toBeUndefined();
  });
});
