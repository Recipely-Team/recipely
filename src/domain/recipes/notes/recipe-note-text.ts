import { ValueConstants } from '@core/constants';
import { ValidationFailure } from '@core/failure';
import { DiagnosticMessage } from '@core/failure/diagnostic-message';
import type { Result } from '@core/result/result';
import { fail, ok } from '@core/result/result-helpers';
import { BaseValueObject } from '@core/value-object/base-value-object';

/** The words of a private note on a recipe: trimmed, never blank, at most `maxLength` characters (the server's limit). */
export class RecipeNoteText extends BaseValueObject<string> {
  static readonly maxLength = 1000;

  private constructor(text: string) {
    super(text);
  }

  static create(raw: string): Result<RecipeNoteText, ValidationFailure> {
    const text = raw.trim();
    if (text.length === ValueConstants.zero) return fail(new ValidationFailure(DiagnosticMessage.entity.recipeNote.required, 'text'));
    if (text.length > RecipeNoteText.maxLength) return fail(new ValidationFailure(DiagnosticMessage.entity.recipeNote.tooLong, 'text'));
    return ok(new RecipeNoteText(text));
  }
}
