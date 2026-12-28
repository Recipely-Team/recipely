import type { StoreApi } from 'zustand/vanilla';
import { FakeRecipeRepository } from '@application/__fixtures__/fake-recipe-repository';
import { DeleteRecipeNoteUseCase } from '@application/recipes/notes/delete-recipe-note-use-case';
import { configureRecipeNoteStore } from '@application/recipes/notes/recipe-note-store';
import type { RecipeNoteStore } from '@application/recipes/notes/recipe-note-store-contract';
import { SaveRecipeNoteUseCase } from '@application/recipes/notes/save-recipe-note-use-case';

/** The real private-note store over a repository double. */
export const recipeNoteStoreOf = (repo: FakeRecipeRepository = new FakeRecipeRepository()): StoreApi<RecipeNoteStore> =>
  configureRecipeNoteStore({ saveNote: new SaveRecipeNoteUseCase(repo), deleteNote: new DeleteRecipeNoteUseCase(repo) });
