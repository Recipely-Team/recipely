/** The calendar route: a wide window redirects to the diary, which has its own rail. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('expo-router', () => ({ Redirect: (props: object) => jest.requireActual<typeof import('react')>('react').createElement('mock-redirect', props) }));
jest.mock('@presentation/app/diary/calendar/body/diary-calendar-view', () => ({ DiaryCalendarView: () => jest.requireActual<typeof import('react')>('react').createElement('mock-view') }));
let mockHydrated = true;
jest.mock('@presentation/base/responsive/use-is-hydrated', () => ({ useIsHydrated: () => mockHydrated }));

import DiaryCalendarScreen from '@presentation/app/diary/calendar';
import { RoutePaths } from '@presentation/base/constants';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { renderComponent } from '@presentation/base/test-support/render-component';

describe('DiaryCalendarScreen', () => {
  beforeEach(() => {
    mockHydrated = true;
  });

  it('shows the calendar on a narrow window', () => {
    const { root } = renderComponent(<DiaryCalendarScreen />);

    expect(root.findAllByType('mock-view' as never)).toHaveLength(1);
  });

  it('waits for hydration before drawing the calendar', () => {
    mockHydrated = false;
    const { root } = renderComponent(<DiaryCalendarScreen />);

    expect(root.findAllByType('mock-view' as never)).toHaveLength(0);
  });

  it('redirects to the diary on a wide window', () => {
    const { root } = renderComponent(inLayout(<DiaryCalendarScreen />));

    expect(root.findAllByType('mock-redirect' as never)[0]?.props['href']).toBe(RoutePaths.diary);
  });
});
