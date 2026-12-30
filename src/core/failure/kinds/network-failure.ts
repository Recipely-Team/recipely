import { Failure, FailureCodes } from '@shared-kernel/core';

/**
 * Failure produced when a network request cannot be completed due to
 * connectivity issues, timeouts, or DNS errors.
 *
 * Transport-level: there is no server response, hence no error envelope, hence
 * the inherited `messageKey` is always `undefined` — it takes no key argument
 * by design.
 */
export class NetworkFailure extends Failure {
  constructor(
    message: string = 'Network error',
  ) {
    super(FailureCodes.network, { message });
  }
}
