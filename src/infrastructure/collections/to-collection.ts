import type { Mapper } from '@core/mapper/mapper';
import { ok } from '@core/result/result-helpers';
import { CollectionEntity } from '@domain/collections/collection-entity';
import type { CollectionChoice } from '@domain/collections/collection-choice';
import type { CollectionDto } from '@infrastructure/collections/dtos/collection-dto';

/** Wire collection → entity. */
export const toCollection: Mapper<CollectionDto, CollectionEntity> = (dto) =>
  CollectionEntity.create({
    id: dto.id,
    name: dto.name,
    recipeCount: dto.recipeCount,
    covers: dto.covers,
    createdAt: new Date(dto.createdAt),
  });

/** Wire collection → a Save to row; a missing `hasRecipe` reads as not holding it. */
export const toCollectionChoice: Mapper<CollectionDto, CollectionChoice> = (dto) => {
  const collection = toCollection(dto);
  return collection.ok ? ok({ collection: collection.value, holdsRecipe: dto.hasRecipe === true }) : collection;
};
