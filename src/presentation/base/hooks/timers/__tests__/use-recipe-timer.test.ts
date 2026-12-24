/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@infrastructure/constants/storage', () => ({
  SESSION_STORAGE_KEY: 'recipely.session.v1',
  TIMERS_STORAGE_KEY: 'recipely.timers.v1',
}));

import { act } from 'react-test-renderer';
import { container } from '@core/di/container';
import { TOKENS } from '@application/di/tokens';
import { FakeKeyValueStore } from '@application/__fixtures__/fake-key-value-store';
import { FakeNotificationService } from '@application/__fixtures__/fake-notification-service';
import { FakePreferenceStore } from '@application/__fixtures__/fake-preference-store';
import { pinClock } from '@application/__fixtures__/pin-clock';
import type { TimerEntry } from '@application/timers/timer-entry';
import { timerStore } from '@application/timers/timer-store';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useRecipeTimer } from '@presentation/base/hooks/timers/use-recipe-timer';

const NOW = new Date('2026-06-15T12:00:00.000Z');
const TIMER_ID = 'r1:prep';

const entry = (overrides: Partial<TimerEntry>): TimerEntry => ({
  id: TIMER_ID,
  recipeId: 'r1',
  recipeName: 'Pasta',
  durationSeconds: 300,
  endTimeMs: NOW.getTime() + 300_000,
  isPaused: false,
  remainingMsOnPause: 0,
  completionNotifIds: [],
  ...overrides,
});

const mount = (minutes: number = 5): ReturnType<typeof renderHookIn<ReturnType<typeof useRecipeTimer>>> =>
  renderHookIn(() => useRecipeTimer({ timerId: TIMER_ID, recipeId: 'r1', recipeName: 'Pasta', minutes }));

describe('useRecipeTimer', () => {
  beforeEach(() => {
    pinClock(NOW);
    container.register(TOKENS.KeyValueStore, () => new FakeKeyValueStore());
    container.register(TOKENS.PreferenceStore, () => new FakePreferenceStore());
    container.register(TOKENS.NotificationService, () => new FakeNotificationService());
    timerStore.setState({ timers: {}, hydrated: false });
  });

  afterEach(() => {
    jest.useRealTimers();
    container.reset();
  });

  it('shows the full duration for a timer nobody started', () => {
    const hook = mount(7);

    expect(hook.current).toMatchObject({ isActive: false, isPaused: false, isDone: false, remainingSeconds: 420 });
  });

  it('counts down from the stored end time while running', () => {
    timerStore.setState({ timers: { [TIMER_ID]: entry({ endTimeMs: NOW.getTime() + 90_000 }) } });

    const hook = mount();

    expect(hook.current).toMatchObject({ isActive: true, isPaused: false, isDone: false, remainingSeconds: 90 });
  });

  it('shows the frozen remainder while paused', () => {
    timerStore.setState({ timers: { [TIMER_ID]: entry({ isPaused: true, remainingMsOnPause: 45_000 }) } });

    const hook = mount();

    expect(hook.current).toMatchObject({ isActive: true, isPaused: true, isDone: false, remainingSeconds: 45 });
  });

  it('renders a timer whose end time already passed as finished, at zero, not negative', () => {
    timerStore.setState({ timers: { [TIMER_ID]: entry({ endTimeMs: NOW.getTime() - 5_000 }) } });

    const hook = mount();

    expect(hook.current).toMatchObject({ isActive: true, isDone: true, remainingSeconds: 0 });
  });

  it('starts, pauses, resumes and stops through the shared store', async () => {
    const hook = mount(5);

    await act(async () => hook.current.start());
    expect(timerStore.getState().timers[TIMER_ID]?.isPaused).toBe(false);
    expect(hook.current.isActive).toBe(true);

    await act(async () => hook.current.pause());
    expect(hook.current.isPaused).toBe(true);

    await act(async () => hook.current.resume());
    expect(hook.current.isPaused).toBe(false);

    await act(async () => hook.current.stop());
    expect(hook.current.isActive).toBe(false);
    expect(hook.current.remainingSeconds).toBe(300);
  });
});
