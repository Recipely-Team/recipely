import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { HouseholdEntity } from '@domain/households/household-entity';
import type { HouseholdRepositoryInterface } from '@domain/households/household-repository-interface';

/** The viewer's household; `null` when they are in none. */
export class LoadHouseholdUseCase {
  constructor(private readonly repo: HouseholdRepositoryInterface) {}

  execute(): Promise<Result<HouseholdEntity | null, Failure>> {
    return this.repo.get();
  }
}
