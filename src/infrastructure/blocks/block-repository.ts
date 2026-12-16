import { ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import type { Page } from '@domain/common/page';
import { BlockedPersonEntity } from '@domain/blocks/blocked-person-entity';
import type { BlockRepositoryInterface } from '@domain/blocks/block-repository-interface';
import { ApiRoutes } from '@infrastructure/constants/api/api-routes';
import type { BlockedPersonDto } from '@infrastructure/blocks/dtos/blocked-person-dto';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';
import type { PageDto } from '@infrastructure/network/paging/page-dto';
import { toPage } from '@infrastructure/network/paging/to-page';
import { toPageQuery } from '@infrastructure/network/paging/to-page-query';

/** Blocked people against the Recipely backend. Every route needs a session. */
export class BlockRepository implements BlockRepositoryInterface {
  constructor(private readonly http: AxiosHttpClient) {}

  async list(page: number, pageSize: number): Promise<Result<Page<BlockedPersonEntity>, Failure>> {
    const result = await this.http.get<PageDto<BlockedPersonDto>>(ApiRoutes.me.blocks, { params: toPageQuery({ page, pageSize }) });
    return result.ok ? ok(toPage(result.value, mapDtoToBlockedPerson)) : result;
  }

  async block(userId: string): Promise<Result<void, Failure>> {
    const result = await this.http.post<unknown>(ApiRoutes.users.block(userId), undefined);
    return result.ok ? ok(undefined) : result;
  }

  async unblock(userId: string): Promise<Result<void, Failure>> {
    const result = await this.http.delete<unknown>(ApiRoutes.users.block(userId));
    return result.ok ? ok(undefined) : result;
  }
}

function mapDtoToBlockedPerson(dto: BlockedPersonDto): Result<BlockedPersonEntity, Failure> {
  return BlockedPersonEntity.create({ ...dto, blockedAt: new Date(dto.blockedAt) });
}
