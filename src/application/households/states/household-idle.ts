import type { StoreStatus } from '@application/store/store-status';

export interface HouseholdIdle {
  status: typeof StoreStatus.Idle;
}
