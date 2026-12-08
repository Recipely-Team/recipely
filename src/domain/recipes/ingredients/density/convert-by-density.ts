import { ValueConstants } from '@core/constants';
import { Quantity } from '@domain/recipes/ingredients/quantity/quantity';
import { MeasureDimension } from '@domain/recipes/ingredients/quantity/measure-dimension';
import { MeasureUnit, type MeasureUnitType } from '@domain/recipes/ingredients/quantity/measure-unit';
import { MEASURE_UNITS } from '@domain/recipes/ingredients/quantity/measure-unit-catalogue';
import { UnitSystem, type UnitSystemType } from '@domain/recipes/ingredients/unit-system';

/** What a scale shows: 5 g steps from 100 g, 1 g from 10 g, half grams below; kilograms in 50 g. */
const GRAM_STEPS: readonly { from: number; step: number }[] = [
  { from: 100, step: 5 },
  { from: 10, step: 1 },
  { from: 0, step: 0.5 },
];
const KILOGRAM_STEP = 0.05;
/** Cups and spoons read in quarters or thirds. */
const KITCHEN_PARTS = { quarters: 4, thirds: 3 } as const;

const snap = (value: number, step: number): number => Math.max(step, Math.round(value / step) * step);

const kitchenFraction = (value: number): number =>
  Object.values(KITCHEN_PARTS).map((parts) => snap(value, ValueConstants.one / parts)).reduce((best, next) => (Math.abs(next - value) < Math.abs(best - value) ? next : best));

const roundEstimate = (value: number, unit: MeasureUnitType): number => {
  if (unit === MeasureUnit.Gram) return snap(value, GRAM_STEPS.find(({ from }) => value >= from)?.step ?? KILOGRAM_STEP);
  if (unit === MeasureUnit.Kilogram) return snap(value, KILOGRAM_STEP);
  return kitchenFraction(value);
};

const rounded = (quantity: Quantity): Quantity => {
  const { unit, upTo } = quantity;
  if (unit === null) return quantity;
  const amount = roundEstimate(quantity.amount, unit);
  const top = upTo === null ? null : roundEstimate(upTo, unit);
  const result = Quantity.create(amount, unit, top !== null && top > amount ? top : null);
  return result.ok ? result.value : quantity;
};

/**
 * `quantity` in `system` for an ingredient that weighs `gramsPerMillilitre`.
 *
 * @remarks
 * - **Metric weighs a measured volume** ("2 su bardağı un" → "210 g un") and
 *   **US measures a weight out** ("500 g flour" → "4 cups flour"); every
 *   other case converts within its dimension exactly as `Quantity.inSystem`.
 * - **Rounded to what a cook can measure**, because a density is an
 *   estimate: "212 g" would claim a precision no cup of flour has.
 */
export const convertByDensity = (quantity: Quantity, system: UnitSystemType, gramsPerMillilitre: number): Quantity => {
  const from = quantity.unit === null ? null : MEASURE_UNITS[quantity.unit];
  if (from === null || from.base === null) return quantity.inSystem(system);
  const isWeighing = system === UnitSystem.Metric && from.dimension === MeasureDimension.Volume;
  const isPouring = system === UnitSystem.Imperial && from.dimension === MeasureDimension.Mass;
  if (!isWeighing && !isPouring) return quantity.inSystem(system);
  const perUnit = from.base * (isWeighing ? gramsPerMillilitre : ValueConstants.one / gramsPerMillilitre);
  const { upTo } = quantity;
  const inBase = Quantity.create(quantity.amount * perUnit, isWeighing ? MeasureUnit.Gram : MeasureUnit.Millilitre, upTo === null ? null : upTo * perUnit);
  return inBase.ok ? rounded(inBase.value.inSystem(system)) : quantity.inSystem(system);
};
