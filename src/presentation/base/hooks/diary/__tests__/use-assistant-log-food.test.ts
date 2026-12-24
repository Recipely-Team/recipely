import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { LoggableFood } from '@domain/diary/entry/loggable-food';
import { RecipeFoodHit } from '@domain/diary/foods/search/recipe-food-hit';
import type { FoodSearchResults } from '@domain/diary/foods/search/food-search-results';
import { nutrientsOf } from '@domain/diary/__fixtures__/nutrients-of';
import { pageOf } from '@application/diary/foods/__fixtures__/food-fixtures';
import type { ApplicationStores } from '@application/di/application-stores';
import { DiaryArgError } from '@presentation/base/hooks/assistant/args/diary/diary-arg-error';
import { failureReason } from '@presentation/base/hooks/assistant/args/diary/failure-reason';
import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';
import { useAssistantLogFood } from '@presentation/base/hooks/diary/use-assistant-log-food';
import { pinClock } from '@core/__fixtures__/pin-clock';

const NOW = new Date(2026, 5, 15, 12);

beforeEach(() => {
  pinClock(NOW);
});

afterEach(() => {
  jest.useRealTimers();
});


const today = CalendarDate.of(2026, 6, 15);
const menemen = RecipeFoodHit.of({ id: 'r1', name: 'Menemen', imageUrl: null, perServing: nutrientsOf({ calories: 300 }), isDraft: false });
const results = (mine: RecipeFoodHit[] = []): FoodSearchResults => ({ query: 'x', saved: pageOf([]), mine: pageOf(mine), products: pageOf([]), recipes: pageOf([]) });
const OPEN_RECIPE = LoggableFood.of({ name: 'Mercimek Çorbası', perServing: nutrientsOf({ calories: 180 }), recipeId: 'r-open', imageUrl: null });

interface Options {
  signedIn?: boolean;
  openRecipeFood?: LoggableFood | null;
  found?: unknown;
  recent?: unknown;
  addEntry?: jest.Mock;
}

const mount = (options: Options = {}) => {
  const addEntry = options.addEntry ?? jest.fn(async () => ok(undefined));
  const diaryStore = createStore(() => ({ addEntry }));
  const searchFoods = { execute: jest.fn(async () => options.found ?? ok(results([menemen]))) };
  const listRecentFoods = { execute: jest.fn(async () => options.recent ?? ok({ items: [] })) };
  const onLogged = jest.fn();
  const handle = renderAssistantHook(
    () => useAssistantLogFood({ openRecipeFood: options.openRecipeFood ?? null, defaultDate: () => today, onLogged, signedIn: options.signedIn ?? true }),
    { diaryStore, searchFoods, listRecentFoods } as unknown as Partial<ApplicationStores>,
  );
  const log = (arg?: string) => act(async () => handle.registry.run(AssistantAction.LogFood, arg));
  return { ...handle, log, addEntry, searchFoods, onLogged };
};

describe('useAssistantLogFood', () => {
  it('will not log for a guest', async () => {
    const { log, addEntry } = mount({ signedIn: false });

    expect(await log('menemen')).toMatchObject({ ok: false, error: 'signed_out' });
    expect(addEntry).not.toHaveBeenCalled();
  });

  it('logs the food the user named to the default day and tells the screen which day', async () => {
    const { log, addEntry, onLogged } = mount();

    const result = await log('menemen');

    expect(result).toMatchObject({ ok: true, summary: expect.stringContaining('Menemen') });
    expect(addEntry).toHaveBeenCalledWith(expect.objectContaining({ name: 'Menemen' }));
    expect(onLogged).toHaveBeenCalledWith(today);
  });

  it('logs a number of servings on the named meal and day', async () => {
    const { log, addEntry, onLogged } = mount();

    await log(JSON.stringify({ name: 'menemen', meal: 'dinner', servings: 2, date: 'yesterday' }));

    expect(addEntry).toHaveBeenCalledWith(expect.objectContaining({ meal: 'dinner', servings: 2 }));
    expect(onLogged).toHaveBeenCalledWith(today.addDays(-1));
  });

  describe('what the user said does not parse', () => {
    it('refuses broken JSON', async () => {
      const { log, addEntry } = mount();

      expect(await log('{"name": ')).toMatchObject({ ok: false });
      expect(addEntry).not.toHaveBeenCalled();
    });

    it('refuses a day in the future or one that is not a date', async () => {
      const { log, addEntry } = mount();

      expect(await log(JSON.stringify({ name: 'menemen', date: today.addDays(2).value }))).toMatchObject({ ok: false, error: DiaryArgError.FutureDate });
      expect(await log(JSON.stringify({ name: 'menemen', date: 'someday' }))).toMatchObject({ ok: false, error: DiaryArgError.InvalidDate });
      expect(addEntry).not.toHaveBeenCalled();
    });

    it('refuses servings that are not a positive amount', async () => {
      const { log, addEntry } = mount();

      expect(await log(JSON.stringify({ name: 'menemen', servings: 0 }))).toMatchObject({ ok: false, error: DiaryArgError.InvalidServings });
      expect(await log(JSON.stringify({ name: 'menemen', servings: -1 }))).toMatchObject({ ok: false, error: DiaryArgError.InvalidServings });
      expect(addEntry).not.toHaveBeenCalled();
    });
  });

  describe('on a recipe page', () => {
    it('logs the open recipe when nothing was named', async () => {
      const { log, addEntry, searchFoods } = mount({ openRecipeFood: OPEN_RECIPE });

      const result = await log();

      expect(result).toMatchObject({ ok: true, summary: expect.stringContaining('Mercimek Çorbası') });
      expect(addEntry).toHaveBeenCalledWith(expect.objectContaining({ name: 'Mercimek Çorbası' }));
      expect(searchFoods.execute).not.toHaveBeenCalled();
    });

    it('logs the open recipe, without searching, when the user names it', async () => {
      const { log, searchFoods } = mount({ openRecipeFood: OPEN_RECIPE });

      await log('mercimek çorbası');

      expect(searchFoods.execute).not.toHaveBeenCalled();
    });

    it('searches when the user names a different food', async () => {
      const { log, searchFoods, addEntry } = mount({ openRecipeFood: OPEN_RECIPE });

      await log('menemen');

      expect(searchFoods.execute).toHaveBeenCalled();
      expect(addEntry).toHaveBeenCalledWith(expect.objectContaining({ name: 'Menemen' }));
    });
  });

  it('asks which food when none was named and no recipe is open', async () => {
    const { log, addEntry } = mount();

    expect(await log()).toMatchObject({ ok: false, error: DiaryArgError.MissingName });
    expect(addEntry).not.toHaveBeenCalled();
  });

  describe('a food that is not in the catalogue', () => {
    it('says it is unknown rather than inventing one', async () => {
      const { log, addEntry } = mount({ found: ok(results()) });

      expect(await log('ejderha eti')).toMatchObject({ ok: false, error: DiaryArgError.UnknownFood });
      expect(addEntry).not.toHaveBeenCalled();
    });

    it('reports why the search failed instead of calling the food unknown', async () => {
      const failure = new NetworkFailure('offline');
      const { log } = mount({ found: fail(failure) });

      expect(await log('ejderha eti')).toMatchObject({ ok: false, error: failureReason(failure) });
    });

    it('quick-adds it when the user gave its calories', async () => {
      const { log, addEntry } = mount({ found: ok(results()) });

      const result = await log(JSON.stringify({ name: 'ejderha eti', calories: 250, protein: 20 }));

      expect(result).toMatchObject({ ok: true, summary: expect.stringContaining('250 kcal') });
      expect(addEntry).toHaveBeenCalledWith(expect.objectContaining({ name: 'ejderha eti' }));
    });

    it('does not take a close name for an exact one when the user supplied their own numbers', async () => {
      const { log, addEntry } = mount({ found: ok(results([menemen])) });

      await log(JSON.stringify({ name: 'menem', calories: 100 }));

      expect(addEntry).toHaveBeenCalledWith(expect.objectContaining({ name: 'menem' }));
    });

    it('refuses calories that are not a valid amount, and still recovers when the search failed', async () => {
      const { log, addEntry } = mount({ found: fail(new NetworkFailure('offline')) });

      const result = await log(JSON.stringify({ name: 'ejderha eti', calories: -5 }));

      expect(result).toMatchObject({ ok: false });
      expect(addEntry).not.toHaveBeenCalled();
    });

    it('refuses a quick add with a blank name', async () => {
      const { log, addEntry } = mount({ found: ok(results()) });

      const result = await log(JSON.stringify({ name: '   ', calories: 100 }));

      expect(result).toMatchObject({ ok: false });
      expect(addEntry).not.toHaveBeenCalled();
    });
  });

  it('still finds the food when the recent foods could not be read', async () => {
    const { log, addEntry } = mount({ recent: fail(new NetworkFailure('offline')) });

    await log('menemen');

    expect(addEntry).toHaveBeenCalledWith(expect.objectContaining({ name: 'Menemen' }));
  });

  it('reports why the diary could not take the entry, and does not move the strip', async () => {
    const failure = new NetworkFailure('offline');
    const { log, onLogged } = mount({ addEntry: jest.fn(async () => fail(failure)) });

    expect(await log('menemen')).toMatchObject({ ok: false, error: failureReason(failure) });
    expect(onLogged).not.toHaveBeenCalled();
  });
});
