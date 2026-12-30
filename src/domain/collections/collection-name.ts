import { Chars, fail, Numbers, ok, type Result, ValueObject } from '@shared-kernel/core';
import { ValidationFailure } from '@core/failure';
import { DiagnosticMessage } from '@core/failure/diagnostic-message';
import { CollectionLimits } from '@domain/collections/collection-limits';

const RUNS_OF_SPACE = /\s+/gu;

/**
 * A collection's name, cleaned the way the server cleans it.
 *
 * @remarks
 * - **Trimmed, inner spaces folded, 1–40 characters.** Uniqueness (ignoring case) is the server's call.
 */
export class CollectionName extends ValueObject<string> {
  private constructor(name: string) {
    super(name);
  }

  static create(raw: string): Result<CollectionName, ValidationFailure> {
    const name = raw.trim().replace(RUNS_OF_SPACE, Chars.space);
    if (name.length === Numbers.zero) return fail(new ValidationFailure(DiagnosticMessage.entity.collection.nameRequired, 'name'));
    if (name.length > CollectionLimits.nameMaxLength) return fail(new ValidationFailure(DiagnosticMessage.entity.collection.nameTooLong, 'name'));
    return ok(new CollectionName(name));
  }
}
