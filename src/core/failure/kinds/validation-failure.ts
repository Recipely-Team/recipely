import { Chars, Failure, FailureCodes, Numbers } from '@shared-kernel/core';
import type { ValidationFieldError } from '@core/failure/validation-field-error';

/**
 * Failure produced when user-supplied input does not pass domain or API
 * validation rules. The optional `field` names the offending input so the UI
 * can highlight the correct form control.
 *
 * The backend joins every failing field into one string on `message`, using
 * the format `"field1: msg1; field2: msg2"` (semicolon-space separated
 * segments, each `path: message` or just `message` when there is no path).
 * `field` only ever holds the first offending field for backward
 * compatibility; use `fieldErrors` to recover the full per-field breakdown.
 *
 * The widest subtype: the backend maps both `validation` (400) and
 * `unprocessable` (422) onto it, so `code` alone cannot say what went wrong.
 * The inherited `messageKey` disambiguates — e.g. `errors.validation.prompt_required`
 * vs. `errors.ai.prompt_rejected` vs. `errors.ai.invalid_response`.
 */
export class ValidationFailure extends Failure {
  constructor(
    message: string,
    field?: string,
    messageKey?: string,
  ) {
    super(FailureCodes.validation, { message, field, messageKey });
  }

  /** Splits `message` back into one entry per field: `'; '` between fields, `': '` between a field and its text. */
  fieldErrors(): ValidationFieldError[] {
    return this.message.split(Chars.semicolonSpace).map((segment) => {
      const separatorIndex = segment.indexOf(Chars.colonSpace);
      if (separatorIndex === Numbers.minusOne) {
        return { message: segment };
      }
      return {
        field: segment.slice(Numbers.zero, separatorIndex),
        message: segment.slice(separatorIndex + Numbers.two),
      };
    });
  }
}
