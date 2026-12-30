import { Failure, FailureCodes } from '@shared-kernel/core';

/**
 * Failure produced when a requested resource does not exist on the server
 * (HTTP 404 equivalent).
 */
export class NotFoundFailure extends Failure {
  constructor(
    message: string = 'Not found',
    messageKey?: string,
  ) {
    super(FailureCodes.notFound, { message, messageKey });
  }
}
