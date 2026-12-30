import type { RecipeCommentsState } from '@application/comments/list/recipe-comments-state';
import { FIRST_PAGE } from '@domain/common/first-page';
import { Numbers } from '@shared-kernel/core';

/** Returns the empty per-recipe comments state used before any load. */
export const defaultRecipeCommentsState = (): RecipeCommentsState => ({
  items: [],
  total: Numbers.zero,
  page: FIRST_PAGE,
  isLoading: false,
  isLoadingMore: false,
  isSubmitting: false,
  error: null,
});
