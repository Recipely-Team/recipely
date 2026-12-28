import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { HouseholdEntity } from '@domain/households/household-entity';
import type { HouseholdMember } from '@domain/households/household-member';
import type { HouseholdPulse } from '@domain/households/household-pulse';

/** The viewer's household (`/me/household`). Every change answers it as it now is; `null` is "in none". */
export interface HouseholdRepositoryInterface {
  get(): Promise<Result<HouseholdEntity | null, Failure>>;
  start(): Promise<Result<HouseholdEntity | null, Failure>>;
  /** A new code; the old one stops working. */
  renewInvite(): Promise<Result<HouseholdEntity | null, Failure>>;
  /** Who a code leads to, the starter first. Shares nothing. */
  previewInvite(code: string): Promise<Result<HouseholdMember[], Failure>>;
  join(code: string): Promise<Result<HouseholdEntity | null, Failure>>;
  leave(): Promise<Result<HouseholdEntity | null, Failure>>;
  removeMember(userId: string): Promise<Result<HouseholdEntity | null, Failure>>;
  pulse(): Promise<Result<HouseholdPulse, Failure>>;
}
