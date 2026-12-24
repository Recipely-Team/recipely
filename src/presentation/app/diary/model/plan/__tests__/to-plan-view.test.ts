import { NetworkFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import type { MealPlanWeekState } from '@application/meal-plan/meal-plan-week-state';
import { PlanViewKind } from '@presentation/app/diary/model/plan/plan-view-kind';
import { toPlanView } from '@presentation/app/diary/model/plan/to-plan-view';

const week = { days: [] } as never;

describe('toPlanView', () => {
  it('shows the sign-in card for a signed-out visitor, whatever the week says', () => {
    expect(toPlanView(false, { status: StoreStatus.Loaded, week } as unknown as MealPlanWeekState)).toEqual({ kind: PlanViewKind.SignedOut });
  });

  it.each([
    ['unknown week', undefined],
    ['idle week', { status: StoreStatus.Idle }],
    ['loading week', { status: StoreStatus.Loading }],
  ])('shows loading for an %s', (_name, state) => {
    expect(toPlanView(true, state as unknown as MealPlanWeekState | undefined)).toEqual({ kind: PlanViewKind.Loading });
  });

  it('carries the failure when the week could not load', () => {
    const failure = new NetworkFailure();
    expect(toPlanView(true, { status: StoreStatus.Error, failure } as unknown as MealPlanWeekState)).toEqual({ kind: PlanViewKind.Error, failure });
  });

  it('carries the week once it has loaded', () => {
    expect(toPlanView(true, { status: StoreStatus.Loaded, week } as unknown as MealPlanWeekState)).toEqual({ kind: PlanViewKind.Week, week });
  });
});
