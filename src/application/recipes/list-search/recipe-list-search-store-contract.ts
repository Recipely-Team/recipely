import type { Failure } from '@shared-kernel/core';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import type { PagedList } from '@application/store/paging/paged-list';

export interface RecipeListSearchStore {
  /** The matches, paged; `Idle` while nothing is being searched. */
  results: PagedList<RecipeSummaryEntity>;
  /** The list `results` came from, or `null` while nothing is searched. */
  listId: string | null;
  /** What `results` answers. */
  term: string;
  /** Searches one of the viewer's lists; the same search again keeps its rows. The newest search wins. */
  search: (listId: string, term: string) => Promise<void>;
  loadMore: () => Promise<void>;
  /** The same search again, keeping the rows on screen. */
  refresh: () => Promise<Failure | null>;
  /** Takes a row out: unsaved, or deleted. */
  drop: (recipeId: string) => void;
  clear: () => void;
}
