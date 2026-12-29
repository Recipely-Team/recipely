import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { HouseholdEntity } from '@domain/households/household-entity';
import type { HouseholdRepositoryInterface } from '@domain/households/household-repository-interface';

/** Makes a new invite code; the old one stops working. */
export class RenewHouseholdInviteUseCase {
  constructor(private readonly repo: HouseholdRepositoryInterface) {}

  execute(): Promise<Result<HouseholdEntity | null, Failure>> {
    return this.repo.renewInvite();
  }
}
