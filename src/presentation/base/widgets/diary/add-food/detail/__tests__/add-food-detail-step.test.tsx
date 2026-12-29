/** The detail step: the amount's total, the serving stepper with its bounds, and the meal choice. */
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { LoggableFood } from '@domain/diary/entry/loggable-food';
import { Servings } from '@domain/diary/entry/servings';
import { MealSlot } from '@domain/diary/meal-slot';
import { nutrientsOf } from '@domain/diary/__fixtures__/nutrients-of';
import { AddFoodDetailStep, type AddFoodDetailStepProps } from '@presentation/base/widgets/diary/add-food/detail/add-food-detail-step';
import { NutrientTotalBox } from '@presentation/base/widgets/diary/add-food/detail/nutrient-total-box';
import { isLabelDisabled, pressByLabel, pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { mealLabel } from '@presentation/base/utils/diary/meal-label';
import { CharConstants } from '@core/constants';
import { t } from '@presentation/i18n';
import { pinDate } from '@presentation/base/test-support/clock/pin-date';

pinDate();

const menemen = LoggableFood.of({ name: 'Menemen', perServing: nutrientsOf({ calories: 300, protein: 20, carbs: 10, fat: 15, fiber: 3 }), recipeId: 'r1', imageUrl: null });

const mount = (overrides: Partial<AddFoodDetailStepProps> = {}) => {
  const fns = { onBack: jest.fn(), onIncrement: jest.fn(), onDecrement: jest.fn(), onMealChange: jest.fn() };
  const { root } = renderComponent(
    <AddFoodDetailStep
      food={menemen}
      date={CalendarDate.of(2026, 10, 12)}
      servings={Servings.one()}
      meal={MealSlot.Lunch}
      canGoBack={false}
      {...fns}
      {...overrides}
    />,
  );
  return { root, fns };
};

describe('AddFoodDetailStep', () => {
  it('shows the food, its per-serving calories and the day it is logged on', () => {
    const { root } = mount();

    const texts = textContent(root);
    expect(texts).toContain('Menemen');
    expect(texts.some((text) => text.includes('300') && text.includes(CharConstants.middotSpaced))).toBe(true);
  });

  it('scales the total by the servings on the stepper', () => {
    const twoAndAHalf = Servings.nearest(2.5);
    const { root } = mount({ servings: twoAndAHalf });

    expect(textContent(root)).toContain('750');
  });

  it('marks today in the meta line', () => {
    const { root } = mount({ date: CalendarDate.today() });

    expect(textContent(root).some((text) => text.includes(t().diary.today))).toBe(true);
  });

  it('does not mark another day as today', () => {
    const { root } = mount({ date: CalendarDate.of(2020, 1, 2) });

    expect(textContent(root).some((text) => text.includes(t().diary.today))).toBe(false);
  });

  it('offers a back button only when there is a step to go back to', () => {
    const hidden = mount({ canGoBack: false });
    expect(hidden.root.findAll((node) => node.props['accessibilityLabel'] === t().common.back)).toHaveLength(0);

    const shown = mount({ canGoBack: true });
    pressByLabel(shown.root, t().common.back);
    expect(shown.fns.onBack).toHaveBeenCalledTimes(1);
  });

  it('steps the servings up and down', () => {
    const { root, fns } = mount({ servings: Servings.nearest(2) });

    pressByLabel(root, t().diary.increaseServings);
    pressByLabel(root, t().diary.decreaseServings);

    expect(fns.onIncrement).toHaveBeenCalledTimes(1);
    expect(fns.onDecrement).toHaveBeenCalledTimes(1);
  });

  it('disables decrease at the smallest serving and increase at the largest', () => {
    const smallest = mount({ servings: Servings.nearest(0) });
    expect(isLabelDisabled(smallest.root, t().diary.decreaseServings)).toBe(true);
    expect(isLabelDisabled(smallest.root, t().diary.increaseServings)).toBe(false);

    const largest = mount({ servings: Servings.nearest(1000) });
    expect(isLabelDisabled(largest.root, t().diary.increaseServings)).toBe(true);
    expect(isLabelDisabled(largest.root, t().diary.decreaseServings)).toBe(false);
  });

  it('changes the meal from the segmented control', () => {
    const { root, fns } = mount();

    pressByText(root, mealLabel(t(), MealSlot.Dinner));

    expect(fns.onMealChange).toHaveBeenCalledWith(MealSlot.Dinner);
  });

  it('shows a quick-add food without a recipe thumbnail icon crash', () => {
    const quick = LoggableFood.quickAdd('Simit', nutrientsOf({ calories: 280 }));
    if (!quick.ok) throw new Error(quick.failure.message);

    const { root } = mount({ food: quick.value });

    expect(textContent(root)).toContain('Simit');
  });
});

describe('NutrientTotalBox', () => {
  it('lists the four macros in grams', () => {
    const { root } = renderComponent(<NutrientTotalBox nutrients={nutrientsOf({ calories: 460, protein: 20, carbs: 10, fat: 15, fiber: 3 })} />);

    const texts = textContent(root);
    expect(texts).toContain('460');
    expect(texts).toEqual(expect.arrayContaining([`20 ${t().nutrition.g}`, `10 ${t().nutrition.g}`, `15 ${t().nutrition.g}`, `3 ${t().nutrition.g}`]));
  });

  it('shows an em dash, never a zero, for a macro the food never reported', () => {
    const { root } = renderComponent(<NutrientTotalBox nutrients={nutrientsOf({ calories: 200, protein: 8 })} />);

    expect(textContent(root)).toContain(CharConstants.emDash);
    expect(textContent(root)).not.toContain(`0 ${t().nutrition.g}`);
  });

  it('says calories only when no macro was reported', () => {
    const { root } = renderComponent(<NutrientTotalBox nutrients={nutrientsOf({ calories: 120 })} />);

    expect(textContent(root)).toContain(t().diary.caloriesOnly);
    expect(textContent(root)).not.toContain(t().nutrition.protein);
  });
});
