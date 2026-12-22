/** GET `/me/collections` query: a page, and the recipe the Save to sheet is open for. */
export interface CollectionsQueryDto {
  page: number;
  pageSize: number;
  recipeId?: string;
}
