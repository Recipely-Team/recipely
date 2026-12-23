/**
 * The meal plan pieces of the diary: a planned meal card, the shopping rows
 * and the week grid (add buttons only where a meal may still be planned).
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => () => null);

import { act } from 'react-test-renderer';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { MealSlot } from '@domain/diary/meal-slot';
import { mealPlanEntryOf } from '@domain/meal-plan/__fixtures__/meal-plan-entry-of';
import { MealPlanWeek } from '@domain/meal-plan/week/meal-plan-week';
import { planMealLabel } from '@presentation/base/utils/meal-plan/plan-meal-label';
import { PlanWeekGrid } from '@presentation/app/diary/body/plan/plan-week-grid';
import { PlannedMealCard } from '@presentation/app/diary/items/plan/planned-meal-card';
import { PlanShoppingRow } from '@presentation/app/diary/items/plan/plan-shopping-row';
import { pressByLabel, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const MONDAY = CalendarDate.of(2026, 10, 12);

describe('PlannedMealCard', () => {
  const mount = (entry = mealPlanEntryOf()) => {
    const fns = { onOpen: jest.fn(), onStep: jest.fn(), onOptions: jest.fn() };
    return { fns, ...renderComponent(<PlannedMealCard entry={entry} {...fns} />) };
  };

  it('opens the recipe, its options menu, and shows the calories for the servings', () => {
    const { root, fns } = mount();

    pressByLabel(root, 'Mercimek çorbası');
    pressByLabel(root, t().mealPlan.mealOptionsFor.replace('{name}', 'Mercimek çorbası'));

    expect(fns.onOpen).toHaveBeenCalled();
    expect(fns.onOptions).toHaveBeenCalled();
    expect(textContent(root).join(' ')).toContain('800');
  });

  it('shows a dash when the recipe has no calories', () => {
    const { root } = mount(mealPlanEntryOf({ caloriesPerServing: null }));

    expect(textContent(root).join(' ')).toContain('—');
  });

  it('hides the servings buttons once the meal is eaten', () => {
    const planned = mount();
    const eaten = mount(mealPlanEntryOf({ eaten: true }));

    const buttons = (root: ReturnType<typeof renderComponent>['root']) => root.findAll((n) => n.props['accessibilityRole'] === 'button' && typeof n.props['onPress'] === 'function').length;
    expect(buttons(eaten.root)).toBeLessThan(buttons(planned.root));
  });
});

describe('pressed states', () => {
  it('dims the meal card and shopping row buttons while pressed', () => {
    const { root } = renderComponent(<PlannedMealCard entry={mealPlanEntryOf()} onOpen={jest.fn()} onStep={jest.fn()} onOptions={jest.fn()} />);
    const row = renderComponent(<PlanShoppingRow line={{ key: 'k', label: 'Süt', drafts: [], aisle: 'dairy' as never, isStaple: false, sources: [] }} checked={false} onToggle={jest.fn()} />);

    expect(resolvePressStyles(root, { pressed: true }).length + resolvePressStyles(row.root, { pressed: true }).length).toBeGreaterThan(0);
  });
});

describe('PlanShoppingRow', () => {
  const line = (over: Partial<React.ComponentProps<typeof PlanShoppingRow>['line']> = {}) => ({
    key: 'k',
    label: 'Süt',
    drafts: [{ label: 'Süt', quantity: 1, unit: 'l', recipeId: 'r', recipeName: 'Krep' }, { label: 'Süt', quantity: 0.5, unit: 'l', recipeId: 'r2', recipeName: 'Puding' }],
    aisle: 'dairy' as never,
    isStaple: false,
    sources: ['Krep', 'Puding'],
    ...over,
  });

  it('names itself with the label and the summed amounts, and toggles', () => {
    const onToggle = jest.fn();
    const { root } = renderComponent(<PlanShoppingRow line={line()} checked={false} onToggle={onToggle} />);
    const row = root.find((n) => n.props['accessibilityRole'] === 'checkbox');

    expect(String(row.props['accessibilityLabel'])).toContain('Süt');
    expect(textContent(root)).toContain('Krep, Puding');
    pressByLabel(root, row.props['accessibilityLabel'] as string);
    expect(onToggle).toHaveBeenCalled();
  });

  it('reflects the checked state', () => {
    const { root } = renderComponent(<PlanShoppingRow line={line()} checked onToggle={jest.fn()} />);

    expect(root.find((n) => n.props['accessibilityRole'] === 'checkbox').props['accessibilityState']).toEqual({ checked: true });
  });

  it('marks a staple, and omits the amount when nothing has a quantity', () => {
    const { root } = renderComponent(
      <PlanShoppingRow line={line({ isStaple: true, drafts: [{ label: 'Tuz', quantity: null, unit: null, recipeId: null, recipeName: null }], label: 'Tuz' })} checked={false} onToggle={jest.fn()} />,
    );

    expect(textContent(root)).toContain(t().mealPlan.staple);
    expect(String(root.find((n) => n.props['accessibilityRole'] === 'checkbox').props['accessibilityLabel'])).toBe('Tuz');
  });
});

describe('PlanWeekGrid', () => {
  const mount = (entries = [mealPlanEntryOf({ date: '2026-10-13', meal: MealSlot.Lunch })], today = MONDAY) => {
    const fns = { onAdd: jest.fn(), onOpen: jest.fn(), onStep: jest.fn(), onOptions: jest.fn() };
    const week = MealPlanWeek.of(MONDAY, entries);
    return { fns, ...renderComponent(<PlanWeekGrid week={week} today={today} goal={2000} {...fns} />) };
  };

  it('shows seven days with planned calories against the goal, and marks today', () => {
    const { root } = mount();

    expect(textContent(root)).toContain(t().mealPlan.today);
    expect(textContent(root).filter((line) => line.endsWith('/ 2,000'))).toHaveLength(7);
  });

  it('shows a planned meal and lets the user open it', () => {
    const { root, fns } = mount();

    pressByLabel(root, 'Mercimek çorbası');

    expect(fns.onOpen).toHaveBeenCalled();
  });

  it('adds a meal to an empty slot of a day that is not in the past', () => {
    const { root, fns } = mount();

    pressByLabel(root, t().mealPlan.addTo.replace('{slot}', planMealLabel(t(), MealSlot.Breakfast)), 0);

    expect(fns.onAdd).toHaveBeenCalled();
  });

  it('offers no add button on days before today', () => {
    const later = mount([], CalendarDate.of(2026, 10, 16));
    const early = mount([], MONDAY);

    const addCount = (root: ReturnType<typeof renderComponent>['root']) => root.findAll((n) => typeof n.props['accessibilityLabel'] === 'string' && n.props['accessibilityLabel'].startsWith(t().mealPlan.addTo.split('{slot}')[0] ?? '') && typeof n.props['onPress'] === 'function').length;
    expect(addCount(later.root)).toBeLessThan(addCount(early.root));
  });

  it('routes a meal\'s options and servings buttons to the grid callbacks', () => {
    const { root, fns } = mount();

    pressByLabel(root, t().mealPlan.mealOptionsFor.replace('{name}', 'Mercimek çorbası'));
    const more = root.findAll((n) => typeof n.props['onPress'] === 'function' && typeof n.props['accessibilityLabel'] === 'string' && /more|increase|\+/i.test(n.props['accessibilityLabel']))[0];
    act(() => (more?.props['onPress'] as () => void)());

    expect(fns.onOptions).toHaveBeenCalled();
    expect(fns.onStep).toHaveBeenCalledWith(expect.anything(), 1);
  });

  it('dims add buttons while pressed', () => {
    const { root } = mount([]);

    expect(resolvePressStyles(root, { pressed: true }).length).toBeGreaterThan(0);
  });
});
