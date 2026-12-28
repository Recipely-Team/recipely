import { StoreStatus } from '@application/store/store-status';
import type { HouseholdState } from '@application/households/household-state';
import type { HouseholdEntity } from '@domain/households/household-entity';

/** The household when one is loaded; null while loading, after a failure and for somebody in none. */
export const householdOf = (state: HouseholdState): HouseholdEntity | null => (state.status === StoreStatus.Loaded ? state.household : null);
