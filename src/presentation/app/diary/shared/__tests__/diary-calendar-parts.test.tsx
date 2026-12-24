/**
 * The diary's calendar pieces: the month grid, a day cell's spoken label, the
 * week strip, the month stats and the rail that follows the selected day.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('expo-router', () => ({ useFocusEffect: (callback: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(callback, [callback]) }));

import { useEffect, useState } from 'react';
import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import type { ApplicationStores } from '@application/di/application-stores';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { CalendarMonth } from '@domain/diary/calendar/calendar-month';
import { CalorieStatus } from '@domain/diary/nutrition/calorie-status';
import type { DiaryMonth } from '@domain/diary/month/diary-month';
import { DateStrip } from '@presentation/app/diary/body/date-strip';
import { DiaryRail } from '@presentation/app/diary/body/diary-rail';
import { DayCell } from '@presentation/app/diary/items/day-cell';
import { MonthCard } from '@presentation/app/diary/shared/items/month-card';
import { MonthCell } from '@presentation/app/diary/shared/items/month-cell';
import { MonthStatsTiles } from '@presentation/app/diary/shared/items/month-stats-tiles';
import { pressByLabel, pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { LocaleConstants } from '@application/i18n/locale-constants';
import { setLocale, t } from '@presentation/i18n';

const TODAY = CalendarDate.of(2026, 3, 18);
const A_PAST_DAY = CalendarDate.of(2026, 3, 10);
const TOMORROW = CalendarDate.of(2026, 3, 19);

const monthOf = (statuses: Record<string, string> = {}, calories: Record<string, number> = {}): DiaryMonth =>
  ({
    statusFor: (date: CalendarDate) => statuses[date.value] ?? CalorieStatus.None,
    caloriesOn: (date: CalendarDate) => calories[date.value] ?? 0,
    stats: () => ({ dailyAverage: 1850, daysOnTarget: 3, daysLogged: 5, streak: 2 }),
  }) as unknown as DiaryMonth;

describe('MonthCell', () => {
  const mount = (over: Partial<React.ComponentProps<typeof MonthCell>> = {}) => {
    const onPress = jest.fn();
    return { onPress, ...renderComponent(<MonthCell date={A_PAST_DAY} status={CalorieStatus.On} calories={1900} isToday={false} isSelected={false} isFuture={false} height={48} onPress={onPress} {...over} />) };
  };

  it('speaks the date, calories and status, and selects the day when pressed', () => {
    const { root, onPress } = mount();
    const cell = root.find((n) => n.props['accessibilityRole'] === 'button' && typeof n.props['onPress'] === 'function');

    expect(String(cell.props['accessibilityLabel'])).toContain('1,900');
    pressByLabel(root, cell.props['accessibilityLabel'] as string);
    expect(onPress).toHaveBeenCalledWith(A_PAST_DAY);
  });

  it('cannot be pressed for a future day', () => {
    const { root } = mount({ isFuture: true, status: CalorieStatus.None, calories: 0 });

    expect(root.find((n) => n.props['accessibilityRole'] === 'button' && n.props['disabled'] !== undefined).props['disabled']).toBe(true);
  });

  it('marks the selected day as selected', () => {
    const { root } = mount({ isSelected: true, isToday: true });

    expect(root.find((n) => n.props['accessibilityRole'] === 'button' && n.props['accessibilityState'] !== undefined).props['accessibilityState']).toEqual({ selected: true, disabled: false });
  });

  it.each([CalorieStatus.None, CalorieStatus.Under, CalorieStatus.Over, CalorieStatus.Far])('renders a %s day', (status) => {
    const { root } = mount({ status });

    expect(textContent(root)).toContain(String(A_PAST_DAY.day));
  });
});

describe('DayCell', () => {
  it('selects its day, shows the weekday and the day number', () => {
    const onPress = jest.fn();
    const { root } = renderComponent(<DayCell date={A_PAST_DAY} status={CalorieStatus.Under} calories={800} hasEntries isSelected={false} isFuture={false} onPress={onPress} />);

    expect(textContent(root)).toContain('10');
    act(() => undefined);
    pressByLabel(root, root.find((n) => n.props['accessibilityRole'] === 'button').props['accessibilityLabel'] as string);
    expect(onPress).toHaveBeenCalledWith(A_PAST_DAY);
  });

  it('is disabled in the future and highlighted when selected', () => {
    const future = renderComponent(<DayCell date={TOMORROW} status={CalorieStatus.None} calories={0} hasEntries={false} isSelected={false} isFuture onPress={jest.fn()} />);
    const selected = renderComponent(<DayCell date={A_PAST_DAY} status={CalorieStatus.On} calories={2000} hasEntries isSelected isFuture={false} onPress={jest.fn()} />);

    expect(future.root.find((n) => n.props['accessibilityRole'] === 'button' && n.props['disabled'] !== undefined).props['disabled']).toBe(true);
    expect(selected.root.find((n) => n.props['accessibilityRole'] === 'button' && n.props['accessibilityState'] !== undefined).props['accessibilityState']).toEqual({ selected: true, disabled: false });
  });
});

describe('MonthCard', () => {
  const mount = (over: Partial<React.ComponentProps<typeof MonthCard>> = {}) => {
    const fns = { onSelect: jest.fn(), onPrevious: jest.fn(), onNext: jest.fn() };
    return { fns, ...renderComponent(<MonthCard month={CalendarMonth.of(TODAY)} diaryMonth={monthOf({ [A_PAST_DAY.value]: CalorieStatus.On }, { [A_PAST_DAY.value]: 1900 })} selected={A_PAST_DAY} today={TODAY} cellHeight={48} cellGap={4} {...fns} {...over} />) };
  };

  it('shows the month title and pages to the previous and next month', () => {
    const { root, fns } = mount({ month: CalendarMonth.of(CalendarDate.of(2026, 2, 10)) });

    pressByLabel(root, t().diary.previousMonth);
    pressByLabel(root, t().diary.nextMonth);

    expect(fns.onPrevious).toHaveBeenCalled();
    expect(fns.onNext).toHaveBeenCalled();
  });

  it('cannot page past the current month', () => {
    const { root } = mount();

    expect(root.find((n) => n.props['accessibilityLabel'] === t().diary.nextMonth && n.props['disabled'] !== undefined).props['disabled']).toBe(true);
  });

  it('shows a month that has not loaded yet with every day empty, and selects a day', () => {
    const { root, fns } = mount({ diaryMonth: undefined });
    const day = root.findAll((n) => n.props['accessibilityRole'] === 'button' && (n.props['accessibilityState'] as { selected?: boolean } | undefined)?.selected === false && n.props['disabled'] === false && typeof n.props['onPress'] === 'function')[0];

    act(() => (day?.props['onPress'] as () => void)());

    expect(fns.onSelect).toHaveBeenCalled();
  });
});

describe('MonthStatsTiles', () => {
  it('shows dashes with no stats and a zero streak', () => {
    const { root } = renderComponent(<MonthStatsTiles stats={null} />);

    expect(textContent(root).filter((line) => line === '—')).toHaveLength(2);
  });

  it('shows the average, the on-target days and a plural streak', () => {
    const { root } = renderComponent(<MonthStatsTiles stats={{ dailyAverage: 1850, daysOnTarget: 3, daysLogged: 5, streak: 4 }} />);

    expect(textContent(root)).toEqual(expect.arrayContaining(['3 / 5', t().diary.streakOther.replace('{n}', '4')]));
    expect(textContent(root).join(' ')).toContain('1,850');
  });

  it('uses the singular for a one-day streak and dashes for no logged days', () => {
    const { root } = renderComponent(<MonthStatsTiles stats={{ dailyAverage: null, daysOnTarget: 0, daysLogged: 0, streak: 1 }} />);

    expect(textContent(root)).toContain(t().diary.streakOne);
    expect(textContent(root).filter((line) => line === '—')).toHaveLength(2);
  });
});

describe('DateStrip', () => {
  const look = () => ({ calories: 0, status: CalorieStatus.None });
  const mount = (over: Partial<React.ComponentProps<typeof DateStrip>> = {}) => {
    const fns = { onSelect: jest.fn(), onPage: jest.fn() };
    return { fns, ...renderComponent(<DateStrip selected={A_PAST_DAY} today={TODAY} canPageNext dayLook={look} {...fns} {...over} />) };
  };

  it('jumps back to today from another day', () => {
    const { root, fns } = mount();

    pressByText(root, t().diary.today);

    expect(fns.onSelect).toHaveBeenCalledWith(TODAY);
  });

  it('shows today as a label, not a button, when today is selected', () => {
    const { root } = mount({ selected: TODAY });

    expect(root.findAll((n) => n.props['accessibilityRole'] === 'button' && n.props['accessibilityLabel'] === undefined)).toHaveLength(0);
    expect(textContent(root)).toContain(t().diary.today);
  });

  it('pages a week forward and back, and cannot page past the current week', () => {
    const { root, fns } = mount();
    pressByLabel(root, t().diary.nextWeek);
    pressByLabel(root, t().diary.previousWeek);
    expect(fns.onPage).toHaveBeenNthCalledWith(1, 1);
    expect(fns.onPage).toHaveBeenNthCalledWith(2, -1);

    const blocked = mount({ canPageNext: false });
    expect(blocked.root.find((n) => n.props['accessibilityLabel'] === t().diary.nextWeek && n.props['disabled'] !== undefined).props['disabled']).toBe(true);
  });
});

describe('DateStrip pressed state', () => {
  it('dims the Today shortcut while it is pressed', () => {
    const { root } = renderComponent(<DateStrip selected={A_PAST_DAY} today={TODAY} canPageNext dayLook={() => ({ calories: 0, status: CalorieStatus.None })} onSelect={jest.fn()} onPage={jest.fn()} />);

    expect(resolvePressStyles(root, { pressed: true }).length).toBeGreaterThan(0);
  });
});

describe('DiaryRail', () => {
  const stores = (): Partial<ApplicationStores> => ({ diaryStore: createStore(() => ({ months: { [CalendarMonth.of(TODAY).value]: monthOf() }, loadMonth: jest.fn(async () => undefined) })) }) as unknown as Partial<ApplicationStores>;

  it('shows the month of the selected day with its stats, and follows the selection into another month', () => {
    let select: (date: CalendarDate) => void = () => undefined;
    const Harness = (): React.JSX.Element => {
      const [selected, setSelected] = useState(TODAY);
      useEffect(() => {
        select = setSelected;
      });
      return <DiaryRail selected={selected} today={TODAY} onSelect={jest.fn()} />;
    };
    const { root } = renderComponent(<Harness />, stores());
    expect(textContent(root).join(' ')).toContain('1,850');
    expect(textContent(root).join(' ')).toContain('March');

    act(() => select(CalendarDate.of(2026, 2, 3)));
    expect(textContent(root).join(' ')).toContain('February');

    act(() => select(CalendarDate.of(2026, 2, 9)));
    expect(textContent(root).join(' ')).toContain('February');
  });

  it('pages months back and forward on its own', () => {
    const { root } = renderComponent(<DiaryRail selected={TODAY} today={TODAY} onSelect={jest.fn()} />, stores());

    pressByLabel(root, t().diary.previousMonth);
    expect(textContent(root).join(' ')).toContain('February');
    pressByLabel(root, t().diary.nextMonth);
    expect(textContent(root).join(' ')).toContain('March');
  });
});

describe('calendar copy in Turkish', () => {
  afterEach(() => setLocale(LocaleConstants.en));

  it('speaks the day in Turkish on a Turkish screen', () => {
    setLocale(LocaleConstants.tr);
    const { root } = renderComponent(<MonthCell date={A_PAST_DAY} status={CalorieStatus.On} calories={1900} isToday={false} isSelected={false} isFuture={false} height={48} onPress={jest.fn()} />);

    expect(String(root.find((n) => n.props['accessibilityRole'] === 'button').props['accessibilityLabel'])).toContain('Mart');
  });
});
