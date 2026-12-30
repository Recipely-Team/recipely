import type { Failure } from '@shared-kernel/core';
import type { StoreStatus } from '@application/store/store-status';

export interface OpenedRuleError {
  status: typeof StoreStatus.Error;
  id: string;
  failure: Failure;
}
