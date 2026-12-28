import { createStore, type StoreApi } from 'zustand/vanilla';
import type { SaveRecipeNoteUseCase } from '@application/recipes/notes/save-recipe-note-use-case';
import type { DeleteRecipeNoteUseCase } from '@application/recipes/notes/delete-recipe-note-use-case';
import type { RecipeNoteStore } from '@application/recipes/notes/recipe-note-store-contract';
import { RequestEpoch } from '@application/store/request-epoch';

interface RecipeNoteStoreDeps {
  saveNote: SaveRecipeNoteUseCase;
  deleteNote: DeleteRecipeNoteUseCase;
}

/**
 * The viewer's private notes changed in this session.
 *
 * @remarks
 * - **Beside the recipe, not inside it**: the detail store's copy is the server's, and a note is
 *   only this viewer's.
 * - **An answer that lands after a sign-out is dropped**, so one account's note never shows to the next.
 */
export const configureRecipeNoteStore = (deps: RecipeNoteStoreDeps): StoreApi<RecipeNoteStore> => {
  const session = new RequestEpoch();
  return createStore<RecipeNoteStore>((set, get) => {
    const record = (recipeId: string, text: string | null): void => set({ edits: { ...get().edits, [recipeId]: { text, at: Date.now() } } });
    return {
      edits: {},
      save: async (recipeId, text) => {
        const isCurrent = session.current();
        const saved = await deps.saveNote.execute(recipeId, text);
        if (!saved.ok) return saved.failure;
        if (isCurrent()) record(recipeId, saved.value);
        return null;
      },
      remove: async (recipeId) => {
        const isCurrent = session.current();
        const removed = await deps.deleteNote.execute(recipeId);
        if (!removed.ok) return removed.failure;
        if (isCurrent()) record(recipeId, null);
        return null;
      },
      clear: () => {
        session.invalidate();
        set({ edits: {} });
      },
    };
  });
};
