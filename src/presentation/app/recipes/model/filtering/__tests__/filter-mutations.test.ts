import { Difficulty } from '@domain/recipes/difficulty';
import { ALL_CUISINES_KEY } from '@presentation/app/recipes/model/filtering/cuisine-filter';
import {
  countActiveFilters, removeCategory, removeDifficulty, removeMaxTime, setDifficultyQuick, setMaxTime, toggleCategory,
  toggleCuisine, toggleCuisineQuick, toggleDifficulty,
} from '@presentation/app/recipes/model/filtering/filter-mutations';
import type { UiFilters } from '@presentation/app/recipes/model/filtering/ui-filters';

const none: UiFilters = { cuisines: [], categories: [], difficulties: [], maxTime: 0 };

describe('filter mutations', () => {
  it.each([
    ['cuisine', toggleCuisine, 'cuisines', 'ITALIAN'],
    ['category', toggleCategory, 'categories', 'DINNER'],
    ['difficulty', toggleDifficulty, 'difficulties', Difficulty.Hard],
  ] as const)('toggles a %s on, then off, leaving the others alone', (_name, toggle, key, value) => {
    const on = (toggle as (f: UiFilters, v: string) => UiFilters)({ ...none, maxTime: 30 }, value);
    const off = (toggle as (f: UiFilters, v: string) => UiFilters)(on, value);

    expect(on[key]).toEqual([value]);
    expect(off[key]).toEqual([]);
    expect(off.maxTime).toBe(30);
  });

  it('removes one category or difficulty without touching the rest', () => {
    const f: UiFilters = { cuisines: ['A'], categories: ['X', 'Y'], difficulties: [Difficulty.Easy, Difficulty.Hard], maxTime: 20 };

    expect(removeCategory(f, 'X').categories).toEqual(['Y']);
    expect(removeDifficulty(f, Difficulty.Easy).difficulties).toEqual([Difficulty.Hard]);
  });

  it('sets and removes the time limit', () => {
    expect(setMaxTime(none, 45).maxTime).toBe(45);
    expect(removeMaxTime({ ...none, maxTime: 45 }).maxTime).toBe(0);
  });

  it('quick cuisine toggles one, removes it again, and "all" clears every cuisine', () => {
    const one = toggleCuisineQuick(none, 'ITALIAN');
    expect(one.cuisines).toEqual(['ITALIAN']);
    expect(toggleCuisineQuick(one, 'ITALIAN').cuisines).toEqual([]);
    expect(toggleCuisineQuick({ ...none, cuisines: ['A', 'B'] }, ALL_CUISINES_KEY).cuisines).toEqual([]);
  });

  it('quick difficulty keeps exactly one, or none', () => {
    expect(setDifficultyQuick(none, Difficulty.Medium).difficulties).toEqual([Difficulty.Medium]);
    expect(setDifficultyQuick({ ...none, difficulties: [Difficulty.Easy] }, null).difficulties).toEqual([]);
  });

  it('counts every chosen value and one for a time limit', () => {
    expect(countActiveFilters(none)).toBe(0);
    expect(countActiveFilters({ cuisines: ['A', 'B'], categories: ['X'], difficulties: [Difficulty.Easy], maxTime: 30 })).toBe(5);
  });
});
