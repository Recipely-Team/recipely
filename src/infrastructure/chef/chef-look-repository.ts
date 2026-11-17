import type { Result } from '@core/result/result';
import { ok } from '@core/result/result-helpers';
import type { Failure } from '@core/failure';
import type { ChefLook } from '@domain/chef/chef-look';
import type { ChefLookRepositoryInterface } from '@domain/chef/chef-look-repository-interface';
import type { ChefWardrobeState } from '@domain/chef/chef-wardrobe-state';
import { toChefLook } from '@domain/chef/to-chef-look';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';
import { ApiRoutes } from '@infrastructure/constants/api/api-routes';
import type { ChefWardrobeDto } from '@infrastructure/chef/dtos/chef-wardrobe-dto';
import type { ChefLookRequestDto } from '@infrastructure/chef/dtos/chef-look-request-dto';

const toState = (dto: ChefWardrobeDto): ChefWardrobeState => ({ look: toChefLook(dto.look), isPremium: dto.isPremium });

/** The signed-in user's chef on the backend (`/me/chef`). */
export class ChefLookRepository implements ChefLookRepositoryInterface {
  constructor(private readonly http: AxiosHttpClient) {}

  async load(): Promise<Result<ChefWardrobeState, Failure>> {
    const result = await this.http.get<ChefWardrobeDto>(ApiRoutes.me.chef);
    return result.ok ? ok(toState(result.value)) : result;
  }

  async save(look: ChefLook): Promise<Result<ChefWardrobeState, Failure>> {
    const body: ChefLookRequestDto = { ...look };
    const result = await this.http.put<ChefWardrobeDto>(ApiRoutes.me.chef, body);
    return result.ok ? ok(toState(result.value)) : result;
  }
}
