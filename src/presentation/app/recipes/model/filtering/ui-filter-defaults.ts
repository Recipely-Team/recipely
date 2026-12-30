import type { UiFilters } from '@presentation/app/recipes/model/filtering/ui-filters';
import { Numbers } from '@shared-kernel/core';

/** An empty {@link UiFilters} selection (nothing applied). */
export const emptyFilters: UiFilters = {
  cuisines: [],
  categories: [],
  difficulties: [],
  maxTime: Numbers.zero,
};

/** Max total-time chip options (minutes); `0` means "any". */
export const TIME_OPTIONS: readonly number[] = [Numbers.zero, 15, 30, 45, 60, 90];
