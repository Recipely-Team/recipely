import { AppState } from 'react-native';
import { act } from 'react-test-renderer';
import type { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { useToday } from '@presentation/base/hooks/lifecycle/use-today';
import { renderHookIn } from '@presentation/base/test-support/render-hook';

/** The module remembers the last day it read; it re-reads the clock on every render, so order does not matter. */
const loadUseToday = (now: Date): (() => CalendarDate) => {
  jest.useFakeTimers({ now });
  return useToday;
};

describe('useToday', () => {
  let appStateListeners: (() => void)[];
  let removeListener: jest.Mock;

  beforeEach(() => {
    appStateListeners = [];
    removeListener = jest.fn();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      appStateListeners.push(listener as () => void);
      return { remove: removeListener };
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('reads the real day on the first render', () => {
    const useToday = loadUseToday(new Date(2026, 5, 15, 12));

    expect(renderHookIn(useToday).current.value).toBe('2026-06-15');
  });

  it('moves to the next day when a diary left open overnight reaches local midnight', () => {
    const useToday = loadUseToday(new Date(2026, 5, 15, 23, 59, 0));
    const hook = renderHookIn(useToday);

    act(() => {
      jest.advanceTimersByTime(61_000);
    });

    expect(hook.current.value).toBe('2026-06-16');
  });

  it('keeps following the clock past the second midnight too', () => {
    const useToday = loadUseToday(new Date(2026, 5, 15, 23, 59, 0));
    const hook = renderHookIn(useToday);

    act(() => {
      jest.advanceTimersByTime(61_000);
    });
    act(() => {
      jest.advanceTimersByTime(24 * 60 * 60 * 1000);
    });

    expect(hook.current.value).toBe('2026-06-17');
  });

  it('re-reads the date when the app returns to the foreground after a sleep across midnight', () => {
    const useToday = loadUseToday(new Date(2026, 5, 15, 22, 0, 0));
    const hook = renderHookIn(useToday);

    jest.setSystemTime(new Date(2026, 5, 16, 8, 0, 0));
    act(() => {
      appStateListeners.forEach((listener) => listener());
    });

    expect(hook.current.value).toBe('2026-06-16');
  });

  it('keeps the same day object when a foreground change finds the date unchanged', () => {
    const useToday = loadUseToday(new Date(2026, 5, 15, 9, 0, 0));
    const hook = renderHookIn(useToday);
    const before = hook.current;

    act(() => {
      appStateListeners.forEach((listener) => listener());
    });

    expect(hook.current).toBe(before);
  });

  it('stops its midnight timer and foreground listener when the screen goes away', () => {
    const useToday = loadUseToday(new Date(2026, 5, 15, 23, 59, 0));
    const hook = renderHookIn(useToday);

    hook.unmount();

    expect(removeListener).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(0);
  });
});
