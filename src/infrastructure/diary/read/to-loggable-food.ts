import { type Mapper, Numbers, ok } from '@shared-kernel/core';
import type { ValidationFailure } from '@core/failure';
import { LoggableFood } from '@domain/diary/entry/loggable-food';
import type { RecentFoodDto } from '@infrastructure/diary/dtos/recent-food-dto';
import { toNutrients } from '@infrastructure/diary/read/to-nutrients';

/**
 * A recent food → `LoggableFood`. A recipe or quick-add row is already one
 * serving; dividing by `servings` anyway keeps this right if it ever stops.
 * A product row is a quantity of its unit with the totals for it, so it is
 * kept whole — one "serving" is what was logged — never divided by a
 * quantity like 250 (ml).
 */
export const toLoggableFood: Mapper<RecentFoodDto, LoggableFood, ValidationFailure> = (dto) => {
  const nutrients = toNutrients(dto);
  if (!nutrients.ok) return nutrients;
  const isProduct = dto.product !== undefined && dto.product !== null;
  const servings = !isProduct && dto.servings > Numbers.zero ? dto.servings : Numbers.one;
  return ok(
    LoggableFood.of({
      name: dto.name,
      perServing: nutrients.value.scale(Numbers.one / servings),
      recipeId: dto.recipeId,
      imageUrl: dto.recipeImageUrl,
    }),
  );
};
