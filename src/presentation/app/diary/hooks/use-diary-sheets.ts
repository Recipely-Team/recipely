import { useCallback, useState } from 'react';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import type { FoodLogEntryEntity } from '@domain/diary/food-log-entry-entity';
import type { MealSlotType } from '@domain/diary/meal-slot';
import { useRecoveredPhotos } from '@presentation/base/hooks/photo-pick/use-recovered-photos';
import { PhotoPickPurpose } from '@presentation/base/photo-pick/photo-pick-purpose';
import { AddFoodRequestKind } from '@presentation/base/widgets/diary/add-food/request/add-food-request-kind';
import type { AddFoodRequestType } from '@presentation/base/widgets/diary/add-food/request/add-food-request';
import type { UseDiarySheetsResult } from '@presentation/app/diary/model/use-diary-sheets-result';

/**
 * The Day view's two sheets — Add food (add or edit) and Daily goals. New foods
 * go to the selected day; a meal photo that came back after Android closed the
 * app reopens Add food on the day and meal it was taken for.
 */
export const useDiarySheets = (selected: CalendarDate, selectDay: (date: CalendarDate) => void): UseDiarySheetsResult => {
  const [addRequest, setAddRequest] = useState<AddFoodRequestType | null>(null);
  const [isGoalsOpen, setGoalsOpen] = useState(false);
  useRecoveredPhotos(PhotoPickPurpose.MealLog, null, (recovered) => {
    const { meal } = recovered.note;
    const day = meal === null ? null : CalendarDate.create(meal.date);
    const date = day !== null && day.ok ? day.value : selected;
    selectDay(date);
    setAddRequest({ kind: AddFoodRequestKind.Pick, date, meal: meal?.slot ?? null, mealPhoto: recovered });
  });
  return {
    addRequest,
    goalsOpen: isGoalsOpen,
    openAdd: useCallback((meal: MealSlotType | null) => setAddRequest({ kind: AddFoodRequestKind.Pick, date: selected, meal }), [selected]),
    openSearch: useCallback(
      (query: string) => setAddRequest({ kind: AddFoodRequestKind.Pick, date: selected, meal: null, query }),
      [selected],
    ),
    openMealLog: useCallback(
      (text: string) => setAddRequest({ kind: AddFoodRequestKind.Pick, date: selected, meal: null, mealText: text }),
      [selected],
    ),
    openEdit: useCallback((entry: FoodLogEntryEntity) => setAddRequest({ kind: AddFoodRequestKind.Edit, entry }), []),
    closeAdd: useCallback(() => setAddRequest(null), []),
    openGoals: useCallback(() => setGoalsOpen(true), []),
    closeGoals: useCallback(() => setGoalsOpen(false), []),
  };
};
