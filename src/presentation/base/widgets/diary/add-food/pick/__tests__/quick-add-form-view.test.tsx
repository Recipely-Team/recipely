/** The Quick add tab: a name and kcal are enough; macros are optional and checked against the kcal. */
import { inputValueOf } from '@presentation/base/test-support/input-value-of';
import { MealSlot } from '@domain/diary/meal-slot';
import { pressByText, renderComponent, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { QuickAddFormView } from '@presentation/base/widgets/diary/add-food/pick/quick-add-form-view';
import { mealLabel } from '@presentation/base/utils/diary/meal-label';
import { t } from '@presentation/i18n';

const mount = (initialName = '', isSubmitting = false) => {
  const onSubmit = jest.fn();
  const { root } = renderComponent(<QuickAddFormView initialMeal={MealSlot.Lunch} initialName={initialName} isSubmitting={isSubmitting} onSubmit={onSubmit} />);
  const label = t().diary.addToDiaryKcal.replace('{k}', '0');
  return { root, onSubmit, label };
};

/** Whether the pressable around the button text is disabled. */
const isAddDisabled = (root: ReturnType<typeof mount>['root'], label: string): boolean => {
  let node = root.findAllByType('Text').find((text) => text.children.includes(label))?.parent ?? null;
  while (node !== null && node.props['disabled'] === undefined) node = node.parent;
  return node?.props['disabled'] === true;
};

describe('QuickAddFormView', () => {
  it('starts with the name a failed search was for', () => {
    const { root } = mount('menemen');

    expect(inputValueOf(root, t().diary.quickName)).toBe('menemen');
  });

  it('keeps the add button disabled until a name and calories make a valid food', () => {
    const { root, label } = mount();
    expect(isAddDisabled(root, label)).toBe(true);

    typeIntoLabel(root, t().diary.quickName, 'Simit');
    typeIntoLabel(root, t().nutrition.calories, '280');

    expect(isAddDisabled(root, t().diary.addToDiaryKcal.replace('{k}', '280'))).toBe(false);
  });

  it('logs the food on the chosen meal', () => {
    const { root, onSubmit } = mount();

    typeIntoLabel(root, t().diary.quickName, 'Simit');
    typeIntoLabel(root, t().nutrition.calories, '280');
    pressByText(root, mealLabel(t(), MealSlot.Dinner));
    pressByText(root, t().diary.addToDiaryKcal.replace('{k}', '280'));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    const [food, meal] = onSubmit.mock.calls[0] as [{ name: string; perServing: { calories: number } }, string];
    expect(food.name).toBe('Simit');
    expect(food.perServing.calories).toBe(280);
    expect(meal).toBe(MealSlot.Dinner);
  });

  it('does not submit while the form has no valid food', () => {
    const { root, onSubmit, label } = mount();

    pressByText(root, label);

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('does not submit a name that is only spaces', () => {
    const { root, onSubmit } = mount();

    typeIntoLabel(root, t().diary.quickName, '   ');
    typeIntoLabel(root, t().nutrition.calories, '100');
    pressByText(root, t().diary.addToDiaryKcal.replace('{k}', '0'));

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows what the macros add up to once any is typed', () => {
    const { root } = mount();
    expect(textContent(root).some((text) => text.includes('≈'))).toBe(false);

    typeIntoLabel(root, t().nutrition.protein, '10');
    typeIntoLabel(root, t().nutrition.fat, '5');

    expect(textContent(root)).toContain(t().diary.quickMacroHint.replace('{n}', '85'));
  });
});
