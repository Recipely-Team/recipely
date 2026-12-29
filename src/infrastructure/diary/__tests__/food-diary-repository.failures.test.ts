import { NetworkFailure } from '@core/failure';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { CalendarMonth } from '@domain/diary/calendar/calendar-month';
import { MealSlot } from '@domain/diary/meal-slot';
import { NutritionGoals } from '@domain/diary/nutrition/nutrition-goals';
import { nutrientsOf } from '@domain/diary/__fixtures__/nutrients-of';
import { MealParseInputKind } from '@domain/diary/meal/meal-parse-input-kind';
import { FoodDiaryRepository } from '@infrastructure/diary/food-diary-repository';
import { failingHttp } from '@infrastructure/network/http/__fixtures__/failing-http';

describe('FoodDiaryRepository when the request fails', () => {
  const today = CalendarDate.of(2026, 9, 30);

  it.each([
    ['getDay', (r: FoodDiaryRepository) => r.getDay(today)],
    ['getMonth', (r: FoodDiaryRepository) => r.getMonth(CalendarMonth.of(today))],
    ['listRecent', (r: FoodDiaryRepository) => r.listRecent(10)],
    ['addEntry', (r: FoodDiaryRepository) => r.addEntry({ date: today, meal: MealSlot.Lunch, name: 'Menemen', servings: 1, nutrients: nutrientsOf({ calories: 300 }), recipeId: null, product: null })],
    ['updateEntry', (r: FoodDiaryRepository) => r.updateEntry('e1', { servings: 2 })],
    ['deleteEntry', (r: FoodDiaryRepository) => r.deleteEntry('e1')],
    ['setWater', (r: FoodDiaryRepository) => r.setWater(today, 3)],
    ['getGoals', (r: FoodDiaryRepository) => r.getGoals()],
    ['saveGoals', (r: FoodDiaryRepository) => r.saveGoals(NutritionGoals.defaults())],
    ['parseMeal', (r: FoodDiaryRepository) => r.parseMeal({ kind: MealParseInputKind.Text, text: 'iki yumurta', locale: 'tr' })],
  ])('%s hands the failure to the caller', async (_name, call) => {
    const result = await call(new FoodDiaryRepository(failingHttp()));

    expect(!result.ok && result.failure).toBeInstanceOf(NetworkFailure);
  });
});
