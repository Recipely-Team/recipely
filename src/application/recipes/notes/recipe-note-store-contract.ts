import type { Failure } from '@shared-kernel/core';
import type { RecipeNoteEdit } from '@application/recipes/notes/recipe-note-edit';

export interface RecipeNoteStore {
  /** Notes changed in this session, by recipe id; the rest are on the recipes themselves (`myNote`). */
  edits: Readonly<Record<string, RecipeNoteEdit>>;
  /** `null` when it was saved. */
  save: (recipeId: string, text: string) => Promise<Failure | null>;
  /** `null` when it was deleted. */
  remove: (recipeId: string) => Promise<Failure | null>;
  clear: () => void;
}
