import { type Failure, ok, type Result } from '@shared-kernel/core';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import type { RecipeListItemDto } from '@infrastructure/recipes/dtos/recipe-list-item-dto';
import { readableItems } from '@infrastructure/network/paging/readable-items';
import { toRecipeSummary } from '@infrastructure/recipes/recipe-mapper';

/**
 * Maps a page of lean recipe list DTOs to domain `RecipeSummaryEntity` values,
 * skipping any row that cannot be read.
 *
 * @remarks
 * - **One odd row must not empty a list.** This used to stop at the first
 *   unreadable row, so a single recipe with a blank name failed the whole page:
 *   Saved, Liked, Created, the feed, a profile or a creator page went blank and
 *   its tab badge vanished, while `toPage` promised the opposite.
 * - The page's `total` still comes from the server; a skipped row is a data
 *   problem to fix there, not a reason to hide the other rows.
 */
export const mapRecipeSummaries = (items: RecipeListItemDto[]): Result<RecipeSummaryEntity[], Failure> =>
  ok(readableItems(items, toRecipeSummary));
