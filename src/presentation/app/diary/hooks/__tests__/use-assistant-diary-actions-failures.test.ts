/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@presentation/base/hooks/diary/use-assistant-log-food', () => ({ useAssistantLogFood: jest.fn() }));
jest.mock('@presentation/app/diary/hooks/use-assistant-diary-entry-actions', () => ({ useAssistantDiaryEntryActions: jest.fn() }));
jest.mock('@presentation/app/diary/hooks/use-assistant-meal-log-action', () => ({ useAssistantMealLogAction: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { DiaryDay } from '@domain/diary/day/diary-day';
import { MealSlot } from '@domain/diary/meal-slot';
import { NutritionGoals } from '@domain/diary/nutrition/nutrition-goals';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { DiaryArgError } from '@presentation/base/hooks/assistant/args/diary/diary-arg-error';
import { failureReason } from '@presentation/base/hooks/assistant/args/diary/failure-reason';
import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';
import { useAssistantDiaryActions } from '@presentation/app/diary/hooks/use-assistant-diary-actions';
import type { UseDiarySheetsResult } from '@presentation/app/diary/model/use-diary-sheets-result';
import { pinClock } from '@core/__fixtures__/pin-clock';

const NOW = new Date(2026, 5, 15, 12);

beforeEach(() => {
  pinClock(NOW);
});

afterEach(() => {
  jest.useRealTimers();
});


const today = CalendarDate.of(2026, 6, 15);

interface Options {
  hasDay?: boolean;
  water?: number;
  saved?: unknown;
  setWater?: jest.Mock;
  saveGoals?: jest.Mock;
  recentOk?: boolean;
}

const mount = (options: Options = {}) => {
  const goals = NutritionGoals.defaults();
  const day = DiaryDay.of({ date: today, entries: [], waterGlasses: options.water ?? 5, goals });
  const diaryStore = createStore(() => ({
    selectedDate: today,
    days: options.hasDay === false ? {} : { [today.value]: day },
    goals,
    setWater: options.setWater ?? jest.fn(async () => ok(undefined)),
    saveGoals: options.saveGoals ?? jest.fn(async (g: NutritionGoals) => ok(g)),
  }));
  const loaded = { status: StoreStatus.Loaded, items: [] };
  const foodSearchStore = createStore(() => ({
    saved: options.saved ?? loaded,
    mine: loaded,
    products: loaded,
    recipes: loaded,
    search: jest.fn(async () => undefined),
  }));
  const listRecentFoods = { execute: jest.fn(async () => (options.recentOk === false ? fail(new NetworkFailure('x')) : ok({ items: [] }))) };
  const select = jest.fn();
  const sheets = { openAdd: jest.fn(), openSearch: jest.fn(), openMealLog: jest.fn(), openGoals: jest.fn() } as unknown as UseDiarySheetsResult;
  const handle = renderAssistantHook(
    () => useAssistantDiaryActions({ view: { status: StoreStatus.Loaded, day }, selected: today, today, select, sheets }),
    { diaryStore, foodSearchStore, listRecentFoods } as unknown as Partial<ApplicationStores>,
  );
  return { ...handle, select, sheets, diaryStore, listRecentFoods };
};

const run = (registry: { run: (a: string, b?: string) => Promise<unknown> }, action: string, arg?: string) => act(async () => registry.run(action, arg));

describe('useAssistantDiaryActions failure paths', () => {
  describe('selectDate', () => {
    it('refuses a date that is not a date, a day in the future, and an empty word', async () => {
      const { registry, select } = mount();

      expect(await run(registry, AssistantAction.SelectDate, 'sometime')).toMatchObject({ ok: false, error: DiaryArgError.InvalidDate });
      expect(await run(registry, AssistantAction.SelectDate, today.addDays(3).value)).toMatchObject({ ok: false, error: DiaryArgError.FutureDate });
      expect(await run(registry, AssistantAction.SelectDate)).toMatchObject({ ok: false });
      expect(select).not.toHaveBeenCalled();
    });

    it('moves the strip to yesterday', async () => {
      const { registry, select } = mount();

      await run(registry, AssistantAction.SelectDate, 'yesterday');

      expect(select).toHaveBeenCalledWith(today.addDays(-1));
    });
  });

  describe('searchFood', () => {
    it.each([[undefined], ['   ']])('has nothing to look up for %p', async (arg) => {
      const { registry, sheets } = mount();

      expect(await run(registry, AssistantAction.SearchFood, arg)).toMatchObject({ ok: false, error: 'nothing_to_search' });
      expect(sheets.openSearch).not.toHaveBeenCalled();
    });

    it('reports why the server search failed instead of "no matches"', async () => {
      const failure = new NetworkFailure('offline');
      const { registry } = mount({ saved: { status: StoreStatus.Error, failure } });

      expect(await run(registry, AssistantAction.SearchFood, 'menemen')).toMatchObject({ ok: false, error: failureReason(failure) });
    });

    it('says plainly that nothing matched, and still answers when recent foods could not be read', async () => {
      const { registry } = mount({ recentOk: false });

      expect(await run(registry, AssistantAction.SearchFood, 'zzzz')).toMatchObject({ ok: true, summary: 'no matches', n: { matches: 0 } });
    });
  });

  describe('addWater', () => {
    it.each([[undefined], ['abc'], ['0'], ['1.5']])('refuses %p glasses', async (arg) => {
      const { registry, diaryStore } = mount();

      expect(await run(registry, AssistantAction.AddWater, arg)).toMatchObject({ ok: false, error: DiaryArgError.InvalidNumber });
      expect(diaryStore.getState().setWater).not.toHaveBeenCalled();
    });

    it('is not ready while the day has not loaded', async () => {
      const { registry, diaryStore } = mount({ hasDay: false });

      expect(await run(registry, AssistantAction.AddWater, '2')).toMatchObject({ ok: false, error: 'not_ready' });
      expect(diaryStore.getState().setWater).not.toHaveBeenCalled();
    });

    it('reports why the water could not be saved', async () => {
      const failure = new NetworkFailure('offline');
      const { registry } = mount({ setWater: jest.fn(async () => fail(failure)) });

      expect(await run(registry, AssistantAction.AddWater, '2')).toMatchObject({ ok: false, error: failureReason(failure) });
    });

    it('says when the amount was capped at the daily maximum', async () => {
      const { registry } = mount({ water: 11 });

      const result = await run(registry, AssistantAction.AddWater, '4');

      expect(result).toMatchObject({ ok: true, summary: expect.stringContaining('(capped at 12)') });
    });

    it('lets a negative amount take a glass away', async () => {
      const { registry, diaryStore } = mount({ water: 5 });

      await run(registry, AssistantAction.AddWater, '-2');

      expect(diaryStore.getState().setWater).toHaveBeenCalledWith(today, 3);
    });
  });

  describe('setGoals', () => {
    it('refuses text that is not goals', async () => {
      const { registry } = mount();

      expect(await run(registry, AssistantAction.SetGoals, 'less sugar')).toMatchObject({ ok: false, error: DiaryArgError.InvalidJson });
      expect(await run(registry, AssistantAction.SetGoals, '{}')).toMatchObject({ ok: false, error: DiaryArgError.NothingToSet });
    });

    it('names the goal that is out of range and saves nothing', async () => {
      const { registry, diaryStore } = mount();

      const result = await run(registry, AssistantAction.SetGoals, '{"calories": -10}');

      expect(result).toMatchObject({ ok: false, error: expect.stringMatching(/^invalid_goal:/) });
      expect(diaryStore.getState().saveGoals).not.toHaveBeenCalled();
    });

    it('reports why the goals could not be saved', async () => {
      const failure = new NetworkFailure('offline');
      const { registry } = mount({ saveGoals: jest.fn(async () => fail(failure)) });

      expect(await run(registry, AssistantAction.SetGoals, '{"calories": 1800}')).toMatchObject({ ok: false, error: failureReason(failure) });
    });

    it('saves valid goals and reads them back', async () => {
      const { registry } = mount();

      const result = await run(registry, AssistantAction.SetGoals, '{"calories": 1800, "water": 8}');

      expect(result).toMatchObject({ ok: true, summary: expect.stringContaining('goals saved: 1800 kcal') });
    });
  });

  describe('openAddFood and openGoals', () => {
    it('opens the add sheet on the named meal, or on none', async () => {
      const { registry, sheets } = mount();

      await run(registry, AssistantAction.OpenAddFood, 'lunch');
      await run(registry, AssistantAction.OpenAddFood, '  ');

      expect(sheets.openAdd).toHaveBeenNthCalledWith(1, MealSlot.Lunch);
      expect(sheets.openAdd).toHaveBeenNthCalledWith(2, null);
    });

    it('refuses a meal that is not one', async () => {
      const { registry, sheets } = mount();

      expect(await run(registry, AssistantAction.OpenAddFood, 'brunch')).toMatchObject({ ok: false, error: DiaryArgError.InvalidMeal });
      expect(sheets.openAdd).not.toHaveBeenCalled();
    });

    it('opens the goals sheet', async () => {
      const { registry, sheets } = mount();

      await run(registry, AssistantAction.OpenGoals);

      expect(sheets.openGoals).toHaveBeenCalled();
    });
  });
});
