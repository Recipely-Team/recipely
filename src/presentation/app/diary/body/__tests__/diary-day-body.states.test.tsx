/** The day body beyond the happy path: still loading, failed (with retry), and the first-day welcome actions. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => () => null);

import { NetworkFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { DiaryDay } from '@domain/diary/day/diary-day';
import { NutritionGoals } from '@domain/diary/nutrition/nutrition-goals';
import { DiaryDayBody } from '@presentation/app/diary/body/diary-day-body';
import type { DiaryDayViewType } from '@presentation/app/diary/model/diary-day-view';
import { pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const emptyDay = DiaryDay.empty(CalendarDate.of(2026, 9, 30), NutritionGoals.defaults());

const mount = (view: DiaryDayViewType, over: { isFirstDay?: boolean; mealColumns?: number } = {}) => {
  const fns = { onAdd: jest.fn(), onEdit: jest.fn(), onOpenGoals: jest.fn(), onWater: jest.fn(), onRetry: jest.fn() };
  return { fns, ...renderComponent(<DiaryDayBody view={view} isFirstDay={over.isFirstDay ?? false} wide={false} mealColumns={over.mealColumns ?? 1} {...fns} />) };
};

describe('DiaryDayBody states', () => {
  it('shows no day content while the day is loading', () => {
    const { root } = mount({ status: StoreStatus.Loading });

    expect(textContent(root)).not.toContain(t().diary.kcalLeft);
    expect(textContent(root)).not.toContain(t().diary.nothingLogged);
  });

  it('says what failed and retries on request', () => {
    const { root, fns } = mount({ status: StoreStatus.Error, failure: new NetworkFailure('offline') });

    expect(textContent(root)).toContain(t().common.retry);
    pressByText(root, t().common.retry);

    expect(fns.onRetry).toHaveBeenCalledTimes(1);
    expect(textContent(root)).not.toContain(t().diary.kcalLeft);
  });

  it('the welcome card starts the first meal with no preset slot, or opens the goals', () => {
    const { root, fns } = mount({ status: StoreStatus.Loaded, day: emptyDay }, { isFirstDay: true });

    pressByText(root, t().diary.logFirstMeal);
    pressByText(root, t().diary.setMyGoals);

    expect(fns.onAdd).toHaveBeenCalledWith(null);
    expect(fns.onOpenGoals).toHaveBeenCalledTimes(1);
  });

  it('lays the four meal cards out the same on one column or two', () => {
    const one = mount({ status: StoreStatus.Loaded, day: emptyDay }, { mealColumns: 1 });
    const two = mount({ status: StoreStatus.Loaded, day: emptyDay }, { mealColumns: 2 });

    expect(textContent(two.root).filter((line) => line === t().diary.nothingLogged)).toHaveLength(4);
    expect(textContent(one.root)).toEqual(textContent(two.root));
  });
});
