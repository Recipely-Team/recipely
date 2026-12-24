/**
 * The full-screen diary calendar: picking a day selects it and leaves; leaving
 * falls back to the diary when there is no history to go back to.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
const mockRouter = { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useFocusEffect: (callback: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(callback, [callback]),
}));
jest.mock('@presentation/app/diary/calendar/hooks/use-assistant-calendar-actions', () => ({ useAssistantCalendarActions: () => undefined }));

import { createStore } from 'zustand/vanilla';
import type { ApplicationStores } from '@application/di/application-stores';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { CalendarMonth } from '@domain/diary/calendar/calendar-month';
import { DiaryCalendarView } from '@presentation/app/diary/calendar/body/diary-calendar-view';
import { RoutePaths } from '@presentation/base/constants';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const SELECTED = CalendarDate.of(2020, 3, 10);

const mount = () => {
  const selectDate = jest.fn(async () => undefined);
  const loadMonth = jest.fn(async () => undefined);
  const diaryStore = createStore(() => ({ selectedDate: SELECTED, months: {}, selectDate, loadMonth }));
  const rendered = renderComponent(<DiaryCalendarView />, { diaryStore } as unknown as Partial<ApplicationStores>);
  return { selectDate, loadMonth, ...rendered };
};

describe('DiaryCalendarView', () => {
  beforeEach(() => {
    mockRouter.back.mockClear();
    mockRouter.replace.mockClear();
    mockRouter.canGoBack.mockReturnValue(true);
  });

  it('shows the calendar title and loads the month of the selected day', () => {
    const { root, loadMonth } = mount();

    expect(textContent(root)).toContain(t().diary.calendarTitle);
    expect(loadMonth).toHaveBeenCalledWith(CalendarMonth.of(SELECTED));
  });

  it('selects the tapped day and goes back', () => {
    const { root, selectDate } = mount();
    const day = root.findAll((n) => n.props['accessibilityRole'] === 'button' && (n.props['accessibilityState'] as { selected?: boolean } | undefined)?.selected === false && n.props['disabled'] === false && typeof n.props['onPress'] === 'function')[0];

    pressByLabel(root, day?.props['accessibilityLabel'] as string);

    expect(selectDate).toHaveBeenCalledTimes(1);
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('opens the diary instead when there is nothing to go back to', () => {
    mockRouter.canGoBack.mockReturnValue(false);
    const { root } = mount();

    pressByLabel(root, t().common.back);

    expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.diary);
    expect(mockRouter.back).not.toHaveBeenCalled();
  });

  it('pages to the previous and next month', () => {
    const { root, loadMonth } = mount();

    pressByLabel(root, t().diary.previousMonth);

    expect(loadMonth).toHaveBeenLastCalledWith(CalendarMonth.of(SELECTED).addMonths(-1));
    pressByLabel(root, t().diary.nextMonth);
    expect(loadMonth).toHaveBeenLastCalledWith(CalendarMonth.of(SELECTED));
  });
});
