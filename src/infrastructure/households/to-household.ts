import type { ValidationFailure } from '@core/failure';
import type { Mapper } from '@core/mapper/mapper';
import { ok } from '@core/result/result-helpers';
import { HouseholdEntity } from '@domain/households/household-entity';
import type { HouseholdResponseDto } from '@infrastructure/households/dtos/household-response-dto';
import { toHouseholdMember } from '@infrastructure/households/to-household-member';

/** `{ household }` → `HouseholdEntity`, or `null` for somebody in none. */
export const toHousehold: Mapper<HouseholdResponseDto, HouseholdEntity | null, ValidationFailure> = ({ household }) =>
  household === null
    ? ok(null)
    : HouseholdEntity.create({
        id: household.id,
        members: household.members.map(toHouseholdMember),
        maxMembers: household.maxMembers,
        invite: household.invite === null ? null : { code: household.invite.code, expiresAt: new Date(household.invite.expiresAt) },
      });
