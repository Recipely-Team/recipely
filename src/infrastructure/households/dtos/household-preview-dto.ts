import type { HouseholdMemberDto } from '@infrastructure/households/dtos/household-member-dto';

// `GET /me/household/invites/:code`.
export interface HouseholdPreviewDto {
  members: HouseholdMemberDto[];
}
