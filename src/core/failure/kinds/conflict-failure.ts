import { Failure, FailureCodes } from '@shared-kernel/core';

/**
 * Failure produced when the request conflicts with the current server state
 * (HTTP 409) — e.g. an email already registered, or a draft edited elsewhere.
 * The optional `field` names the offending input so the UI can highlight it;
 * the inherited `messageKey` (e.g. `errors.conflict.email_exists`) says which
 * conflict it is.
 */
export class ConflictFailure extends Failure {
  constructor(
    message: string = 'Conflict',
    field?: string,
    messageKey?: string,
  ) {
    super(FailureCodes.conflict, { message, field, messageKey });
  }
}
