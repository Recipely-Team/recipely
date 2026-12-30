import { Failure, FailureCodes } from '@shared-kernel/core';

/**
 * Catch-all failure for unexpected errors that do not map to a more specific
 * failure subtype. The original `cause` is preserved for debugging but should
 * never be shown directly to the user.
 */
export class UnknownFailure extends Failure {
  constructor(
    message: string = 'Unknown error',
    cause?: unknown,
    messageKey?: string,
  ) {
    super(FailureCodes.unexpected, { message, cause, messageKey });
  }
}
