import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { HouseholdEntity } from '@domain/households/household-entity';
import { inviteCodeCharacters } from '@domain/households/invite-code-characters';
import type { HouseholdRepositoryInterface } from '@domain/households/household-repository-interface';

/** Joins the household of an invite code, typed with or without its dash. */
export class JoinHouseholdUseCase {
  constructor(private readonly repo: HouseholdRepositoryInterface) {}

  execute(code: string): Promise<Result<HouseholdEntity | null, Failure>> {
    return this.repo.join(inviteCodeCharacters(code));
  }
}
