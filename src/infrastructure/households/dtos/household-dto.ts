import type { HouseholdMemberDto } from '@infrastructure/households/dtos/household-member-dto';

// Keep in sync with recipely-backend's household DTO.
export interface HouseholdDto {
  id: string;
  members: HouseholdMemberDto[];
  maxMembers: number;
  invite: { code: string; expiresAt: string } | null;
}
