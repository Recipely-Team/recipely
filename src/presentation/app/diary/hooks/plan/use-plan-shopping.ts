import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import type { Failure } from '@core/failure';
import { ValueConstants } from '@core/constants';
import type { CalendarDate } from '@domain/diary/calendar/calendar-date';
import type { PlanShopping } from '@domain/meal-plan/shopping/plan-shopping';
import type { PlanShoppingLine } from '@domain/meal-plan/shopping/plan-shopping-line';
import { MealPlanLimits } from '@domain/meal-plan/meal-plan-limits';
import { useHousehold } from '@presentation/base/hooks/household/use-household';
import { useStores } from '@presentation/bootstrap/use-stores';
import { RoutePaths } from '@presentation/base/constants';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { toastStore } from '@presentation/base/feedback/toast-store';
import { SeverityType } from '@presentation/base/theme/colors/surfaces/severity-type';
import { useTranslations } from '@presentation/i18n';

interface PlanShoppingModel {
  /** Null while the week's ingredients load. */
  lines: readonly PlanShoppingLine[] | null;
  failure: Failure | null;
  /** How many people the amounts are for. */
  people: number;
  setPeople: (people: number) => void;
  selected: ReadonlySet<string>;
  isSubmitting: boolean;
  toggle: (key: string) => void;
  selectAll: () => void;
  clearAll: () => void;
  retry: () => void;
  submit: () => Promise<void>;
}

const NO_LINES: readonly PlanShoppingLine[] = [];

/** What one shopping-list read answered, and for which week and attempt. */
interface PlanShoppingAnswer {
  weekStart: CalendarDate;
  attempt: number;
  shopping: PlanShopping | null;
  failure: Failure | null;
}

/**
 * The shopping confirm's state (design spec → Meal planner, Shopping
 * confirm): the week's merged ingredients, every line ticked but the staples,
 * the amounts for the people eating, and "Add N items" sending the ticked lines' drafts to the shopping list.
 * Read again each time the sheet opens, so it follows the plan.
 */
export const usePlanShopping = (isOpen: boolean, weekStart: CalendarDate, onDone: () => void): PlanShoppingModel => {
  const t = useTranslations();
  const router = useRouter();
  const { mealPlanStore, shoppingListStore } = useStores();
  const householdSize = useHousehold()?.members.length ?? MealPlanLimits.peopleMin;
  // The answer, tagged with the week and attempt it answers: anything else reads as loading.
  const [answer, setAnswer] = useState<PlanShoppingAnswer | null>(null);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [isSubmitting, setSubmitting] = useState(false);
  const [attempt, setAttempt] = useState<number>(ValueConstants.zero);
  const [chosenPeople, setChosenPeople] = useState<number | null>(null);
  // Planned servings are per person: a household shops for all of it unless told otherwise.
  const people = chosenPeople ?? householdSize;
  // Closing forgets the answer, so the next open shows loading rather than last time's list.
  if (!isOpen && answer !== null) {
    setAnswer(null);
    setChosenPeople(null);
  }
  const current = answer !== null && answer.attempt === attempt && answer.weekStart.equals(weekStart) ? answer : null;
  const lines = current?.shopping?.linesFor(people) ?? null;
  const failure = current?.failure ?? null;

  useEffect(() => {
    if (!isOpen) return;
    let isLive = true;
    void mealPlanStore.getState().shoppingList(weekStart).then((result) => {
      if (!isLive) return;
      if (!result.ok) {
        setAnswer({ weekStart, attempt, shopping: null, failure: result.failure });
        return;
      }
      setAnswer({ weekStart, attempt, shopping: result.value, failure: null });
      setSelected(new Set(result.value.linesFor(MealPlanLimits.peopleMin).filter((line) => !line.isStaple).map((line) => line.key)));
    });
    return () => {
      isLive = false;
    };
  }, [attempt, mealPlanStore, isOpen, weekStart]);

  const toggle = useCallback((key: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const submit = useCallback(async () => {
    const chosen = (lines ?? NO_LINES).filter((line) => selected.has(line.key));
    setSubmitting(true);
    const result = await shoppingListStore.getState().addDrafts(chosen.flatMap((line) => line.drafts));
    setSubmitting(false);
    if (!result.ok) {
      showErrorToast(result.failure);
      return;
    }
    onDone();
    const strings = t.mealPlan;
    toastStore.getState().show({
      severity: SeverityType.Success,
      message: strings.itemsAdded.replace('{n}', String(chosen.length)),
      actionLabel: strings.viewList,
      onAction: () => router.push(RoutePaths.shoppingList),
    });
  }, [lines, onDone, router, selected, shoppingListStore, t]);

  return {
    lines,
    failure,
    people,
    setPeople: setChosenPeople,
    selected,
    isSubmitting,
    toggle,
    selectAll: useCallback(() => setSelected(new Set((lines ?? NO_LINES).map((line) => line.key))), [lines]),
    clearAll: useCallback(() => setSelected(new Set()), []),
    retry: useCallback(() => setAttempt((n) => n + ValueConstants.one), []),
    submit,
  };
};
