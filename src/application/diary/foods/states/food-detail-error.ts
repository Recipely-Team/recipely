import type { Failure } from 'shared-kernel';
import type { StoreStatus } from '@application/store/store-status';

export interface FoodDetailError {
  status: typeof StoreStatus.Error;
  key: string;
  failure: Failure;
}
