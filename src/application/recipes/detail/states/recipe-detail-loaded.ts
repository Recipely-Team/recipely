import type { StoreStatus } from '@application/store/store-status';
import type { RecipeEntity } from '@domain/recipes/recipe-entity';

/**
 * `fetchedAt` (epoch ms) dates `likedByMe`: when the server last said it. A screen
 * re-entered from the cache renders a like read BEFORE the user's last tap, and the
 * like overlay uses this to refuse being rewound by it. `put` keeps the cached age.
 */
export interface RecipeDetailLoaded {
  status: typeof StoreStatus.Loaded;
  recipe: RecipeEntity;
  likedByMe: boolean;
  /** The viewer's private note as the server last had it; `recipeNoteStore` knows of anything newer. */
  myNote?: string;
  fetchedAt: number;
}
