import type * as NotificationsType from 'expo-notifications';
import { listenReminderOpened } from '@infrastructure/notifications/listen-reminder-opened';

type Response = Parameters<Parameters<typeof NotificationsType.addNotificationResponseReceivedListener>[0]>[0];

const tap = (identifier: string, data: Record<string, unknown> | undefined): Response =>
  ({ notification: { request: { identifier, content: { data } } } }) as unknown as Response;

const setup = (last: Response | null | Error = null) => {
  const remove = jest.fn();
  let deliver: (response: Response) => void = () => undefined;
  const notifications = {
    addNotificationResponseReceivedListener: jest.fn((listener: typeof deliver) => {
      deliver = listener;
      return { remove };
    }),
    getLastNotificationResponseAsync: jest.fn(() => (last instanceof Error ? Promise.reject(last) : Promise.resolve(last))),
  } as unknown as typeof NotificationsType;
  const listener = jest.fn();
  const stop = listenReminderOpened(notifications, listener);
  return { listener, stop, remove, deliver: (response: Response) => deliver(response) };
};

describe('listenReminderOpened', () => {
  it('reports a tapped reminder with the day and variant it was scheduled with', () => {
    const { listener, deliver } = setup();

    deliver(tap('r-1', { type: 'engagement-reminder', day: 3, variant: 1 }));

    expect(listener).toHaveBeenCalledWith({ day: 3, variant: 1 });
  });

  it('reports a day or variant that is missing or not a number as unknown (-1) instead of guessing', () => {
    const { listener, deliver } = setup();

    deliver(tap('r-1', { type: 'engagement-reminder', day: '3', variant: null }));

    expect(listener).toHaveBeenCalledWith({ day: -1, variant: -1 });
  });

  it.each([
    ['a timer alarm', { type: 'timer-complete' }],
    ['a notification with no data', undefined],
  ])('ignores a tap on %s', (_name, data) => {
    const { listener, deliver } = setup();

    deliver(tap('t-1', data));

    expect(listener).not.toHaveBeenCalled();
  });

  it('reports the same notification once, however many times the OS delivers it', () => {
    const { listener, deliver } = setup();

    deliver(tap('r-1', { type: 'engagement-reminder', day: 1, variant: 0 }));
    deliver(tap('r-1', { type: 'engagement-reminder', day: 1, variant: 0 }));
    deliver(tap('r-2', { type: 'engagement-reminder', day: 2, variant: 0 }));

    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('reports the reminder that launched the app from a cold start', async () => {
    const { listener } = setup(tap('r-9', { type: 'engagement-reminder', day: 4, variant: 2 }));

    await new Promise((resolve) => setImmediate(resolve));

    expect(listener).toHaveBeenCalledWith({ day: 4, variant: 2 });
  });

  it('survives the launch lookup failing, and stops listening when the screen is gone', async () => {
    const { listener, stop, remove } = setup(new Error('no launch response'));

    await new Promise((resolve) => setImmediate(resolve));
    stop();

    expect(listener).not.toHaveBeenCalled();
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
