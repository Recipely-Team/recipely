import type { RequestMapper } from '@core/mapper/request-mapper';
import type { CollectionName } from '@domain/collections/collection-name';
import type { CollectionNameRequestDto } from '@infrastructure/collections/dtos/collection-name-request-dto';
import type { CollectionsQueryDto } from '@infrastructure/collections/dtos/collections-query-dto';

export const toCollectionNameRequest: RequestMapper<CollectionName, CollectionNameRequestDto> = (name) => ({ name: name.value });

export const toCollectionsQuery: RequestMapper<{ page: number; pageSize: number; recipeId?: string }, CollectionsQueryDto> = ({ page, pageSize, recipeId }) => ({
  page,
  pageSize,
  ...(recipeId === undefined ? {} : { recipeId }),
});
