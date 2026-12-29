import { en } from '@presentation/i18n/locales/en';
import { formatPerServing } from '@presentation/base/utils/meal-plan/format-per-serving';
import { formatPlanServings } from '@presentation/base/utils/meal-plan/format-plan-servings';

describe('formatPerServing', () => {
  it('says no calories yet when the recipe has none', () => {
    expect(formatPerServing(en, null, 'en')).toBe(en.mealPlan.noCalories);
  });

  it('writes the calories per serving with the locale\'s grouping', () => {
    expect(formatPerServing(en, 1250, 'en')).toBe('1,250 kcal per serving');
  });
});

describe('formatPlanServings', () => {
  it('says "1 serving" for one', () => {
    expect(formatPlanServings(en, 1, 'en')).toBe(en.mealPlan.servingsOne);
  });

  it.each([[0.5, '0.5 servings'], [2, '2 servings'], [2.5, '2.5 servings']])('writes %s servings', (value, text) => {
    expect(formatPlanServings(en, value, 'en')).toBe(text);
  });
});
