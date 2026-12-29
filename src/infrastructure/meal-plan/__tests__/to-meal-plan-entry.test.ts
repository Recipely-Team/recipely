import { toMealPlanEntry } from '@infrastructure/meal-plan/read/to-meal-plan-entry';
import type { MealPlanEntryDto } from '@infrastructure/meal-plan/dtos/meal-plan-entry-dto';

const entry = (overrides: Partial<MealPlanEntryDto> = {}): MealPlanEntryDto => ({
  id: 'p1', date: '2026-12-24', meal: 'DINNER', position: 0, servings: 2, eaten: false, foodLogEntryId: null,
  recipe: { id: 'r1', name: 'Menemen', imageUrl: null, caloriesPerServing: 300, servings: 2, totalTimeMinutes: 15 }, ...overrides,
});

describe('toMealPlanEntry', () => {
  it('maps a planned meal with its recipe', () => {
    const result = toMealPlanEntry(entry());

    expect(result.ok && [result.value.id, result.value.recipe.name, result.value.servings.value]).toEqual(['p1', 'Menemen', 2]);
  });

  it('keeps who planned it, and reads a server that does not say', () => {
    const named = toMealPlanEntry(entry({ addedBy: 'u2' }));
    const unnamed = toMealPlanEntry(entry());
    expect([named.ok && named.value.addedBy, unnamed.ok && unnamed.value.addedBy]).toEqual(['u2', null]);
  });

  it.each([
    ['an impossible date', { date: '2026-02-30' }],
    ['an unknown meal slot', { meal: 'BRUNCH' }],
    ['servings that are off the half-serving step', { servings: 1.3 }],
    ['zero servings', { servings: 0 }],
  ])('fails on %s, so the plan skips the entry instead of showing a wrong one', (_name, overrides) => {
    expect(toMealPlanEntry(entry(overrides)).ok).toBe(false);
  });
});
