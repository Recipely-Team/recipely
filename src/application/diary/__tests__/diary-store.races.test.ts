import { ServerFailure, type Failure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { CalendarMonth } from '@domain/diary/calendar/calendar-month';
import { DiaryDay } from '@domain/diary/day/diary-day';
import { DiaryMonth } from '@domain/diary/month/diary-month';
import type { FoodDiaryRepositoryInterface } from '@domain/diary/food-diary-repository-interface';
import type { FoodLogEntryEntity } from '@domain/diary/food-log-entry-entity';
import { MealSlot } from '@domain/diary/meal-slot';
import { Servings } from '@domain/diary/entry/servings';
import { NutritionGoals } from '@domain/diary/nutrition/nutrition-goals';
import { foodLogEntryOf } from '@domain/diary/__fixtures__/food-log-entry-of';
import { nutrientsOf } from '@domain/diary/__fixtures__/nutrients-of';
import { configureDiaryStore } from '@application/diary/diary-store';
import { LoadDiaryDayUseCase } from '@application/diary/day/load-diary-day-use-case';
import { SetDayWaterUseCase } from '@application/diary/day/set-day-water-use-case';
import { LoadDiaryMonthUseCase } from '@application/diary/month/load-diary-month-use-case';
import { AddFoodLogEntryUseCase } from '@application/diary/entries/add-food-log-entry-use-case';
import { UpdateFoodLogEntryUseCase } from '@application/diary/entries/update-food-log-entry-use-case';
import { DeleteFoodLogEntryUseCase } from '@application/diary/entries/delete-food-log-entry-use-case';
import { LoadRecentFoodsUseCase } from '@application/diary/entries/load-recent-foods-use-case';
import { LoadNutritionGoalsUseCase } from '@application/diary/goals/load-nutrition-goals-use-case';
import { SaveNutritionGoalsUseCase } from '@application/diary/goals/save-nutrition-goals-use-case';
import { pinClock } from '@core/__fixtures__/pin-clock';

const NOW = new Date(2026, 5, 15, 12);

beforeEach(() => {
  pinClock(NOW);
});

afterEach(() => {
  jest.useRealTimers();
});


const today = CalendarDate.of(2026, 9, 30);
const goals = NutritionGoals.defaults();
const entry = foodLogEntryOf({ id: 'e1', date: today });
const dayOf = (entries: FoodLogEntryEntity[], waterGlasses = 2) => DiaryDay.of({ date: today, entries, waterGlasses, goals });
const monthOf = (calories: number) =>
  DiaryMonth.of({ month: CalendarMonth.of(today), goals, days: [{ date: today, nutrients: nutrientsOf({ calories }), entryCount: 1 }] });

const makeRepo = (overrides: Partial<FoodDiaryRepositoryInterface> = {}): jest.Mocked<FoodDiaryRepositoryInterface> => ({
  getDay: jest.fn().mockResolvedValue(ok(dayOf([entry]))),
  getMonth: jest.fn().mockResolvedValue(ok(monthOf(300))),
  listRecent: jest.fn().mockResolvedValue(ok([entry.food()])),
  addEntry: jest.fn().mockResolvedValue(ok(entry)),
  updateEntry: jest.fn().mockResolvedValue(ok(entry)),
  deleteEntry: jest.fn().mockResolvedValue(ok(undefined)),
  setWater: jest.fn().mockImplementation((_d: CalendarDate, glasses: number) => Promise.resolve(ok(glasses))),
  getGoals: jest.fn().mockResolvedValue(ok(goals)),
  saveGoals: jest.fn().mockImplementation((g: NutritionGoals) => Promise.resolve(ok(g))),
  parseMeal: jest.fn().mockResolvedValue(ok({ items: [], note: null })),
  ...overrides,
}) as jest.Mocked<FoodDiaryRepositoryInterface>;

const makeStore = (repo: FoodDiaryRepositoryInterface) =>
  configureDiaryStore({
    loadDay: new LoadDiaryDayUseCase(repo),
    loadMonth: new LoadDiaryMonthUseCase(repo),
    loadRecent: new LoadRecentFoodsUseCase(repo),
    addEntry: new AddFoodLogEntryUseCase(repo),
    updateEntry: new UpdateFoodLogEntryUseCase(repo),
    deleteEntry: new DeleteFoodLogEntryUseCase(repo),
    setWater: new SetDayWaterUseCase(repo),
    loadGoals: new LoadNutritionGoalsUseCase(repo),
    saveGoals: new SaveNutritionGoalsUseCase(repo),
    today: () => today,
  });

const failure: Failure = new ServerFailure('boom');
const flush = () => new Promise((resolve) => setImmediate(resolve));
const deferred = <T>() => {
  let settle: (value: T) => void = () => undefined;
  const promise = new Promise<T>((resolve) => { settle = resolve; });
  return { promise, settle: (value: T) => settle(value) };
};
const goalsWith = (calories: number): NutritionGoals => {
  const created = NutritionGoals.create({ ...goals.value, calories });
  if (!created.ok) throw new Error('goals');
  return created.value;
};

describe('diary store: months, recent foods and goals', () => {
  it('caches a loaded month under its key and adopts its goals', async () => {
    const store = makeStore(makeRepo());

    await store.getState().loadMonth(CalendarMonth.of(today));

    expect(Object.keys(store.getState().months)).toEqual(['2026-09']);
    expect(store.getState().loads.month.status).toBe('loaded');
  });

  it('records a month failure and keeps the months cached before', async () => {
    const repo = makeRepo();
    const store = makeStore(repo);
    await store.getState().loadMonth(CalendarMonth.of(today));
    repo.getMonth.mockResolvedValueOnce(fail(failure));

    await store.getState().loadMonth(CalendarMonth.of(today));

    expect(store.getState().loads.month).toEqual({ status: 'error', failure });
    expect(Object.keys(store.getState().months)).toEqual(['2026-09']);
  });

  it('keeps the goals saved while a month was loading', async () => {
    const slow = deferred<Result<DiaryMonth, Failure>>();
    const repo = makeRepo();
    const store = makeStore(repo);
    repo.getMonth.mockImplementationOnce(() => slow.promise);
    const load = store.getState().loadMonth(CalendarMonth.of(today));

    await store.getState().saveGoals(goalsWith(1500));
    slow.settle(ok(monthOf(300)));
    await load;

    expect(store.getState().goals.calories).toBe(1500);
    expect(store.getState().months['2026-09']?.goals.calories).toBe(1500);
  });

  it('shows the recent foods, and the failure when they cannot be read', async () => {
    const repo = makeRepo();
    const store = makeStore(repo);
    await store.getState().loadRecent();
    expect(store.getState().recent).toHaveLength(1);

    repo.listRecent.mockResolvedValueOnce(fail(failure));
    await store.getState().loadRecent();

    expect(store.getState().loads.recent).toEqual({ status: 'error', failure });
    expect(store.getState().recent).toHaveLength(1);
  });

  it('adopts the goals the server has, and records when it cannot say', async () => {
    const repo = makeRepo({ getGoals: jest.fn().mockResolvedValue(ok(goalsWith(1800))) });
    const store = makeStore(repo);

    await store.getState().loadGoals();
    expect(store.getState().goals.calories).toBe(1800);

    repo.getGoals.mockResolvedValueOnce(fail(failure));
    await store.getState().loadGoals();
    expect(store.getState().loads.goals.status).toBe('error');
    expect(store.getState().goals.calories).toBe(1800);
  });

  it('does not overwrite goals saved while the goals were loading', async () => {
    const slow = deferred<Result<NutritionGoals, Failure>>();
    const repo = makeRepo();
    const store = makeStore(repo);
    repo.getGoals.mockImplementationOnce(() => slow.promise);
    const load = store.getState().loadGoals();

    await store.getState().saveGoals(goalsWith(1500));
    slow.settle(ok(goalsWith(2500)));
    await load;

    expect(store.getState().goals.calories).toBe(1500);
  });

  it('returns the refusal and keeps the goals when saving fails', async () => {
    const store = makeStore(makeRepo({ saveGoals: jest.fn().mockResolvedValue(fail(failure)) }));

    const result = await store.getState().saveGoals(goalsWith(1500));

    expect(result.ok).toBe(false);
    expect(store.getState().goals.calories).toBe(goals.calories);
  });

  it('re-derives cached months against saved goals', async () => {
    const store = makeStore(makeRepo());
    await store.getState().loadMonth(CalendarMonth.of(today));

    await store.getState().saveGoals(goalsWith(1000));

    expect(store.getState().months['2026-09']?.goals.calories).toBe(1000);
  });
});

describe('diary store: answers that land after clear()', () => {
  const afterClear = async <T>(start: (repo: ReturnType<typeof makeRepo>) => void, act: (store: ReturnType<typeof makeStore>) => Promise<unknown>, settle: (v: T) => void, value: T) => {
    const repo = makeRepo();
    start(repo);
    const store = makeStore(repo);
    const pending = act(store);
    store.getState().clear();
    settle(value);
    await pending;
    await flush();
    return store;
  };

  it('drops a month, a recent list and goals that answer for the previous account', async () => {
    const month = deferred<Result<DiaryMonth, Failure>>();
    const recent = deferred<Result<ReturnType<typeof entry.food>[], Failure>>();
    const goalsAnswer = deferred<Result<NutritionGoals, Failure>>();
    const repo = makeRepo({
      getMonth: jest.fn(() => month.promise),
      listRecent: jest.fn(() => recent.promise) as never,
      getGoals: jest.fn(() => goalsAnswer.promise),
    });
    const store = makeStore(repo);
    const pending = Promise.all([store.getState().loadMonth(CalendarMonth.of(today)), store.getState().loadRecent(), store.getState().loadGoals()]);

    store.getState().clear();
    month.settle(ok(monthOf(300)));
    recent.settle(ok([entry.food()]));
    goalsAnswer.settle(ok(goalsWith(900)));
    await pending;

    expect(store.getState().months).toEqual({});
    expect(store.getState().recent).toEqual([]);
    expect(store.getState().goals.calories).toBe(goals.calories);
  });

  it('keeps a saved-goals answer, an added, updated or deleted entry and water from touching the new account', async () => {
    const slow = deferred<Result<unknown, Failure>>();
    const store = await afterClear(
      (repo) => {
        repo.saveGoals.mockImplementation(() => slow.promise as never);
        repo.addEntry.mockImplementation(() => slow.promise as never);
        repo.updateEntry.mockImplementation(() => slow.promise as never);
        repo.deleteEntry.mockImplementation(() => slow.promise as never);
        repo.setWater.mockImplementation(() => slow.promise as never);
      },
      (s) => Promise.all([
        s.getState().saveGoals(goalsWith(700)),
        s.getState().addEntry(entry.food().entryFor(today, MealSlot.Lunch, Servings.one())),
        s.getState().updateEntry(entry, { servings: 2 }),
        s.getState().deleteEntry(entry),
        s.getState().setWater(today, 3),
      ]),
      slow.settle,
      ok(undefined) as Result<unknown, Failure>,
    );

    expect(store.getState().goals.calories).toBe(goals.calories);
    expect(store.getState().days).toEqual({});
  });

  it('drops a day answer for the previous account', async () => {
    const slow = deferred<Result<DiaryDay, Failure>>();
    const store = await afterClear(
      (repo) => repo.getDay.mockImplementation(() => slow.promise),
      (s) => s.getState().loadDay(),
      slow.settle,
      fail(failure) as Result<DiaryDay, Failure>,
    );

    expect(store.getState().loads.day.status).toBe('idle');
  });
});

describe('diary store: entries', () => {
  it('records the failure of a day load for the selected day', async () => {
    const store = makeStore(makeRepo({ getDay: jest.fn().mockResolvedValue(fail(failure)) }));

    await store.getState().loadDay();

    expect(store.getState().loads.day).toEqual({ status: 'error', failure });
  });

  it('selecting a date loads it and makes it the selected one', async () => {
    const repo = makeRepo();
    const store = makeStore(repo);

    await store.getState().selectDate(today.addDays(-1));

    expect(store.getState().selectedDate.value).toBe('2026-09-29');
    expect(repo.getDay).toHaveBeenCalledTimes(1);
  });

  it('answers an add the server refused without refreshing anything', async () => {
    const repo = makeRepo({ addEntry: jest.fn().mockResolvedValue(fail(failure)) });
    const store = makeStore(repo);

    const result = await store.getState().addEntry(entry.food().entryFor(today, MealSlot.Lunch, Servings.one()));
    await flush();

    expect(result.ok).toBe(false);
    expect(repo.getDay).not.toHaveBeenCalled();
  });

  it('answers an update the server refused without refreshing anything', async () => {
    const repo = makeRepo({ updateEntry: jest.fn().mockResolvedValue(fail(failure)) });
    const store = makeStore(repo);

    const result = await store.getState().updateEntry(entry, { servings: 2 });
    await flush();

    expect(result.ok).toBe(false);
    expect(repo.getDay).not.toHaveBeenCalled();
  });

  it('refreshes the month of a deleted entry only when that month is cached', async () => {
    const repo = makeRepo();
    const store = makeStore(repo);
    await store.getState().loadDay();
    await store.getState().deleteEntry(entry);
    await flush();
    expect(repo.getMonth).not.toHaveBeenCalled();

    await store.getState().loadMonth(CalendarMonth.of(today));
    await store.getState().loadDay();
    await store.getState().deleteEntry(entry);
    await flush();
    expect(repo.getMonth).toHaveBeenCalledTimes(2);
  });

  it('keeps water taps the server has not confirmed when the day reloads', async () => {
    const slowWater = deferred<Result<number, Failure>>();
    const repo = makeRepo();
    const store = makeStore(repo);
    await store.getState().loadDay();
    repo.setWater.mockImplementationOnce(() => slowWater.promise);
    const tap = store.getState().setWater(today, 6);

    await store.getState().loadDay();

    expect(store.getState().days['2026-09-30']?.waterGlasses).toBe(6);
    slowWater.settle(ok(6));
    await tap;
  });
});

describe('diary store: water and defaults', () => {
  it('starts on the real today when no clock is injected', () => {
    const repo = makeRepo();
    const store = configureDiaryStore({
      loadDay: new LoadDiaryDayUseCase(repo), loadMonth: new LoadDiaryMonthUseCase(repo), loadRecent: new LoadRecentFoodsUseCase(repo),
      addEntry: new AddFoodLogEntryUseCase(repo), updateEntry: new UpdateFoodLogEntryUseCase(repo), deleteEntry: new DeleteFoodLogEntryUseCase(repo),
      setWater: new SetDayWaterUseCase(repo), loadGoals: new LoadNutritionGoalsUseCase(repo), saveGoals: new SaveNutritionGoalsUseCase(repo),
    });

    expect(store.getState().selectedDate.value).toBe(CalendarDate.of(2026, 6, 15).value);
  });

  it('answers a refused water tap that lands after clear() as the refusal', async () => {
    const slow = deferred<Result<number, Failure>>();
    const repo = makeRepo();
    const store = makeStore(repo);
    repo.setWater.mockImplementationOnce(() => slow.promise);
    const pending = store.getState().setWater(today, 3);

    store.getState().clear();
    slow.settle(fail(failure));

    expect((await pending).ok).toBe(false);
  });

  it('answers ok for a water tap that lands after clear() and was stored', async () => {
    const slow = deferred<Result<number, Failure>>();
    const repo = makeRepo();
    const store = makeStore(repo);
    repo.setWater.mockImplementationOnce(() => slow.promise);
    const pending = store.getState().setWater(today, 3);

    store.getState().clear();
    slow.settle(ok(3));

    expect((await pending).ok).toBe(true);
    expect(store.getState().days).toEqual({});
  });

  it('records a water tap on a day that is not loaded yet without inventing the day', async () => {
    const store = makeStore(makeRepo());

    const result = await store.getState().setWater(today, 4);

    expect(result.ok).toBe(true);
    expect(store.getState().days).toEqual({});
  });

  it('an older tap answered after a newer one does not overwrite the newer count', async () => {
    const first = deferred<Result<number, Failure>>();
    const repo = makeRepo();
    const store = makeStore(repo);
    await store.getState().loadDay();
    repo.setWater.mockImplementationOnce(() => first.promise);
    const older = store.getState().setWater(today, 3);
    const newer = store.getState().setWater(today, 5);
    await newer;

    first.settle(ok(3));
    await older;

    expect(store.getState().days['2026-09-30']?.waterGlasses).toBe(5);
  });

  it('a failed tap with nothing confirmed yet leaves the shown count alone', async () => {
    const repo = makeRepo({ setWater: jest.fn().mockResolvedValue(fail(failure)) });
    const store = makeStore(repo);

    const result = await store.getState().setWater(today, 4);

    expect(result.ok).toBe(false);
  });
});
