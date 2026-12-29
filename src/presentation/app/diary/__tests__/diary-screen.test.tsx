/**
 * The Diary tab picks its chrome by shell and its body by mode: the app bar on a
 * phone, the web heading under the top navigation, the Plan view or the day's
 * log, with the calendar beside the day only on a wide window. The hooks and
 * parts are stand-ins that record what the screen hands them.
 */
import { act } from 'react-test-renderer';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { DiaryScreen } from '@presentation/app/diary';
import { DiaryMode } from '@presentation/app/diary/model/plan/diary-mode';
import { RoutePaths } from '@presentation/base/constants';

const mockPush = jest.fn();
let mockLayout = { hasTopNavigation: false, isExpanded: false, width: 390 };
let mockMode: { canPlan: boolean; mode: string; setMode: jest.Mock } = { canPlan: false, mode: DiaryMode.Log, setMode: jest.fn() };
let mockHydrated = true;
const seen: Record<string, Record<string, unknown> | undefined> = {};

const record = (name: string) => (props: Record<string, unknown>): null => {
  seen[name] = props;
  return null;
};

jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@presentation/base/responsive/use-layout', () => ({ useLayout: () => mockLayout }));
jest.mock('@presentation/base/responsive/use-is-hydrated', () => ({ useIsHydrated: () => mockHydrated }));
jest.mock('@presentation/base/widgets/head/page-title', () => ({ PageTitle: (): null => null }));
jest.mock('@presentation/base/widgets/diary/add-food/add-food-sheet', () => ({ AddFoodSheet: (props: Record<string, unknown>): null => record('addFood')(props) }));
jest.mock('@presentation/app/diary/body/diary-app-bar', () => ({ DiaryAppBar: (props: Record<string, unknown>): null => record('appBar')(props) }));
jest.mock('@presentation/app/diary/body/diary-web-title', () => ({ DiaryWebTitle: (props: Record<string, unknown>): null => record('webTitle')(props) }));
jest.mock('@presentation/app/diary/body/date-strip', () => ({ DateStrip: (props: Record<string, unknown>): null => record('strip')(props) }));
jest.mock('@presentation/app/diary/body/diary-day-body', () => ({ DiaryDayBody: (props: Record<string, unknown>): null => record('dayBody')(props) }));
jest.mock('@presentation/app/diary/body/diary-rail', () => ({ DiaryRail: (props: Record<string, unknown>): null => record('rail')(props) }));
jest.mock('@presentation/app/diary/sheets/goals-sheet', () => ({ GoalsSheet: (props: Record<string, unknown>): null => record('goals')(props) }));
jest.mock('@presentation/app/diary/items/plan/diary-mode-switch', () => ({ DiaryModeSwitch: (props: Record<string, unknown>): null => record('switch')(props) }));
jest.mock('@presentation/app/diary/body/plan/plan-view', () => ({ PlanView: (props: Record<string, unknown>): null => record('plan')(props) }));
jest.mock('@presentation/app/diary/hooks/use-diary-day', () => ({
  useDiaryDay: () => ({ selected: '2026-10-12', today: '2026-10-12', view: { status: 'idle' }, isRefreshing: false, canPageNext: false, select: jest.fn(), page: jest.fn(), refresh: jest.fn(), setWater: jest.fn(), retry: jest.fn() }),
}));
jest.mock('@presentation/app/diary/hooks/use-week-looks', () => ({ useWeekLooks: () => ({}) }));
jest.mock('@presentation/app/diary/hooks/use-diary-sheets', () => ({ useDiarySheets: () => ({ addRequest: null, goalsOpen: false, openGoals: jest.fn(), openAdd: jest.fn(), openEdit: jest.fn(), closeAdd: jest.fn(), closeGoals: jest.fn() }) }));
jest.mock('@presentation/app/diary/hooks/use-first-day', () => ({ useFirstDay: () => false }));
jest.mock('@presentation/app/diary/hooks/use-assistant-diary-actions', () => ({ useAssistantDiaryActions: () => undefined }));
jest.mock('@presentation/app/diary/hooks/plan/use-diary-mode', () => ({ useDiaryMode: () => mockMode }));
jest.mock('@presentation/app/diary/hooks/plan/use-meal-plan-week', () => ({ useMealPlanWeek: () => ({ view: { status: 'idle' }, weekStart: '2026-10-12', today: '2026-10-12', selected: '2026-10-12', isCurrentWeek: true, goal: null, isRefreshing: false, select: jest.fn(), page: jest.fn(), retry: jest.fn(), goToThisWeek: jest.fn(), refresh: jest.fn() }) }));

beforeEach(() => {
  mockPush.mockClear();
  for (const key of Object.keys(seen)) delete seen[key];
  mockLayout = { hasTopNavigation: false, isExpanded: false, width: 390 };
  mockMode = { canPlan: false, mode: DiaryMode.Log, setMode: jest.fn() };
  mockHydrated = true;
});

describe('DiaryScreen', () => {
  it('draws only the chrome before hydration, so the static page carries no day', () => {
    mockHydrated = false;
    renderComponent(<DiaryScreen />);

    expect(seen['appBar']).toBeDefined();
    expect(seen['strip']).toBeUndefined();
    expect(seen['plan']).toBeUndefined();
  });

  it('shows the app bar with a calendar button on a phone, and the calendar opens its route', () => {
    renderComponent(<DiaryScreen />);

    expect(seen['appBar']?.['showCalendar']).toBe(true);
    act(() => void (seen['appBar']?.['onOpenCalendar'] as () => void)());
    expect(mockPush).toHaveBeenCalledWith(RoutePaths.diaryCalendar);
    expect(seen['webTitle']).toBeUndefined();
    expect(seen['rail']).toBeUndefined();
  });

  it('puts the calendar in a rail, not a button, on an expanded window, beside the day only from the wide breakpoint', () => {
    mockLayout = { hasTopNavigation: false, isExpanded: true, width: 800 };
    renderComponent(<DiaryScreen />);
    expect(seen['appBar']?.['showCalendar']).toBe(false);
    expect(seen['rail']).toBeDefined();
    expect(seen['dayBody']?.['mealColumns']).toBe(1);

    mockLayout = { hasTopNavigation: false, isExpanded: true, width: 1300 };
    renderComponent(<DiaryScreen />);
    expect(seen['dayBody']?.['mealColumns']).toBe(2);
  });

  it('swaps the app bar for the web heading under the top navigation', () => {
    mockLayout = { hasTopNavigation: true, isExpanded: true, width: 1300 };
    renderComponent(<DiaryScreen />);

    expect(seen['appBar']).toBeUndefined();
    expect(seen['webTitle']).toBeDefined();
  });

  it('offers the Plan / Log switch only when planning is available', () => {
    renderComponent(<DiaryScreen />);
    expect(seen['switch']).toBeUndefined();

    mockMode = { canPlan: true, mode: DiaryMode.Log, setMode: jest.fn() };
    renderComponent(<DiaryScreen />);
    expect(seen['switch']?.['mode']).toBe(DiaryMode.Log);
  });

  it('shows the week plan instead of the day in Plan mode, with the switch in the web heading on the wide shell', () => {
    mockMode = { canPlan: true, mode: DiaryMode.Plan, setMode: jest.fn() };
    renderComponent(<DiaryScreen />);
    expect(seen['plan']).toBeDefined();
    expect(seen['strip']).toBeUndefined();
    expect(seen['plan']?.['wide']).toBe(false);

    mockLayout = { hasTopNavigation: true, isExpanded: true, width: 1300 };
    renderComponent(<DiaryScreen />);
    expect(seen['plan']?.['wide']).toBe(true);
  });

  it('starts with the add sheet and the goals sheet closed', () => {
    renderComponent(<DiaryScreen />);

    expect(seen['addFood']?.['request']).toBeNull();
    expect(seen['goals']?.['visible']).toBe(false);
  });
});
