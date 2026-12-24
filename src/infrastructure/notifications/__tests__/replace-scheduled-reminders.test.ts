/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
let mockIsAndroid = false;
jest.mock('@infrastructure/constants/platform', () => ({ ...jest.requireActual<object>('@infrastructure/constants/platform'), isAndroid: () => mockIsAndroid }));

import type * as NotificationsType from 'expo-notifications';
import { replaceScheduledReminders } from '@infrastructure/notifications/replace-scheduled-reminders';
import { REMINDER_CHANNEL } from '@infrastructure/notifications/notification-channels';

const reminder = { fireAtMs: 1_800_000_000_000, title: 'Akşam yemeği?', body: 'Menemen dene', day: 2, variant: 1 };

const fakeNotifications = (pending: unknown[] = []) => {
  const schedule = jest.fn(async (_request: unknown) => 'id');
  const cancel = jest.fn(async (_id: string) => undefined);
  const notifications = {
    getAllScheduledNotificationsAsync: jest.fn(async () => pending),
    cancelScheduledNotificationAsync: cancel,
    scheduleNotificationAsync: schedule,
    SchedulableTriggerInputTypes: { DATE: 'date' },
  } as unknown as typeof NotificationsType;
  return { notifications, schedule, cancel };
};

describe('replaceScheduledReminders', () => {
  beforeEach(() => {
    mockIsAndroid = false;
  });

  it('cancels only the pending reminders, then schedules the new ones as dated triggers', async () => {
    const { notifications, schedule, cancel } = fakeNotifications([
      { identifier: 'old', content: { data: { type: 'engagement-reminder' } } },
      { identifier: 'alarm', content: { data: { type: 'timer-complete' } } },
      { identifier: 'bare', content: {} },
    ]);

    await replaceScheduledReminders(notifications, [reminder]);

    expect(cancel.mock.calls).toEqual([['old']]);
    expect(schedule).toHaveBeenCalledWith({
      content: { title: 'Akşam yemeği?', body: 'Menemen dene', data: { type: 'engagement-reminder', day: 2, variant: 1 } },
      trigger: { type: 'date', date: reminder.fireAtMs },
    });
  });

  it('routes the reminder to its own channel on Android, so users can mute reminders without muting timers', async () => {
    mockIsAndroid = true;
    const { notifications, schedule } = fakeNotifications();

    await replaceScheduledReminders(notifications, [reminder]);

    expect(schedule).toHaveBeenCalledWith(expect.objectContaining({ trigger: { type: 'date', date: reminder.fireAtMs, channelId: REMINDER_CHANNEL } }));
  });

  it('leaves the OS state alone when the pending list cannot be read', async () => {
    const { notifications, schedule } = fakeNotifications();
    jest.mocked(notifications.getAllScheduledNotificationsAsync).mockRejectedValueOnce(new Error('unavailable'));

    await expect(replaceScheduledReminders(notifications, [reminder])).resolves.toBeUndefined();

    expect(schedule).not.toHaveBeenCalled();
  });

  it('keeps scheduling the others when one reminder cannot be scheduled', async () => {
    const { notifications, schedule } = fakeNotifications();
    schedule.mockRejectedValueOnce(new Error('past date'));

    await replaceScheduledReminders(notifications, [reminder, { ...reminder, day: 3 }]);

    expect(schedule).toHaveBeenCalledTimes(2);
  });
});
