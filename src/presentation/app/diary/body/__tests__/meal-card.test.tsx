import { MealSlot } from '@domain/diary/meal-slot';
import type { MealGroup } from '@domain/diary/day/meal-group';
import { foodLogEntryOf } from '@domain/diary/__fixtures__/food-log-entry-of';
import { nutrientsOf } from '@domain/diary/__fixtures__/nutrients-of';
import { pressByLabel, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { MealCard } from '@presentation/app/diary/body/meal-card';
import { t } from '@presentation/i18n';

const group = (entries: MealGroup['entries'], calories = 0): MealGroup => ({ meal: MealSlot.Lunch, entries, totals: nutrientsOf({ calories }) });

const card = (g: MealGroup) => {
  const onAdd = jest.fn();
  const onEdit = jest.fn();
  const view = renderComponent(<MealCard group={g} onAdd={onAdd} onEdit={onEdit} />);
  return { ...view, onAdd, onEdit };
};

describe('MealCard', () => {
  it('on an empty meal, offers one big add button that adds to that meal, and no second pill in the header', () => {
    const { root, onAdd } = card(group([]));

    expect(root.findAll((n) => n.props['accessibilityRole'] === 'button' && typeof n.props['onPress'] === 'function', { deep: false })).toHaveLength(1);
    const empty = root.find((n) => typeof n.props['onPress'] === 'function' && n.props['accessibilityRole'] === 'button');
    (empty.props['onPress'] as () => void)();

    expect(onAdd).toHaveBeenCalledWith(MealSlot.Lunch);
  });

  it('on a meal with foods, lists them, shows the kcal total and a header pill that adds to that meal', () => {
    const { root, onAdd } = card(group([foodLogEntryOf({ id: 'e1', name: 'Menemen' }), foodLogEntryOf({ id: 'e2', name: 'Pilav' })], 1234));

    expect(textContent(root)).toEqual(expect.arrayContaining(['Menemen', 'Pilav']));
    expect(textContent(root).some((text) => text.includes('1,234') && text.includes(t().nutrition.kcal))).toBe(true);
    pressByLabel(root, t().diary.addToMeal.replace('{meal}', 'Lunch'));
    expect(onAdd).toHaveBeenCalledWith(MealSlot.Lunch);
  });

  it('dims the add pill only while it is pressed', () => {
    const { root } = card(group([foodLogEntryOf()]));
    const opacity = (pressed: boolean) => resolvePressStyles(root, { pressed }).map((style) => flatStyle(style).opacity).find((value) => value !== undefined);

    expect(opacity(false)).toBe(1);
    expect(opacity(true)).toBeLessThan(1);
  });
});
