/**
 * @jest-environment jsdom
 */
/**
 * The symptom: /diary threw React error #418 on every browser again (recipely-tests guest
 * journey, 2026-12-23) — on production too. #729 fixed `useToday`, but the diary store picks
 * its selected day from the clock when it is made, so the static export still carried the
 * build day ("Tuesday, December 22") and the browser rendered the visit day.
 *
 * The pre-render (what the static export writes, and what hydration must reproduce) now holds
 * no day at all; the days arrive in the render after hydration.
 */
import { act, createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createRoot } from 'react-dom/client';
import { DiaryScreen } from '@presentation/app/diary';
import { DiaryCalendarScreen } from '@presentation/app/diary/calendar';

const marker = (text: string) =>
  function Marker(): React.JSX.Element {
    return createElement('span', null, text);
  };
const nothing = () =>
  function Nothing(): null {
    return null;
  };

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@presentation/i18n', () => ({ useTranslations: () => ({ diary: { title: 'Diary', calendarTitle: 'Calendar' } }) }));
jest.mock('@presentation/app/diary/calendar/body/diary-calendar-view', () => ({ DiaryCalendarView: marker('December 2026') }));
jest.mock('@presentation/base/responsive/use-layout', () => ({ useLayout: () => ({ hasTopNavigation: false, isExpanded: false, width: 390 }) }));
jest.mock('@presentation/base/theme/context/use-theme', () => ({ useTheme: () => ({ colors: { background: '#fff', cardBackground: '#fff', cardBorder: '#eee' } }) }));
jest.mock('@presentation/base/hooks/assistant/actions/use-assistant-scrollable', () => ({ useAssistantScrollable: () => ({}) }));
jest.mock('@presentation/base/widgets/layout/responsive-container', () => ({ ResponsiveContainer: ({ children }: { children: React.ReactNode }) => children }));
jest.mock('@presentation/base/widgets/head/page-title', () => ({ PageTitle: nothing() }));
jest.mock('@presentation/base/widgets/diary/add-food/add-food-sheet', () => ({ AddFoodSheet: nothing() }));
jest.mock('@presentation/app/diary/body/diary-app-bar', () => ({ DiaryAppBar: nothing() }));
jest.mock('@presentation/app/diary/body/diary-web-title', () => ({ DiaryWebTitle: nothing() }));
jest.mock('@presentation/app/diary/body/date-strip', () => ({ DateStrip: marker('Tuesday, December 22') }));
jest.mock('@presentation/app/diary/body/diary-day-body', () => ({ DiaryDayBody: nothing() }));
jest.mock('@presentation/app/diary/body/diary-rail', () => ({ DiaryRail: nothing() }));
jest.mock('@presentation/app/diary/sheets/goals-sheet', () => ({ GoalsSheet: nothing() }));
jest.mock('@presentation/app/diary/items/plan/diary-mode-switch', () => ({ DiaryModeSwitch: nothing() }));
jest.mock('@presentation/app/diary/body/plan/plan-view', () => ({ PlanView: marker('Week of December 21') }));
jest.mock('@presentation/app/diary/hooks/use-diary-day', () => ({
  useDiaryDay: () => ({ selected: null, today: null, view: { status: 'idle' }, isRefreshing: false, canPageNext: false, select: jest.fn(), page: jest.fn(), refresh: jest.fn(), setWater: jest.fn(), retry: jest.fn() }),
}));
jest.mock('@presentation/app/diary/hooks/use-week-looks', () => ({ useWeekLooks: () => ({}) }));
jest.mock('@presentation/app/diary/hooks/use-diary-sheets', () => ({ useDiarySheets: () => ({ addRequest: null, goalsOpen: false }) }));
jest.mock('@presentation/app/diary/hooks/use-first-day', () => ({ useFirstDay: () => false }));
jest.mock('@presentation/app/diary/hooks/use-assistant-diary-actions', () => ({ useAssistantDiaryActions: () => undefined }));
jest.mock('@presentation/app/diary/hooks/plan/use-diary-mode', () => ({ useDiaryMode: () => ({ canPlan: false, mode: 'log', setMode: jest.fn() }) }));
jest.mock('@presentation/app/diary/hooks/plan/use-meal-plan-week', () => ({ useMealPlanWeek: () => ({}) }));

it('the static pre-render of /diary carries no day, so a page built yesterday hydrates today', () => {
  expect(renderToString(createElement(DiaryScreen))).not.toContain('December');
});

it('shows the day once running in the browser', async () => {
  const container = document.createElement('div');
  await act(async () => {
    createRoot(container).render(createElement(DiaryScreen));
  });
  expect(container.textContent).toContain('Tuesday, December 22');
});

it('the month page pre-renders no month either', () => {
  expect(renderToString(createElement(DiaryCalendarScreen))).not.toContain('December');
});
