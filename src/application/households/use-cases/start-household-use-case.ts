import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { HouseholdEntity } from '@domain/households/household-entity';
import type { HouseholdRepositoryInterface } from '@domain/households/household-repository-interface';

/** Starts a household with the viewer in it, ready to invite. */
export class StartHouseholdUseCase {
  constructor(private readonly repo: HouseholdRepositoryInterface) {}

  execute(): Promise<Result<HouseholdEntity | null, Failure>> {
    return this.repo.start();
  }
}
