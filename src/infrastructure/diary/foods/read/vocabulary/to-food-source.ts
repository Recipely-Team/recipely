import { fail, type Mapper, ok } from '@shared-kernel/core';
import { ValidationFailure } from '@core/failure';
import { DiagnosticMessage } from '@core/failure/diagnostic-message';
import { FoodSource, type FoodSourceType } from '@domain/diary/foods/food-source';

/** Wire `source` → `FoodSource`; an unknown one is a validation failure, so the row is skipped. */
export const toFoodSource: Mapper<string, FoodSourceType, ValidationFailure> = (wire) => {
  const source = Object.values(FoodSource).find((value) => value === wire);
  return source === undefined ? fail(new ValidationFailure(DiagnosticMessage.diary.foodSourceInvalid(wire), 'source')) : ok(source);
};
