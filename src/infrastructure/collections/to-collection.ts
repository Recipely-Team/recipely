import type { Mapper } from '@core/mapper/mapper';
import { ok } from '@core/result/result-helpers';
import { CollectionName } from '@domain/collections/collection-name';
import { CollectionEntity } from '@domain/collections/collection-entity';
import type { CollectionChoice } from '@domain/collections/collection-choice';
import type { CollectionDto } from '@infrastructure/collections/dtos/collection-dto';

/** Wire collection → entity. */
export const toCollection: Mapper<CollectionDto, CollectionEntity> = (dto) => {
  const name = CollectionName.create(dto.name);
  if (!name.ok) return name;
  return CollectionEntity.create({
    id: dto.id,
    name: name.value,
    recipeCount: dto.recipeCount,
    covers: dto.covers,
    createdAt: new Date(dto.createdAt),
  });
};

/** Wire collection → a Save to row; a missing `hasRecipe` reads as not holding it. */
export const toCollectionChoice: Mapper<CollectionDto, CollectionChoice> = (dto) => {
  const collection = toCollection(dto);
  return collection.ok ? ok({ collection: collection.value, holdsRecipe: dto.hasRecipe === true }) : collection;
};
