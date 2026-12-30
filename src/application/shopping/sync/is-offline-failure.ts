import { type Failure, FailureCodes } from '@shared-kernel/core';

/**
 * The API was never reached — the request timed out or the connection dropped — so the change
 * may not have happened and is worth sending again later. Anything the API answered (a 4xx, a
 * 5xx) is its decision, not a reason to queue.
 */
export const isOfflineFailure = (failure: Failure): boolean =>
  failure.code === FailureCodes.network || failure.code === FailureCodes.timeout;
