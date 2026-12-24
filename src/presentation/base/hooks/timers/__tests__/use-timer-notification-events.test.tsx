/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockStop = jest.fn();
const mockRemoveNotification = jest.fn();
const mockLast = jest.fn();
let mockIsWeb = false;
let mockResponseListener: ((response: unknown) => void) | null = null;
jest.mock('@infrastructure/constants/platform', () => ({ isWeb: () => mockIsWeb, isIos: () => true }));
jest.mock('@presentation/base/timers/timer-controls', () => ({ stopTimer: (...a: unknown[]) => mockStop(...a) }));
jest.mock('expo-notifications', () => ({
  addNotificationResponseReceivedListener: (fn: (response: unknown) => void) => {
    mockResponseListener = fn;
    return { remove: mockRemoveNotification };
  },
  getLastNotificationResponseAsync: () => mockLast(),
}));

import { act } from 'react-test-renderer';
import { AppState } from 'react-native';
import { alarmStore } from '@application/timers/alarm-store';
import { timerStore } from '@application/timers/timer-store';
import type { TimerEntry } from '@application/timers/timer-entry';
import { TIMER_COMPLETE, DISMISS_ALARM_ACTION } from '@domain/notifications/timer-notification-keys';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { triggeredAlarms } from '@presentation/base/timers/triggered-alarms';
import { useTimerNotificationSync } from '@presentation/base/hooks/timers/use-timer-notification-sync';
import { pinDate } from '@presentation/base/test-support/clock/pin-date';

pinDate();

const entry = (over: Partial<TimerEntry> = {}): TimerEntry => ({
  id: 'r1:cook',
  recipeId: 'r1',
  recipeName: 'Çorba',
  durationSeconds: 60,
  endTimeMs: Date.now() - 1000,
  isPaused: false,
  remainingMsOnPause: 0,
  completionNotifIds: [],
  ...over,
});

const response = (data: Record<string, unknown> | undefined, actionIdentifier = 'default') => ({ actionIdentifier, notification: { request: { content: { data } } } });

const mount = async (last: unknown = null) => {
  mockLast.mockResolvedValue(last);
  const hook = renderHookIn(() => useTimerNotificationSync());
  await act(async () => undefined);
  return hook;
};

describe('useTimerNotificationSync — alarms and notification taps', () => {
  let appStateListener: ((state: string) => void) | null = null;
  const removeAppState = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockIsWeb = false;
    mockResponseListener = null;
    alarmStore.setState({ alarms: [] });
    timerStore.setState({ timers: {} });
    triggeredAlarms.release('r1:cook');
    appStateListener = null;
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((_type: string, fn: (state: string) => void) => {
      appStateListener = fn;
      return { remove: removeAppState };
    }) as never);
  });
  afterEach(() => jest.restoreAllMocks());

  it('rings the alarm for a timer that ran out before the app was open', async () => {
    timerStore.setState({ timers: { 'r1:cook': entry() } });
    await mount();
    expect(alarmStore.getState().alarms).toEqual([{ timerId: 'r1:cook', recipeName: 'Çorba' }]);
  });

  it('does not ring again for a timer that already rang', async () => {
    timerStore.setState({ timers: { 'r1:cook': entry() } });
    await mount();
    alarmStore.getState().dismiss('r1:cook');
    act(() => appStateListener?.('active'));
    expect(alarmStore.getState().alarms).toEqual([]);
  });

  it('leaves a paused timer and one that still has time alone', async () => {
    timerStore.setState({
      timers: {
        'r1:cook': entry({ isPaused: true }),
        'r2:prep': entry({ id: 'r2:prep', endTimeMs: Date.now() + 600_000 }),
      },
    });
    await mount();
    expect(alarmStore.getState().alarms).toEqual([]);
    triggeredAlarms.release('r2:prep');
  });

  it('re-checks the timers when the app comes back to the foreground, and only then', async () => {
    await mount();
    timerStore.setState({ timers: { 'r1:cook': entry() } });
    act(() => appStateListener?.('background'));
    expect(alarmStore.getState().alarms).toEqual([]);
    act(() => appStateListener?.('active'));
    expect(alarmStore.getState().alarms).toHaveLength(1);
  });

  it('opens the alarm for a tapped timer-done notification', async () => {
    await mount();
    act(() => mockResponseListener?.(response({ type: TIMER_COMPLETE, timerId: 'r1:cook', recipeName: 'Çorba' })));
    expect(alarmStore.getState().alarms).toEqual([{ timerId: 'r1:cook', recipeName: 'Çorba' }]);
  });

  it('falls back to an unknown timer and an empty name when the payload lacks them', async () => {
    await mount();
    act(() => mockResponseListener?.(response({ type: TIMER_COMPLETE })));
    expect(alarmStore.getState().alarms).toEqual([{ timerId: 'unknown', recipeName: '' }]);
  });

  it('stops the timer without opening the alarm when the dismiss action is tapped', async () => {
    await mount();
    act(() => mockResponseListener?.(response({ type: TIMER_COMPLETE, timerId: 'r1:cook' }, DISMISS_ALARM_ACTION)));
    expect(mockStop).toHaveBeenCalledWith('r1:cook');
    expect(alarmStore.getState().alarms).toEqual([]);
  });

  it.each([
    ['a notification of another kind', { type: 'import_done' }],
    ['a notification with no data', undefined],
  ])('ignores %s', async (_name, data) => {
    await mount();
    act(() => mockResponseListener?.(response(data)));
    expect(alarmStore.getState().alarms).toEqual([]);
    expect(mockStop).not.toHaveBeenCalled();
  });

  it('opens the alarm for the notification that launched the app', async () => {
    await mount(response({ type: TIMER_COMPLETE, timerId: 'r1:cook', recipeName: 'Çorba' }));
    expect(alarmStore.getState().alarms).toHaveLength(1);
  });

  it('removes both listeners when it unmounts', async () => {
    const hook = await mount();
    hook.unmount();
    expect(removeAppState).toHaveBeenCalledTimes(1);
    expect(mockRemoveNotification).toHaveBeenCalledTimes(1);
  });

  it('registers no notification listener on the web, and still cleans up', async () => {
    mockIsWeb = true;
    const hook = await mount();
    expect(mockResponseListener).toBeNull();
    expect(mockLast).not.toHaveBeenCalled();
    hook.unmount();
    expect(removeAppState).toHaveBeenCalledTimes(1);
  });
});
