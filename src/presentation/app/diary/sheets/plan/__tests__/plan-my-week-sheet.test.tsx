/**
 * "Plan my week": an explanation when there is nothing to pick from, the meals step with its
 * disabled "Show plan" until a meal is on, and the proposal step with change, shuffle, swap and add.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { MealSlot, type MealSlotType } from '@domain/diary/meal-slot';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { PlanMyWeekSheet } from '@presentation/app/diary/sheets/plan/plan-my-week-sheet';
import { PlanWeekStep } from '@presentation/app/diary/model/plan/plan-week-step';
import type { UsePlanMyWeekResult } from '@presentation/app/diary/model/plan/use-plan-my-week-result';
import { isLabelDisabled, pressByLabel, pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { mealLabel } from '@presentation/base/utils/diary/meal-label';
import { t } from '@presentation/i18n';

const strings = () => t().mealPlan.planWeek;

const vmOf = (over: Partial<UsePlanMyWeekResult> = {}): UsePlanMyWeekResult => ({
  visible: true,
  step: PlanWeekStep.Meals,
  meals: new Set<MealSlotType>([MealSlot.Dinner]),
  loading: false,
  emptyPool: false,
  days: [],
  addCount: 0,
  adding: false,
  open: jest.fn(),
  close: jest.fn(),
  toggleMeal: jest.fn(),
  showPlan: jest.fn(),
  change: jest.fn(),
  shuffle: jest.fn(),
  toggleSwap: jest.fn(),
  add: jest.fn(),
  ...over,
});

const mount = (vm: UsePlanMyWeekResult) => {
  const onBrowseRecipes = jest.fn();
  return { onBrowseRecipes, ...renderComponent(<PlanMyWeekSheet vm={vm} rangeLabel="Oct 5 – Oct 11" onBrowseRecipes={onBrowseRecipes} />) };
};

const proposalDay = (rows: UsePlanMyWeekResult['days'][number]['rows']) => [{ key: '2026-10-12', label: 'Monday', rows }];
const noneRow = { key: 'k1', date: CalendarDate.of(2026, 10, 12), meal: MealSlot.Dinner, shown: null, other: null, swapped: false };

describe('PlanMyWeekSheet', () => {
  it('explains how to start, and leads to the recipes, when nothing is saved yet', () => {
    const { root, onBrowseRecipes } = mount(vmOf({ emptyPool: true }));

    expect(textContent(root)).toEqual(expect.arrayContaining([strings().emptyTitle, strings().emptyBody]));
    pressByText(root, strings().browse);

    expect(onBrowseRecipes).toHaveBeenCalledTimes(1);
  });

  describe('step 1: which meals', () => {
    it('shows the range, every meal as a checkbox with the chosen ones on, and toggles one', () => {
      const vm = vmOf();
      const { root } = mount(vm);
      const box = (meal: MealSlotType) => root.findAll((n) => n.props['accessibilityLabel'] === mealLabel(t(), meal) && n.props['accessibilityRole'] === 'checkbox')[0];

      expect(textContent(root).some((line) => line.includes('Oct 5 – Oct 11'))).toBe(true);
      expect((box(MealSlot.Dinner)?.props['accessibilityState'] as { checked: boolean }).checked).toBe(true);
      expect((box(MealSlot.Lunch)?.props['accessibilityState'] as { checked: boolean }).checked).toBe(false);
      pressByLabel(root, mealLabel(t(), MealSlot.Lunch));

      expect(vm.toggleMeal).toHaveBeenCalledWith(MealSlot.Lunch);
    });

    it('shows the plan from the button', () => {
      const vm = vmOf();
      const { root } = mount(vm);

      pressByText(root, strings().show);

      expect(vm.showPlan).toHaveBeenCalledTimes(1);
    });

    it('cannot show a plan while no meal is chosen', () => {
      const { root } = mount(vmOf({ meals: new Set() }));

      expect(isLabelDisabled(root, strings().show)).toBe(true);
    });
  });

  describe('step 2: the proposal', () => {
    it('lists the chosen meals with Change, which goes back to step 1', () => {
      const vm = vmOf({ step: PlanWeekStep.Proposal, days: proposalDay([noneRow]) });
      const { root } = mount(vm);

      expect(textContent(root)).toEqual(expect.arrayContaining([strings().none]));
      pressByLabel(root, strings().change);

      expect(vm.change).toHaveBeenCalledTimes(1);
    });

    it('says there is nothing to fill when every chosen meal is already planned', () => {
      const { root } = mount(vmOf({ step: PlanWeekStep.Proposal, days: [] }));

      expect(textContent(root)).toContain(strings().nothing);
    });

    it('shows a spinner instead of the nothing-to-fill message while the draft is being made', () => {
      const { root } = mount(vmOf({ step: PlanWeekStep.Proposal, days: [], loading: true }));

      expect(textContent(root)).not.toContain(strings().nothing);
    });

    it('shuffles, and adds with the count of meals', () => {
      const vm = vmOf({ step: PlanWeekStep.Proposal, days: proposalDay([noneRow]), addCount: 3 });
      const { root } = mount(vm);

      pressByLabel(root, strings().shuffle);
      pressByText(root, strings().add.replace('{n}', '3'));

      expect(vm.shuffle).toHaveBeenCalledTimes(1);
      expect(vm.add).toHaveBeenCalledTimes(1);
    });

    it('cannot add with nothing to add, nor shuffle while it is working', () => {
      const empty = mount(vmOf({ step: PlanWeekStep.Proposal, days: [], addCount: 0 }));
      const busy = mount(vmOf({ step: PlanWeekStep.Proposal, days: proposalDay([noneRow]), addCount: 2, loading: true }));

      expect(isLabelDisabled(empty.root, strings().add.replace('{n}', '0'))).toBe(true);
      expect(isLabelDisabled(busy.root, strings().shuffle)).toBe(true);
      expect(isLabelDisabled(busy.root, strings().add.replace('{n}', '2'))).toBe(true);
    });
  });
});
