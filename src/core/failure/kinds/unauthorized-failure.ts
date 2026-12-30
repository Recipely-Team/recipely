import { Failure, FailureCodes } from '@shared-kernel/core';

/**
 * Failure produced when the caller lacks valid credentials or the server
 * returns a 401 / 403 response. The inherited `messageKey` (e.g.
 * `errors.unauthorized.invalid_token`) says why, when the server provides it.
 */
export class UnauthorizedFailure extends Failure {
  constructor(
    message: string = 'Unauthorized',
    messageKey?: string,
  ) {
    super(FailureCodes.unauthorized, { message, messageKey });
  }
}
