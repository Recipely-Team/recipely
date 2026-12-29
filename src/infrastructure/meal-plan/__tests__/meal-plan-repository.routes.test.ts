import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { MealSlot } from '@domain/diary/meal-slot';
import { Servings } from '@domain/diary/entry/servings';
import { withHttpVerbs } from '@infrastructure/network/http/__fixtures__/with-http-verbs';
import { MealPlanRepository } from '@infrastructure/meal-plan/meal-plan-repository';
import { toWeekSuggestion } from '@infrastructure/meal-plan/read/to-week-suggestion';
import { toUpdateMealPlanEntryRequest } from '@infrastructure/meal-plan/write/to-update-meal-plan-entry-request';

interface Call { method?: string; url?: string; params?: unknown; data?: unknown }

const day = (raw: string): CalendarDate => {
  const parsed = CalendarDate.create(raw);
  if (!parsed.ok) throw new Error(raw);
  return parsed.value;
};

const oneServing = (): Servings => {
  const parsed = Servings.create(1);
  if (!parsed.ok) throw new Error('servings');
  return parsed.value;
};

const answering = (answer: Result<unknown, unknown>) => {
  const calls: Call[] = [];
  const http = withHttpVerbs(jest.fn((config: Call) => { calls.push(config); return Promise.resolve(answer); }));
  return { repo: new MealPlanRepository(http), calls };
};

const ENTRY = {
  id: 'e1', date: '2026-10-13', meal: 'DINNER', position: 0, servings: 2, eaten: false, foodLogEntryId: null,
  recipe: { id: 'r1', name: 'Mercimek çorbası', imageUrl: null, caloriesPerServing: 240, servings: 4, totalTimeMinutes: 35 },
};

describe('MealPlanRepository routes', () => {
  it('reads the planned recipes of a range for the shopping list', async () => {
    const { repo, calls } = answering(ok({ recipes: [{ recipeId: 'r1', recipeName: 'Çorba', plannedServings: 2, recipeServings: 4, ingredients: ['2 su bardağı mercimek'] }] }));

    const result = await repo.ingredients(day('2026-10-12'), day('2026-10-18'));

    expect(calls[0]).toMatchObject({ method: 'GET', url: '/me/meal-plan/ingredients', params: { from: '2026-10-12', to: '2026-10-18' } });
    expect(result.ok && result.value[0]).toMatchObject({ recipeId: 'r1', plannedServings: 2, ingredients: ['2 su bardağı mercimek'] });
  });

  it('patches only the changed fields of a meal', async () => {
    const { repo, calls } = answering(ok(ENTRY));
    const servings = Servings.create(3);
    if (!servings.ok) throw new Error('servings');

    const result = await repo.update('e1', { servings: servings.value });

    expect(calls[0]).toMatchObject({ method: 'PATCH', url: '/me/meal-plan/entries/e1', data: { servings: 3 } });
    expect(result.ok).toBe(true);
  });

  it('removes a meal', async () => {
    const { repo, calls } = answering(ok(undefined));

    expect((await repo.remove('e1')).ok).toBe(true);
    expect(calls[0]).toMatchObject({ method: 'DELETE', url: '/me/meal-plan/entries/e1' });
  });

  it('clears a range with the range in the query', async () => {
    const { repo, calls } = answering(ok(undefined));

    expect((await repo.clear(day('2026-10-12'), day('2026-10-18'))).ok).toBe(true);
    expect(calls[0]).toMatchObject({ method: 'DELETE', url: '/me/meal-plan', params: { from: '2026-10-12', to: '2026-10-18' } });
  });

  it('copies a week and reports how many meals were copied and skipped', async () => {
    const { repo, calls } = answering(ok({ copied: 4, skipped: 1 }));

    const result = await repo.copyWeek(day('2026-10-05'), day('2026-10-12'));

    expect(result).toEqual({ ok: true, value: { copied: 4, skipped: 1 } });
    expect(calls[0]).toMatchObject({ method: 'POST', url: '/me/meal-plan/copy', data: { fromWeekStart: '2026-10-05', toWeekStart: '2026-10-12' } });
  });

  it('asks for a suggested week with the meals and seed in the query', async () => {
    const { repo, calls } = answering(ok({ weekStart: '2026-10-12', poolSize: 3, slots: [] }));

    const result = await repo.suggestWeek(day('2026-10-12'), [MealSlot.Dinner], 7);

    expect(calls[0]).toMatchObject({ method: 'GET', url: '/me/meal-plan/suggestion' });
    expect(JSON.stringify(calls[0]?.params)).toContain('7');
    expect(result.ok && result.value.poolSize).toBe(3);
  });

  it.each([
    ['list', (r: MealPlanRepository) => r.list(day('2026-10-12'), day('2026-10-18'))],
    ['ingredients', (r: MealPlanRepository) => r.ingredients(day('2026-10-12'), day('2026-10-18'))],
    ['add', (r: MealPlanRepository) => r.add({ date: day('2026-10-12'), meal: MealSlot.Lunch, recipeId: 'r', servings: oneServing() })],
    ['update', (r: MealPlanRepository) => r.update('e1', {})],
    ['remove', (r: MealPlanRepository) => r.remove('e1')],
    ['setEaten', (r: MealPlanRepository) => r.setEaten('e1', true)],
    ['clear', (r: MealPlanRepository) => r.clear(day('2026-10-12'), day('2026-10-18'))],
    ['copyWeek', (r: MealPlanRepository) => r.copyWeek(day('2026-10-05'), day('2026-10-12'))],
    ['suggestWeek', (r: MealPlanRepository) => r.suggestWeek(day('2026-10-12'), [MealSlot.Lunch], 1)],
  ])('%s passes the network failure through', async (_name, call) => {
    const { repo } = answering(fail(new NetworkFailure('offline')));

    const result = await call(repo);

    expect(!result.ok && result.failure).toBeInstanceOf(NetworkFailure);
  });
});

describe('toUpdateMealPlanEntryRequest', () => {
  it('sends only what changed, with the backend meal name', () => {
    expect(toUpdateMealPlanEntryRequest({ date: day('2026-10-14'), meal: MealSlot.Snacks, position: 2 })).toEqual({ date: '2026-10-14', meal: 'SNACK', position: 2 });
  });

  it('sends nothing for no change', () => {
    expect(toUpdateMealPlanEntryRequest({})).toEqual({});
  });
});

describe('toWeekSuggestion', () => {
  const recipe = { id: 'r1', name: 'Pilav', imageUrl: null, caloriesPerServing: 200, servings: 4, totalTimeMinutes: 20 };

  it('reads each slot with its pick and alternative', () => {
    const result = toWeekSuggestion({
      weekStart: '2026-10-12', poolSize: 2,
      slots: [{ date: '2026-10-13', meal: 'DINNER', pick: recipe, alternative: null }],
    });

    expect(result.ok && result.value.slots[0]).toMatchObject({ meal: MealSlot.Dinner, alternative: null });
    expect(result.ok && result.value.slots[0]?.pick?.name).toBe('Pilav');
  });

  it('skips a slot whose date or meal it cannot read', () => {
    const result = toWeekSuggestion({
      weekStart: '2026-10-12', poolSize: 0,
      slots: [{ date: 'x', meal: 'DINNER', pick: null, alternative: null }, { date: '2026-10-13', meal: 'BRUNCH', pick: null, alternative: null }],
    });

    expect(result.ok && result.value.slots).toEqual([]);
  });

  it('fails when the week start is not a date', () => {
    expect(toWeekSuggestion({ weekStart: 'nope', poolSize: 0, slots: [] }).ok).toBe(false);
  });
});
