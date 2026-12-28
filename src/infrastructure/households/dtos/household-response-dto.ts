import type { HouseholdDto } from '@infrastructure/households/dtos/household-dto';

// What every `/me/household` route but the preview and the pulse answers.
export interface HouseholdResponseDto {
  household: HouseholdDto | null;
}
