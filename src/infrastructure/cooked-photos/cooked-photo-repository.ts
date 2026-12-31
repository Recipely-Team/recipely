import { AI_REQUEST_TIMEOUT_MS } from '@infrastructure/constants/api/api-timeouts';
import { type Failure, ok, type Result } from '@shared-kernel/core';
import type { Page } from '@domain/common/page';
import { CookedPhotoEntity } from '@domain/cooked-photos/cooked-photo-entity';
import type { CookedPhotoReportReasonType } from '@domain/cooked-photos/cooked-photo-report-reason';
import type { CookedPhotoRepositoryInterface } from '@domain/cooked-photos/cooked-photo-repository-interface';
import type { PhotoFile } from '@domain/cooked-photos/photo-file';
import { ApiRoutes } from '@infrastructure/constants/api/api-routes';
import type { CookedPhotoDto } from '@infrastructure/cooked-photos/dtos/cooked-photo-dto';
import type { ReportCookedPhotoRequestDto } from '@infrastructure/cooked-photos/dtos/report-cooked-photo-request-dto';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';
import type { PageDto } from '@infrastructure/network/paging/page-dto';
import { toPage } from '@infrastructure/network/paging/to-page';
import { toPageQuery } from '@infrastructure/network/paging/to-page-query';
import { appendFilePart } from '@infrastructure/network/upload/append-file-part';

/** The multipart field the backend reads the picture from. */
const PHOTO_FIELD = 'photo';

/** "I cooked this" photos against the Recipely backend, scoped to a recipe. */
export class CookedPhotoRepository implements CookedPhotoRepositoryInterface {
  constructor(private readonly http: AxiosHttpClient) {}

  async listByRecipe(recipeId: string, page: number, pageSize: number): Promise<Result<Page<CookedPhotoEntity>, Failure>> {
    const result = await this.http.get<PageDto<CookedPhotoDto>>(ApiRoutes.recipes.cookedPhotos(recipeId), {
      params: toPageQuery({ page, pageSize }),
    });
    return result.ok ? ok(toPage(result.value, mapDtoToCookedPhoto)) : result;
  }

  async add(recipeId: string, photo: PhotoFile): Promise<Result<CookedPhotoEntity, Failure>> {
    const formData = new FormData();
    await appendFilePart(formData, PHOTO_FIELD, photo);
    const result = await this.http.uploadMultipart<CookedPhotoDto>(ApiRoutes.recipes.cookedPhotos(recipeId), formData, undefined, AI_REQUEST_TIMEOUT_MS);
    return result.ok ? mapDtoToCookedPhoto(result.value) : result;
  }

  async remove(recipeId: string, photoId: string): Promise<Result<void, Failure>> {
    const result = await this.http.delete<unknown>(ApiRoutes.recipes.cookedPhoto(recipeId, photoId));
    return result.ok ? ok(undefined) : result;
  }

  async report(recipeId: string, photoId: string, reason: CookedPhotoReportReasonType): Promise<Result<void, Failure>> {
    const body = { reason } satisfies ReportCookedPhotoRequestDto;
    const result = await this.http.post<unknown>(ApiRoutes.recipes.cookedPhotoReport(recipeId, photoId), body);
    return result.ok ? ok(undefined) : result;
  }
}

function mapDtoToCookedPhoto(dto: CookedPhotoDto): Result<CookedPhotoEntity, Failure> {
  return CookedPhotoEntity.create({ ...dto, createdAt: new Date(dto.createdAt) });
}
