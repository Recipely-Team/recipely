export interface CollectionEntityProps {
  id: string;
  name: string;
  /** Recipes in it the viewer can still open. */
  recipeCount: number;
  /** Up to four recipe photos, newest added first. */
  covers: readonly string[];
  createdAt: Date;
}
