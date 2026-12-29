import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { HouseholdMember } from '@domain/households/household-member';
import { inviteCodeCharacters } from '@domain/households/invite-code-characters';
import type { HouseholdRepositoryInterface } from '@domain/households/household-repository-interface';

/** Who an invite leads to, before anything is shared. */
export class PreviewHouseholdInviteUseCase {
  constructor(private readonly repo: HouseholdRepositoryInterface) {}

  execute(code: string): Promise<Result<HouseholdMember[], Failure>> {
    return this.repo.previewInvite(inviteCodeCharacters(code));
  }
}
