import type { Failure, Result } from '@shared-kernel/core';
import type { HouseholdEntity } from '@domain/households/household-entity';
import type { HouseholdRepositoryInterface } from '@domain/households/household-repository-interface';

/** Leaves the household; what the viewer added goes with them. */
export class LeaveHouseholdUseCase {
  constructor(private readonly repo: HouseholdRepositoryInterface) {}

  execute(): Promise<Result<HouseholdEntity | null, Failure>> {
    return this.repo.leave();
  }
}
