import type { HouseholdError } from '@application/households/states/household-error';
import type { HouseholdIdle } from '@application/households/states/household-idle';
import type { HouseholdLoaded } from '@application/households/states/household-loaded';
import type { HouseholdLoading } from '@application/households/states/household-loading';

/** The viewer's household as the store holds it. A loaded one stays on screen while it is read again. */
export type HouseholdState = HouseholdIdle | HouseholdLoading | HouseholdLoaded | HouseholdError;
