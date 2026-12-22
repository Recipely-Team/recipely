import { CharConstants, ValueConstants } from '@core/constants';
import { ValidationFailure } from '@core/failure';
import { DiagnosticMessage } from '@core/failure/diagnostic-message';
import type { Result } from '@core/result/result';
import { fail, ok } from '@core/result/result-helpers';
import { BaseValueObject } from '@core/value-object/base-value-object';
import { CollectionLimits } from '@domain/collections/collection-limits';

const RUNS_OF_SPACE = /\s+/gu;

/**
 * A collection's name, cleaned the way the server cleans it.
 *
 * @remarks
 * - **Trimmed, inner spaces folded, 1–40 characters.** Uniqueness (ignoring case) is the server's call.
 */
export class CollectionName extends BaseValueObject<string> {
  private constructor(name: string) {
    super(name);
  }

  static create(raw: string): Result<CollectionName, ValidationFailure> {
    const name = raw.trim().replace(RUNS_OF_SPACE, CharConstants.space);
    if (name.length === ValueConstants.zero) return fail(new ValidationFailure(DiagnosticMessage.entity.collection.nameRequired, 'name'));
    if (name.length > CollectionLimits.nameMaxLength) return fail(new ValidationFailure(DiagnosticMessage.entity.collection.nameTooLong, 'name'));
    return ok(new CollectionName(name));
  }
}
