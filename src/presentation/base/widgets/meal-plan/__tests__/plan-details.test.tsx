/** The planner's details step: pick a day this week or later, a meal slot, and — when adding — the servings. */
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { MealSlot } from '@domain/diary/meal-slot';
import { Servings } from '@domain/diary/entry/servings';
import { PlanDayPicker } from '@presentation/base/widgets/meal-plan/plan-day-picker';
import { PlanDetailsStep, type PlanDetailsStepProps } from '@presentation/base/widgets/meal-plan/plan-details-step';
import { PlanRecipeRow } from '@presentation/base/widgets/meal-plan/plan-recipe-row';
import type { PlanRecipeChoice } from '@presentation/base/widgets/meal-plan/model/plan-recipe-choice';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { isLabelDisabled, pressByLabel, pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { opacities } from '@presentation/base/theme';
import { formatPlanDay } from '@presentation/base/utils/meal-plan/format-plan-day';
import { planMealLabel } from '@presentation/base/utils/meal-plan/plan-meal-label';
import { t } from '@presentation/i18n';

const MONDAY = CalendarDate.of(2026, 10, 12);
const NEXT_MONDAY = CalendarDate.of(2026, 10, 19);
const WEDNESDAY = CalendarDate.of(2026, 10, 14);

describe('PlanDayPicker', () => {
  const mount = (week: CalendarDate, selected: CalendarDate, today: CalendarDate): { root: ReturnType<typeof renderComponent>['root']; onSelect: jest.Mock; onPage: jest.Mock } => {
    const onSelect = jest.fn();
    const onPage = jest.fn();
    const { root } = renderComponent(<PlanDayPicker week={week} selected={selected} today={today} onSelect={onSelect} onPage={onPage} />);
    return { root, onSelect, onPage };
  };
  const dayButtons = (root: ReturnType<typeof renderComponent>['root']): { selected: unknown; disabled: unknown }[] =>
    root
      .findAll((n) => typeof n.props['accessibilityState'] === 'object' && n.props['accessibilityState'] !== null && 'selected' in (n.props['accessibilityState'] as object) && typeof n.props['onPress'] === 'function')
      .filter((n) => n.parent?.props['accessibilityState'] !== n.props['accessibilityState'])
      .map((n) => n.props['accessibilityState'] as { selected: unknown; disabled: unknown });

  it('shows the seven days of the week with the chosen one selected', () => {
    const { root } = mount(MONDAY, WEDNESDAY, MONDAY);

    const days = dayButtons(root);
    expect(days).toHaveLength(7);
    expect(days.filter((d) => d.selected === true)).toHaveLength(1);
    expect(days.filter((d) => d.disabled === true)).toHaveLength(0);
  });

  it('disables the days that already passed and lets the rest be chosen', () => {
    const { root, onSelect } = mount(MONDAY, WEDNESDAY, WEDNESDAY);

    expect(dayButtons(root).filter((d) => d.disabled === true)).toHaveLength(2);
    pressByLabel(root, formatPlanDay(WEDNESDAY, 'en'));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect((onSelect.mock.calls[0]?.[0] as CalendarDate).equals(WEDNESDAY)).toBe(true);
    expect(isLabelDisabled(root, formatPlanDay(MONDAY, 'en'))).toBe(true);
  });

  it('pages to the next week, and back only once the shown week is after the current one', () => {
    const current = mount(MONDAY, MONDAY, MONDAY);
    const later = mount(NEXT_MONDAY, NEXT_MONDAY, MONDAY);

    pressByLabel(current.root, t().mealPlan.nextWeek);
    expect(current.onPage).toHaveBeenCalledWith(1);
    pressByLabel(later.root, t().mealPlan.previousWeek);
    expect(later.onPage).toHaveBeenCalledWith(-1);
    expect(isLabelDisabled(current.root, t().mealPlan.previousWeek)).toBe(true);
    expect(isLabelDisabled(later.root, t().mealPlan.previousWeek)).toBe(false);
  });
});

describe('PlanRecipeRow', () => {
  it('shows the recipe and its line, with a text action only when given', () => {
    const onPress = jest.fn();
    const withAction = renderComponent(<PlanRecipeRow name="Mercimek" imageUrl={null} meta="350 kcal" action={{ label: 'Change', onPress }} />);
    const locked = renderComponent(<PlanRecipeRow name="Mercimek" imageUrl="https://img.example/m.jpg" meta="350 kcal" thumbSize={40} />);

    expect(textContent(withAction.root)).toEqual(expect.arrayContaining(['Mercimek', '350 kcal', 'Change']));
    expect(textContent(locked.root)).not.toContain('Change');
    pressByText(withAction.root, 'Change');
    expect(onPress).toHaveBeenCalledTimes(1);
    const [pressed] = resolvePressStyles(withAction.root, { pressed: true });
    expect(flatStyle(pressed).opacity).toBe(opacities.pressedSubtle);
  });
});

describe('PlanDetailsStep', () => {
  const recipe: PlanRecipeChoice = { id: 'r1', name: 'Mercimek', imageUrl: null, caloriesPerServing: 350, meal: null };
  const base = (overrides: Partial<PlanDetailsStepProps> = {}): PlanDetailsStepProps => ({
    recipe,
    onChange: null,
    week: MONDAY,
    date: WEDNESDAY,
    today: MONDAY,
    onSelectDate: jest.fn(),
    onPageWeek: jest.fn(),
    meal: MealSlot.Dinner,
    onMealChange: jest.fn(),
    ...overrides,
  });

  it('offers no Change when the recipe came from its own page, and no servings when moving', () => {
    const { root } = renderComponent(<PlanDetailsStep {...base()} />);

    expect(textContent(root)).not.toContain(t().mealPlan.change);
    expect(textContent(root)).not.toContain(t().mealPlan.servings);
    expect(textContent(root)).toContain(t().mealPlan.meal);
  });

  it('goes back to the picker from Change', () => {
    const onChange = jest.fn();
    const { root } = renderComponent(<PlanDetailsStep {...base({ onChange })} />);

    pressByText(root, t().mealPlan.change);

    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('changes the meal from the segmented control', () => {
    const onMealChange = jest.fn();
    const { root } = renderComponent(<PlanDetailsStep {...base({ onMealChange })} />);

    pressByText(root, planMealLabel(t(), MealSlot.Breakfast));

    expect(onMealChange).toHaveBeenCalledWith(MealSlot.Breakfast);
  });

  it('shows the servings with the total calories, or without a total when the recipe has none', () => {
    const servings = Servings.create(3);
    if (!servings.ok) throw new Error('fixture');
    const withTotal = renderComponent(
      <PlanDetailsStep {...base({ servings: { value: servings.value, total: 1050, onIncrement: jest.fn(), onDecrement: jest.fn() } })} />,
    );
    const noTotal = renderComponent(
      <PlanDetailsStep {...base({ servings: { value: servings.value, total: null, onIncrement: jest.fn(), onDecrement: jest.fn() } })} />,
    );

    expect(textContent(withTotal.root)).toContain(t().mealPlan.servings);
    expect(textContent(withTotal.root).some((text) => text.includes('1'))).toBe(true);
    expect(textContent(noTotal.root)).toContain(t().mealPlan.servings);
    expect(textContent(withTotal.root).length).toBeGreaterThan(textContent(noTotal.root).length);
  });
});
