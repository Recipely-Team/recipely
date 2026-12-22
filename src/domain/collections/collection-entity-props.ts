import type { CollectionName } from '@domain/collections/collection-name';

export interface CollectionEntityProps {
  id: string;
  /** Cleaned the way the server cleans it; the value object carries the rule. */
  name: CollectionName;
  /** Recipes in it the viewer can still open. */
  recipeCount: number;
  /** Up to four recipe photos, newest added first. */
  covers: readonly string[];
  createdAt: Date;
}
