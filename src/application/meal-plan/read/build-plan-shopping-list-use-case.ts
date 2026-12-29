import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import { ok } from '@core/result/result-helpers';
import type { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { MealPlanWeek } from '@domain/meal-plan/week/meal-plan-week';
import { PlanShopping } from '@domain/meal-plan/shopping/plan-shopping';
import type { MealPlanRepositoryInterface } from '@domain/meal-plan/meal-plan-repository-interface';

/**
 * The week's shopping list before it is added: every planned recipe's
 * ingredients (eaten meals too — they were bought for), which `PlanShopping`
 * scales to the people eating and merges by name and aisle.
 */
export class BuildPlanShoppingListUseCase {
  constructor(private readonly repo: MealPlanRepositoryInterface) {}

  async execute(day: CalendarDate): Promise<Result<PlanShopping, Failure>> {
    const week = MealPlanWeek.of(day, []);
    const result = await this.repo.ingredients(week.start, week.end());
    return result.ok ? ok(PlanShopping.of(result.value)) : result;
  }
}
