import { CharConstants } from '@core/constants';
import type { HouseholdMember } from '@domain/households/household-member';
import type { HouseholdMemberDto } from '@infrastructure/households/dtos/household-member-dto';

export const toHouseholdMember = (dto: HouseholdMemberDto): HouseholdMember => ({
  userId: dto.userId ?? CharConstants.empty,
  displayName: dto.displayName,
  photoUrl: dto.photoUrl,
});
