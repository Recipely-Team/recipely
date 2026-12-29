import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import { ok } from '@core/result/result-helpers';
import type { HouseholdEntity } from '@domain/households/household-entity';
import type { HouseholdMember } from '@domain/households/household-member';
import type { HouseholdPulse } from '@domain/households/household-pulse';
import type { HouseholdRepositoryInterface } from '@domain/households/household-repository-interface';
import { ApiRoutes } from '@infrastructure/constants/api/api-routes';
import type { HouseholdPreviewDto } from '@infrastructure/households/dtos/household-preview-dto';
import type { HouseholdResponseDto } from '@infrastructure/households/dtos/household-response-dto';
import type { JoinHouseholdRequestDto } from '@infrastructure/households/dtos/join-household-request-dto';
import { toHousehold } from '@infrastructure/households/to-household';
import { toHouseholdMember } from '@infrastructure/households/to-household-member';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';

type Answer = Promise<Result<HouseholdEntity | null, Failure>>;

/** Implements `HouseholdRepositoryInterface` against `/me/household`. */
export class HouseholdRepository implements HouseholdRepositoryInterface {
  constructor(private readonly http: AxiosHttpClient) {}

  get(): Answer {
    return this.read(this.http.get<HouseholdResponseDto>(ApiRoutes.household.root));
  }

  start(): Answer {
    return this.read(this.http.post<HouseholdResponseDto>(ApiRoutes.household.root));
  }

  renewInvite(): Answer {
    return this.read(this.http.post<HouseholdResponseDto>(ApiRoutes.household.invite));
  }

  async previewInvite(code: string): Promise<Result<HouseholdMember[], Failure>> {
    const result = await this.http.get<HouseholdPreviewDto>(ApiRoutes.household.preview(code));
    return result.ok ? ok(result.value.members.map(toHouseholdMember)) : result;
  }

  join(code: string): Answer {
    const body: JoinHouseholdRequestDto = { code };
    return this.read(this.http.post<HouseholdResponseDto>(ApiRoutes.household.join, body));
  }

  leave(): Answer {
    return this.read(this.http.delete<HouseholdResponseDto>(ApiRoutes.household.root));
  }

  removeMember(userId: string): Answer {
    return this.read(this.http.delete<HouseholdResponseDto>(ApiRoutes.household.member(userId)));
  }

  pulse(): Promise<Result<HouseholdPulse, Failure>> {
    return this.http.get<HouseholdPulse>(ApiRoutes.household.pulse);
  }

  private async read(request: Promise<Result<HouseholdResponseDto, Failure>>): Answer {
    const result = await request;
    return result.ok ? toHousehold(result.value) : result;
  }
}
