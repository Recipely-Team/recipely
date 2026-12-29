import { FridgeDiet } from '@domain/fridge/ideas/fridge-diet';
import { DEFAULT_FRIDGE_FILTERS } from '@presentation/app/fridge/model/filters/default-fridge-filters';
import { hasActiveFilters } from '@presentation/app/fridge/model/filters/has-active-filters';

describe('hasActiveFilters', () => {
  it('is false for the defaults', () => {
    expect(hasActiveFilters(DEFAULT_FRIDGE_FILTERS)).toBe(false);
  });

  it('ignores the servings, which "Clear filters" keeps', () => {
    expect(hasActiveFilters({ ...DEFAULT_FRIDGE_FILTERS, servings: 6 })).toBe(false);
  });

  it('is true when a time cap is set', () => {
    expect(hasActiveFilters({ ...DEFAULT_FRIDGE_FILTERS, maxMinutes: 30 as never })).toBe(true);
  });

  it('is true when a diet is chosen', () => {
    expect(hasActiveFilters({ ...DEFAULT_FRIDGE_FILTERS, diet: FridgeDiet.Vegan })).toBe(true);
  });
});
