import { act } from 'react-test-renderer';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { MealSlot } from '@domain/diary/meal-slot';
import type { FoodLogEntryEntity } from '@domain/diary/food-log-entry-entity';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { AddFoodRequestKind } from '@presentation/base/widgets/diary/add-food/request/add-food-request-kind';
import { useDiarySheets } from '@presentation/app/diary/hooks/use-diary-sheets';

const day = CalendarDate.of(2026, 10, 12);
const mount = () => renderHookIn(() => useDiarySheets(day));

describe('useDiarySheets', () => {
  it('starts with both sheets closed', () => {
    const { current } = mount();
    expect(current.addRequest).toBeNull();
    expect(current.goalsOpen).toBe(false);
  });

  it('opens the add sheet for the selected day, with or without a meal', () => {
    const hook = mount();
    act(() => hook.current.openAdd(MealSlot.Lunch));
    expect(hook.current.addRequest).toEqual({ kind: AddFoodRequestKind.Pick, date: day, meal: MealSlot.Lunch });
    act(() => hook.current.openAdd(null));
    expect(hook.current.addRequest).toMatchObject({ meal: null });
  });

  it('opens a search with the words the assistant heard', () => {
    const hook = mount();
    act(() => hook.current.openSearch('yoğurt'));
    expect(hook.current.addRequest).toMatchObject({ kind: AddFoodRequestKind.Pick, date: day, meal: null, query: 'yoğurt' });
  });

  it('opens a meal log with the sentence the user said', () => {
    const hook = mount();
    act(() => hook.current.openMealLog('iki yumurta ve ekmek'));
    expect(hook.current.addRequest).toMatchObject({ meal: null, mealText: 'iki yumurta ve ekmek' });
  });

  it('opens the edit sheet on an entry, whatever day is selected', () => {
    const hook = mount();
    const entry = { id: 'e1' } as unknown as FoodLogEntryEntity;
    act(() => hook.current.openEdit(entry));
    expect(hook.current.addRequest).toEqual({ kind: AddFoodRequestKind.Edit, entry });
  });

  it('closes the add sheet', () => {
    const hook = mount();
    act(() => hook.current.openAdd(null));
    act(() => hook.current.closeAdd());
    expect(hook.current.addRequest).toBeNull();
  });

  it('opens and closes the goals sheet independently of the add sheet', () => {
    const hook = mount();
    act(() => hook.current.openGoals());
    expect(hook.current.goalsOpen).toBe(true);
    expect(hook.current.addRequest).toBeNull();
    act(() => hook.current.closeGoals());
    expect(hook.current.goalsOpen).toBe(false);
  });
});
