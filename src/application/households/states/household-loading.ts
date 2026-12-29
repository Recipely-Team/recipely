import type { StoreStatus } from '@application/store/store-status';

export interface HouseholdLoading {
  status: typeof StoreStatus.Loading;
}
