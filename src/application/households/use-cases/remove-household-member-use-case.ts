import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { HouseholdEntity } from '@domain/households/household-entity';
import type { HouseholdRepositoryInterface } from '@domain/households/household-repository-interface';

/** Takes somebody out of the household; the invite code changes with it. */
export class RemoveHouseholdMemberUseCase {
  constructor(private readonly repo: HouseholdRepositoryInterface) {}

  execute(userId: string): Promise<Result<HouseholdEntity | null, Failure>> {
    return this.repo.removeMember(userId);
  }
}
