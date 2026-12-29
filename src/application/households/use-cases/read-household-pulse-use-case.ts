import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { HouseholdPulse } from '@domain/households/household-pulse';
import type { HouseholdRepositoryInterface } from '@domain/households/household-repository-interface';

/** Whether the shared list or plan moved, for one small request. */
export class ReadHouseholdPulseUseCase {
  constructor(private readonly repo: HouseholdRepositoryInterface) {}

  execute(): Promise<Result<HouseholdPulse, Failure>> {
    return this.repo.pulse();
  }
}
