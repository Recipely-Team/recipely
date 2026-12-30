import type { Failure } from 'shared-kernel';
import type { StoreStatus } from '@application/store/store-status';

export interface InstagramConnectionError {
  status: typeof StoreStatus.Error;
  failure: Failure;
}
