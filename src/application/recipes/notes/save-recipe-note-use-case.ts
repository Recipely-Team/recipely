import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import { RecipeNoteText } from '@domain/recipes/notes/recipe-note-text';
import type { RecipeRepositoryInterface } from '@domain/recipes/recipe-repository-interface';

/** Writes the signed-in user's private note on a recipe, replacing the one before. */
export class SaveRecipeNoteUseCase {
  constructor(private readonly repo: RecipeRepositoryInterface) {}

  async execute(recipeId: string, text: string): Promise<Result<string, Failure>> {
    const note = RecipeNoteText.create(text);
    if (!note.ok) return note;
    const saved = await this.repo.saveRecipeNote(recipeId, note.value);
    return saved.ok ? { ok: true, value: note.value.value } : saved;
  }
}
