import type { Failure } from '@shared-kernel/core';
import type { PagedList } from '@application/store/paging/paged-list';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';

/** What `useListSearch` hands a screen. */
export interface UseListSearchResult {
  text: string;
  onChangeText: (text: string) => void;
  onClear: () => void;
  /** The trimmed text: what the empty state quotes. */
  term: string;
  /** Something is typed, so the screen shows `results` instead of its own list. */
  isSearching: boolean;
  results: PagedList<RecipeSummaryEntity>;
  onLoadMore: () => void;
  refresh: () => Promise<Failure | null>;
  drop: (recipeId: string) => void;
}
