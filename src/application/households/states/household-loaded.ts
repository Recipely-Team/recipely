import type { StoreStatus } from '@application/store/store-status';
import type { HouseholdEntity } from '@domain/households/household-entity';

export interface HouseholdLoaded {
  status: typeof StoreStatus.Loaded;
  /** Null for somebody in no household. */
  household: HouseholdEntity | null;
}
