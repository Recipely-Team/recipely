import type { Failure } from '@shared-kernel/core';
import type { StoreStatus } from '@application/store/store-status';

export interface FoodDetailError {
  status: typeof StoreStatus.Error;
  key: string;
  failure: Failure;
}
