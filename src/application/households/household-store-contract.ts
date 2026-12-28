import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { HouseholdState } from '@application/households/household-state';
import type { SharedThingType } from '@application/households/shared-thing';
import type { HouseholdMember } from '@domain/households/household-member';

export interface HouseholdStore {
  state: HouseholdState;
  /** Reads it again; a loaded one stays when that fails. */
  load: () => Promise<void>;
  /** `null` when it worked, here and below. */
  start: () => Promise<Failure | null>;
  renewInvite: () => Promise<Failure | null>;
  /** Who a code leads to. Shares nothing. */
  previewInvite: (code: string) => Promise<Result<HouseholdMember[], Failure>>;
  join: (code: string) => Promise<Failure | null>;
  leave: () => Promise<Failure | null>;
  removeMember: (userId: string) => Promise<Failure | null>;
  /** One beat while a shared list or plan is on screen: reads it again when somebody changed it. */
  follow: (thing: SharedThingType) => Promise<void>;
  clear: () => void;
}
