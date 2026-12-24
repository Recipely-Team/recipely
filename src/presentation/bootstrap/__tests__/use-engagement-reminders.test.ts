/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockPlatform = { isWeb: false };
jest.mock('@infrastructure/constants/platform', () => ({ isWeb: () => mockPlatform.isWeb }));
const mockLogEvent = jest.fn(async () => undefined);
jest.mock('@infrastructure/firebase/analytics-service', () => ({ analyticsService: { logEvent: (...args: unknown[]) => mockLogEvent(...(args as [])) } }));
const mockService: { current: unknown } = { current: null };
jest.mock('@application/notifications/get-notification-service', () => ({ getNotificationService: () => mockService.current }));

import { AppState } from 'react-native';
import { act } from 'react-test-renderer';
import { FakeNotificationService } from '@application/__fixtures__/fake-notification-service';
import type { RefreshRemindersUseCase } from '@application/notifications/reminders/refresh-reminders-use-case';
import { AnalyticsEvent } from '@infrastructure/constants/analytics/analytics-event';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { t } from '@presentation/i18n';
import { useEngagementReminders } from '@presentation/bootstrap/use-engagement-reminders';

const mount = () => {
  const refresh = { execute: jest.fn(async () => undefined) };
  const service = new FakeNotificationService();
  mockService.current = service;
  const handlers: ((state: string) => void)[] = [];
  const remove = jest.fn();
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((_event: string, handler: (state: string) => void) => {
    handlers.push(handler);
    return { remove };
  }) as never);
  const hook = renderHookIn(() => useEngagementReminders(refresh as unknown as RefreshRemindersUseCase));
  return { refresh, service, handlers, remove, hook };
};

describe('useEngagementReminders', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPlatform.isWeb = false;
  });

  afterEach(() => jest.restoreAllMocks());

  it('refreshes the reminders with the current copy as soon as the app starts', () => {
    const { refresh } = mount();

    expect(refresh.execute).toHaveBeenCalledTimes(1);
    expect(refresh.execute).toHaveBeenCalledWith(t().reminders.messages, expect.any(Number));
  });

  it('refreshes again each time the app comes back to the foreground, and not for other states', () => {
    const { refresh, handlers } = mount();

    handlers.forEach((handler) => handler('background'));
    handlers.forEach((handler) => handler('inactive'));
    expect(refresh.execute).toHaveBeenCalledTimes(1);
    handlers.forEach((handler) => handler('active'));

    expect(refresh.execute).toHaveBeenCalledTimes(2);
  });

  it('stops listening for app state when the screen goes away', () => {
    const { remove, hook } = mount();

    hook.unmount();

    expect(remove).toHaveBeenCalled();
  });

  it('schedules nothing on the web, which has no local notifications', () => {
    mockPlatform.isWeb = true;

    const { refresh, handlers } = mount();

    expect(refresh.execute).not.toHaveBeenCalled();
    expect(handlers).toEqual([]);
  });

  it('records which reminder the user opened', () => {
    const { service } = mount();

    act(() => service.reminderListeners.forEach((listener) => listener({ day: 3, variant: 'b' } as never)));

    expect(mockLogEvent).toHaveBeenCalledWith(AnalyticsEvent.reminderOpened, { day: 3, variant: 'b' });
  });

  it('stops recording when the screen goes away', () => {
    const { service, hook } = mount();

    hook.unmount();

    expect(service.reminderListeners).toEqual([]);
  });
});
