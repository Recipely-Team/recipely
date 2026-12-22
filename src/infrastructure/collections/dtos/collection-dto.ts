/** One collection on the wire (`/me/collections`). `hasRecipe` comes only when the list was asked about a recipe. */
export interface CollectionDto {
  id: string;
  name: string;
  recipeCount: number;
  covers: string[];
  createdAt: string;
  hasRecipe?: boolean;
}
