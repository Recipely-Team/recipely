import { type Failure, NetworkFailure } from '@core/failure';
import type { Result } from '@core/result/result';
import { fail, ok } from '@core/result/result-helpers';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { MealSlot } from '@domain/diary/meal-slot';
import { Servings } from '@domain/diary/entry/servings';
import type { MealPlanRepositoryInterface } from '@domain/meal-plan/meal-plan-repository-interface';
import type { FoodCatalogRepositoryInterface } from '@domain/diary/foods/food-catalog-repository-interface';
import { mealPlanEntryOf } from '@domain/meal-plan/__fixtures__/meal-plan-entry-of';
import { StoreStatus } from '@application/store/store-status';
import { configureMealPlanStore } from '@application/meal-plan/meal-plan-store';
import { LoadMealPlanWeekUseCase } from '@application/meal-plan/read/load-meal-plan-week-use-case';
import { BuildPlanShoppingListUseCase } from '@application/meal-plan/read/build-plan-shopping-list-use-case';
import { AddMealPlanEntryUseCase } from '@application/meal-plan/write/add-meal-plan-entry-use-case';
import { UpdateMealPlanEntryUseCase } from '@application/meal-plan/write/update-meal-plan-entry-use-case';
import { RemoveMealPlanEntryUseCase } from '@application/meal-plan/write/remove-meal-plan-entry-use-case';
import { SetMealEatenUseCase } from '@application/meal-plan/write/set-meal-eaten-use-case';
import { ClearMealPlanWeekUseCase } from '@application/meal-plan/write/clear-meal-plan-week-use-case';
import { CopyPreviousWeekUseCase } from '@application/meal-plan/write/copy-previous-week-use-case';
import { RestoreMealPlanEntriesUseCase } from '@application/meal-plan/write/restore-meal-plan-entries-use-case';
import { SearchRecipeGroupUseCase } from '@application/diary/foods/search/search-recipe-group-use-case';
import { fakeFoodCatalogRepository, hitOf, pageOf } from '@application/diary/foods/__fixtures__/food-fixtures';
import { SuggestMealPlanWeekUseCase } from '@application/meal-plan/read/suggest-meal-plan-week-use-case';

const WEEK = '2026-10-12';
const offline = (): Result<never, Failure> => fail<Failure>(new NetworkFailure('offline'));

const day = (raw: string): CalendarDate => {
  const parsed = CalendarDate.create(raw);
  if (!parsed.ok) throw new Error(raw);
  return parsed.value;
};
const servingsOf = (n: number): Servings => {
  const parsed = Servings.create(n);
  if (!parsed.ok) throw new Error(String(n));
  return parsed.value;
};

const repoWith = (over: Partial<MealPlanRepositoryInterface> = {}): MealPlanRepositoryInterface => ({
  list: jest.fn(async () => ok([mealPlanEntryOf({ id: 'a' })])),
  ingredients: jest.fn(async () => ok([])),
  add: jest.fn(async () => ok(mealPlanEntryOf({ id: 'new' }))),
  update: jest.fn(async () => ok(mealPlanEntryOf({ id: 'a' }))),
  remove: jest.fn(async () => ok(undefined)),
  setEaten: jest.fn(async () => ok(mealPlanEntryOf({ id: 'a', eaten: true }))),
  clear: jest.fn(async () => ok(undefined)),
  copyWeek: jest.fn(async () => ok({ copied: 1, skipped: 0 })),
  suggestWeek: jest.fn(),
  ...over,
});

const storeOn = (
  repo: MealPlanRepositoryInterface,
  isEnabled: () => Promise<boolean> = async () => true,
  catalog: FoodCatalogRepositoryInterface = {} as FoodCatalogRepositoryInterface,
) =>
  configureMealPlanStore({
    isEnabled,
    loadWeek: new LoadMealPlanWeekUseCase(repo),
    add: new AddMealPlanEntryUseCase(repo),
    update: new UpdateMealPlanEntryUseCase(repo),
    remove: new RemoveMealPlanEntryUseCase(repo),
    setEaten: new SetMealEatenUseCase(repo),
    clearWeek: new ClearMealPlanWeekUseCase(repo),
    copyPreviousWeek: new CopyPreviousWeekUseCase(repo),
    restore: new RestoreMealPlanEntriesUseCase(repo),
    shoppingList: new BuildPlanShoppingListUseCase(repo),
    searchRecipes: new SearchRecipeGroupUseCase(catalog),
    suggestWeek: new SuggestMealPlanWeekUseCase(repo),
  });

type Store = ReturnType<typeof storeOn>;

const idsOf = (store: Store, key = WEEK): string[] => {
  const state = store.getState().weeks[key];
  return state?.status === StoreStatus.Loaded ? state.week.entries.map((e) => e.id) : [];
};
const servingsIn = (store: Store, id: string): number | undefined => {
  const state = store.getState().weeks[WEEK];
  if (state?.status !== StoreStatus.Loaded) return undefined;
  return state.week.entries.find((e) => e.id === id)?.servings.value;
};
const isEatenIn = (store: Store, id: string): boolean | undefined => {
  const state = store.getState().weeks[WEEK];
  if (state?.status !== StoreStatus.Loaded) return undefined;
  return state.week.entries.find((e) => e.id === id)?.eaten;
};

const loaded = async (repo: MealPlanRepositoryInterface): Promise<Store> => {
  const store = storeOn(repo);
  await store.getState().load(day(WEEK));
  return store;
};

const newEntry = () => ({ date: day(WEEK), meal: MealSlot.Dinner, recipeId: 'r', servings: servingsOf(2) });

describe('mealPlanStore.checkEnabled', () => {
  it('asks the flag once per launch and answers the same value afterwards', async () => {
    const isEnabled = jest.fn(async () => true);
    const store = storeOn(repoWith(), isEnabled);
    expect(store.getState().enabled).toBeNull();
    expect(await store.getState().checkEnabled()).toBe(true);
    await store.getState().checkEnabled();
    expect(isEnabled).toHaveBeenCalledTimes(1);
    expect(store.getState().enabled).toBe(true);
  });

  it('keeps entry points hidden when the flag is off', async () => {
    const store = storeOn(repoWith(), async () => false);
    expect(await store.getState().checkEnabled()).toBe(false);
    expect(store.getState().enabled).toBe(false);
  });

  it('keeps the flag answer after sign-out', async () => {
    const store = storeOn(repoWith());
    await store.getState().checkEnabled();
    store.getState().clear();
    expect(store.getState().enabled).toBe(true);
  });
});

describe('mealPlanStore.load', () => {
  it('shows an error when the first load of a week fails', async () => {
    const store = storeOn(repoWith({ list: jest.fn(async () => offline()) }));
    await store.getState().load(day(WEEK));
    expect(store.getState().weeks[WEEK]?.status).toBe(StoreStatus.Error);
  });

  it('shows a loading state while the first load is in flight', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const store = storeOn(repoWith({ list: jest.fn(async () => { await gate; return ok([]); }) }));
    const pending = store.getState().load(day(WEEK));
    expect(store.getState().weeks[WEEK]?.status).toBe(StoreStatus.Loading);
    release();
    await pending;
    expect(store.getState().weeks[WEEK]?.status).toBe(StoreStatus.Loaded);
  });

  it('ignores a slow answer that an edit to the same week overtook', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const list = jest.fn()
      .mockResolvedValueOnce(ok([mealPlanEntryOf({ id: 'a' })]))
      .mockImplementationOnce(async () => { await gate; return ok([mealPlanEntryOf({ id: 'a' })]); });
    const store = await loaded(repoWith({ list }));
    const stale = store.getState().load(day(WEEK));
    await store.getState().remove(mealPlanEntryOf({ id: 'a' }));
    release();
    await stale;
    expect(idsOf(store)).toEqual([]);
  });

  it('keeps weeks apart so a slow week never lands on another', async () => {
    const store = await loaded(repoWith());
    await store.getState().load(day('2026-10-19'));
    expect(Object.keys(store.getState().weeks).sort()).toEqual([WEEK, '2026-10-19']);
  });

  it('showWeek points the plan at the Monday of the chosen day and loads it', async () => {
    const store = storeOn(repoWith());
    store.getState().showWeek(day('2026-10-15'));
    expect(store.getState().weekStart.value).toBe(WEEK);
    await Promise.resolve();
    await Promise.resolve();
    expect(store.getState().weeks[WEEK]).toBeDefined();
  });
});

describe('mealPlanStore.add', () => {
  it('joins the new meal to its loaded week', async () => {
    const store = await loaded(repoWith());
    const result = await store.getState().add(newEntry(), day('2026-10-10'));
    expect(result.ok).toBe(true);
    expect(idsOf(store)).toContain('new');
  });

  it('leaves the week alone when the server refuses the meal', async () => {
    const store = await loaded(repoWith({ add: jest.fn(async () => offline()) }));
    const result = await store.getState().add(newEntry(), day('2026-10-10'));
    expect(result.ok).toBe(false);
    expect(idsOf(store)).toEqual(['a']);
  });

  it('drops an answer that lands after sign-out', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const store = await loaded(repoWith({ add: jest.fn(async () => { await gate; return ok(mealPlanEntryOf({ id: 'late' })); }) }));
    const pending = store.getState().add(newEntry(), day('2026-10-10'));
    store.getState().clear();
    release();
    await pending;
    expect(store.getState().weeks).toEqual({});
  });
});

describe('mealPlanStore.setServings', () => {
  it('shows the new servings at once and keeps the server answer', async () => {
    const update = jest.fn(async () => ok(mealPlanEntryOf({ id: 'a', servings: 5 })));
    const store = await loaded(repoWith({ update }));
    const pending = store.getState().setServings(mealPlanEntryOf({ id: 'a' }), servingsOf(5));
    expect(servingsIn(store, 'a')).toBe(5);
    await pending;
    expect(servingsIn(store, 'a')).toBe(5);
  });

  it('puts the old servings back when the server refuses', async () => {
    const store = await loaded(repoWith({ update: jest.fn(async () => offline()) }));
    const result = await store.getState().setServings(mealPlanEntryOf({ id: 'a' }), servingsOf(7));
    expect(result.ok).toBe(false);
    expect(servingsIn(store, 'a')).toBe(2);
  });

  it('lets only the latest tap decide when two taps overlap', async () => {
    const answers: ((v: unknown) => void)[] = [];
    const update = jest.fn(() => new Promise((resolve) => { answers.push(resolve); }));
    const store = await loaded(repoWith({ update: update as unknown as MealPlanRepositoryInterface['update'] }));
    const entry = mealPlanEntryOf({ id: 'a' });
    const first = store.getState().setServings(entry, servingsOf(3));
    const second = store.getState().setServings(entry, servingsOf(4));
    answers[1]?.(ok(mealPlanEntryOf({ id: 'a', servings: 4 })));
    await second;
    answers[0]?.(ok(mealPlanEntryOf({ id: 'a', servings: 3 })));
    await first;
    expect(servingsIn(store, 'a')).toBe(4);
  });
});

describe('mealPlanStore.move', () => {
  it('takes the meal out of its old week and into the new one', async () => {
    const moved = mealPlanEntryOf({ id: 'a', date: '2026-10-20' });
    const store = await loaded(repoWith({ update: jest.fn(async () => ok(moved)) }));
    await store.getState().load(day('2026-10-20'));
    const result = await store.getState().move(mealPlanEntryOf({ id: 'a' }), day('2026-10-20'), MealSlot.Dinner);
    expect(result.ok).toBe(true);
    expect(idsOf(store)).toEqual([]);
    expect(idsOf(store, '2026-10-19')).toContain('a');
  });

  it('keeps the meal where it was when the move is refused', async () => {
    const store = await loaded(repoWith({ update: jest.fn(async () => offline()) }));
    const result = await store.getState().move(mealPlanEntryOf({ id: 'a' }), day('2026-10-20'), MealSlot.Lunch);
    expect(result.ok).toBe(false);
    expect(idsOf(store)).toEqual(['a']);
  });
});

describe('mealPlanStore.setEaten', () => {
  it('shows the tick and keeps the diary entry the server answers with', async () => {
    const store = await loaded(repoWith());
    const result = await store.getState().setEaten(mealPlanEntryOf({ id: 'a' }), true, day('2026-10-13'));
    expect(result.ok).toBe(true);
    expect(isEatenIn(store, 'a')).toBe(true);
  });

  it('removes the tick when the server refuses', async () => {
    const store = await loaded(repoWith({ setEaten: jest.fn(async () => offline()) }));
    await store.getState().setEaten(mealPlanEntryOf({ id: 'a' }), true, day('2026-10-13'));
    expect(isEatenIn(store, 'a')).toBe(false);
  });

  it('refuses to tick a meal that is still ahead without calling the server', async () => {
    const repo = repoWith();
    const store = await loaded(repo);
    const result = await store.getState().setEaten(mealPlanEntryOf({ id: 'a' }), true, day('2026-10-01'));
    expect(result.ok).toBe(false);
    expect(repo.setEaten).not.toHaveBeenCalled();
    expect(isEatenIn(store, 'a')).toBe(false);
  });
});

describe('mealPlanStore.clearWeek', () => {
  it('empties the week at once and answers the meals it held for an undo', async () => {
    const store = await loaded(repoWith());
    const pending = store.getState().clearWeek(day(WEEK));
    expect(idsOf(store)).toEqual([]);
    const result = await pending;
    expect(result.ok && result.value.map((e) => e.id)).toEqual(['a']);
  });

  it('brings the meals back when the server refuses', async () => {
    const store = await loaded(repoWith({ clear: jest.fn(async () => offline()) }));
    const result = await store.getState().clearWeek(day(WEEK));
    expect(result.ok).toBe(false);
    expect(idsOf(store)).toEqual(['a']);
  });

  it('answers no meals for a week that was never loaded', async () => {
    const store = storeOn(repoWith());
    const result = await store.getState().clearWeek(day('2027-01-04'));
    expect(result.ok && result.value).toEqual([]);
  });
});

describe('mealPlanStore.restore and copyPreviousWeek', () => {
  it('undo plans the meals again and reloads their weeks', async () => {
    const repo = repoWith();
    const store = await loaded(repo);
    const result = await store.getState().restore([mealPlanEntryOf({ id: 'gone' })]);
    expect(result.ok).toBe(true);
    expect(repo.add).toHaveBeenCalledTimes(1);
    expect(repo.list).toHaveBeenCalledTimes(2);
  });

  it('undo stops at the first refusal and still reloads the week', async () => {
    const repo = repoWith({ add: jest.fn(async () => offline()) });
    const store = await loaded(repo);
    const result = await store.getState().restore([mealPlanEntryOf({ id: 'x' }), mealPlanEntryOf({ id: 'y' })]);
    expect(result.ok).toBe(false);
    expect(repo.add).toHaveBeenCalledTimes(1);
    expect(repo.list).toHaveBeenCalledTimes(2);
  });

  it('copies last week and reloads this one', async () => {
    const repo = repoWith();
    const store = await loaded(repo);
    const result = await store.getState().copyPreviousWeek(day(WEEK));
    expect(result.ok).toBe(true);
    expect(repo.list).toHaveBeenCalledTimes(2);
  });

  it('does not reload when copying last week fails', async () => {
    const repo = repoWith({ copyWeek: jest.fn(async () => offline()) });
    const store = await loaded(repo);
    const result = await store.getState().copyPreviousWeek(day(WEEK));
    expect(result.ok).toBe(false);
    expect(repo.list).toHaveBeenCalledTimes(1);
  });
});

describe('mealPlanStore.shoppingList and suggestWeek', () => {
  it('answers an empty shopping list for a week with no ingredients', async () => {
    const store = await loaded(repoWith());
    const result = await store.getState().shoppingList(day(WEEK));
    expect(result.ok && result.value.linesFor(4)).toEqual([]);
  });

  it('passes the repository refusal of a suggestion through without touching the weeks', async () => {
    const store = await loaded(repoWith({ suggestWeek: jest.fn(async () => offline()) }));
    const result = await store.getState().suggestWeek(day(WEEK), [MealSlot.Dinner], 1);
    expect(result.ok).toBe(false);
    expect(idsOf(store)).toEqual(['a']);
  });
});

describe('mealPlanStore: eaten ticks, clearing and recipe search', () => {
  const deferred = <T>() => {
    let settle: (value: T) => void = () => undefined;
    const promise = new Promise<T>((resolve) => { settle = resolve; });
    return { promise, settle };
  };

  it('puts the meal back as it was when the server refuses the tick', async () => {
    const repo = repoWith({ setEaten: jest.fn(async () => offline()) });
    const store = await loaded(repo);
    const entry = mealPlanEntryOf({ id: 'a' });

    const result = await store.getState().setEaten(entry, true, day(WEEK));

    expect(result.ok).toBe(false);
    expect(isEatenIn(store, 'a')).toBe(false);
  });

  it('leaves a newer tick on screen when an older one answers late', async () => {
    const slow = deferred<Result<ReturnType<typeof mealPlanEntryOf>, Failure>>();
    const repo = repoWith();
    (repo.setEaten as jest.Mock).mockReturnValueOnce(slow.promise).mockResolvedValueOnce(ok(mealPlanEntryOf({ id: 'a', eaten: false })));
    const store = await loaded(repo);
    const entry = mealPlanEntryOf({ id: 'a' });

    const older = store.getState().setEaten(entry, true, day(WEEK));
    await store.getState().setEaten(entry, false, day(WEEK));
    slow.settle(ok(mealPlanEntryOf({ id: 'a', eaten: true })));
    await older;

    expect(isEatenIn(store, 'a')).toBe(false);
  });

  it('does not write a tick answered after sign-out', async () => {
    const slow = deferred<Result<ReturnType<typeof mealPlanEntryOf>, Failure>>();
    const repo = repoWith({ setEaten: jest.fn(() => slow.promise) });
    const store = await loaded(repo);

    const pending = store.getState().setEaten(mealPlanEntryOf({ id: 'a' }), true, day(WEEK));
    store.getState().clear();
    slow.settle(ok(mealPlanEntryOf({ id: 'a', eaten: true })));
    await pending;

    expect(store.getState().weeks[WEEK]).toBeUndefined();
  });

  it('answers the failure of clearing a week that was never loaded without inventing a week', async () => {
    const store = storeOn(repoWith({ clear: jest.fn(async () => offline()) }));

    const result = await store.getState().clearWeek(day(WEEK));

    expect(result.ok).toBe(false);
  });

  it('answers the cleared entries as empty for a week that was never loaded', async () => {
    const store = storeOn(repoWith());

    const result = await store.getState().clearWeek(day(WEEK));

    expect(result.ok && result.value).toEqual([]);
  });

  it('does not restore a week that was refused after sign-out', async () => {
    const slow = deferred<Result<void, Failure>>();
    const store = await loaded(repoWith({ clear: jest.fn(() => slow.promise) }));

    const pending = store.getState().clearWeek(day(WEEK));
    store.getState().clear();
    slow.settle(offline());
    await pending;

    expect(store.getState().weeks[WEEK]).toBeUndefined();
  });

  it('searches the viewer\'s recipes for the picker and pages them on scroll', async () => {
    const catalog = fakeFoodCatalogRepository();
    catalog.searchRecipes.mockResolvedValue(ok(pageOf([hitOf('x')], 1, 30, 6)));
    const store = storeOn(repoWith(), async () => true, catalog);

    await store.getState().searchRecipes('menemen', 'mine');
    await store.getState().loadMoreRecipes();

    expect(catalog.searchRecipes).toHaveBeenCalledTimes(2);
    expect(catalog.searchRecipes.mock.calls[0]?.slice(0, 2)).toEqual(['menemen', 'mine']);
  });
});

describe('mealPlanStore.follow', () => {
  it("reads the shown week again for another person's change, but not over a write of the viewer's own", async () => {
    const list = jest.fn(async () => ok([mealPlanEntryOf({ id: 'a' })]));
    let answer: (r: Result<void, Failure>) => void = () => undefined;
    const remove = jest.fn(() => new Promise<Result<void, Failure>>((resolve) => (answer = resolve)));
    const store = await loaded(repoWith({ list, remove }));
    store.getState().showWeek(day(WEEK));
    await Promise.resolve();
    const removing = store.getState().remove(mealPlanEntryOf({ id: 'a' }));
    expect(await store.getState().follow()).toBe(false);
    list.mockResolvedValue(ok([mealPlanEntryOf({ id: 'b', addedBy: 'u2' })]));
    answer(ok(undefined));
    await removing;
    expect(await store.getState().follow()).toBe(true);
    expect(idsOf(store)).toEqual(['b']);
  });

  it('has nothing to follow before a week is loaded', async () => {
    expect(await storeOn(repoWith()).getState().follow()).toBe(false);
  });
});
