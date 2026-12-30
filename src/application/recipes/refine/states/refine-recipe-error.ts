import type { Failure } from 'shared-kernel';
import type { StoreStatus } from '@application/store/store-status';

export interface RefineRecipeError {
  status: typeof StoreStatus.Error;
  failure: Failure;
}
