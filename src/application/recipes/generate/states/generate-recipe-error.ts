import type { Failure } from '@shared-kernel/core';
import type { StoreStatus } from '@application/store/store-status';

export interface GenerateRecipeError {
  status: typeof StoreStatus.Error;
  failure: Failure;
}
