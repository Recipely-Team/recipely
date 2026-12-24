import { convertByDensity } from '@domain/recipes/ingredients/density/convert-by-density';
import { MeasureUnit, type MeasureUnitType } from '@domain/recipes/ingredients/quantity/measure-unit';
import { Quantity } from '@domain/recipes/ingredients/quantity/quantity';
import { UnitSystem } from '@domain/recipes/ingredients/unit-system';

/** Flour: about half a gram per millilitre. */
const FLOUR = 0.5;

const quantityOf = (amount: number, unit: MeasureUnitType | null, upTo: number | null = null): Quantity => {
  const result = Quantity.create(amount, unit, upTo);
  if (!result.ok) throw new Error('fixture quantity must be valid');
  return result.value;
};

describe('convertByDensity', () => {
  it('returns a bare count unchanged: "3" has no unit to weigh', () => {
    const three = quantityOf(3, null);

    expect(convertByDensity(three, UnitSystem.Metric, FLOUR)).toBe(three);
  });

  it('returns a counted unit unchanged: pieces scale but never convert', () => {
    const pieces = quantityOf(2, MeasureUnit.Piece);

    expect(convertByDensity(pieces, UnitSystem.Imperial, FLOUR)).toBe(pieces);
  });

  it('does not weigh a weight in metric, nor pour a volume in US: those convert within their dimension', () => {
    const grams = quantityOf(500, MeasureUnit.Gram);
    const cups = quantityOf(2, MeasureUnit.Cup);

    expect(convertByDensity(grams, UnitSystem.Metric, FLOUR).equals(grams)).toBe(true);
    expect(convertByDensity(cups, UnitSystem.Imperial, FLOUR).equals(cups)).toBe(true);
  });

  it('weighs 2 cups of flour as 240 g in metric, snapped to whole grams a scale can show', () => {
    expect(convertByDensity(quantityOf(2, MeasureUnit.Cup), UnitSystem.Metric, FLOUR).equals(quantityOf(240, MeasureUnit.Gram))).toBe(true);
  });

  it('shows a heavy volume in kilograms in 50 g steps', () => {
    const heavy = convertByDensity(quantityOf(10, MeasureUnit.Cup), UnitSystem.Metric, 0.53);

    expect(heavy.unit).toBe(MeasureUnit.Kilogram);
    expect(heavy.amount).toBeCloseTo(1.25, 5);
  });

  it('rounds a small weight to half grams', () => {
    const pinch = convertByDensity(quantityOf(1, MeasureUnit.Teaspoon), UnitSystem.Metric, 0.5);

    expect(pinch.unit).toBe(MeasureUnit.Gram);
    expect(pinch.amount).toBe(2.5);
  });

  it('weighs both ends of a range, and keeps the range', () => {
    const range = convertByDensity(quantityOf(2, MeasureUnit.Cup, 3), UnitSystem.Metric, FLOUR);

    expect([range.amount, range.upTo, range.unit]).toEqual([240, 360, MeasureUnit.Gram]);
  });

  it('collapses a range whose ends round to the same figure into one number', () => {
    const collapsed = convertByDensity(quantityOf(2, MeasureUnit.Cup, 2.01), UnitSystem.Metric, FLOUR);

    expect(collapsed.upTo).toBeNull();
    expect(collapsed.amount).toBe(240);
  });

  it('pours a weight into US cups', () => {
    const poured = convertByDensity(quantityOf(500, MeasureUnit.Gram), UnitSystem.Imperial, FLOUR);

    expect(poured.unit).toBe(MeasureUnit.Cup);
    expect(poured.amount).toBeCloseTo(4.25, 2);
  });

  it('falls back to a plain conversion when the density would give a weightless result', () => {
    const cups = quantityOf(2, MeasureUnit.Cup);

    expect(convertByDensity(cups, UnitSystem.Metric, 0).equals(cups.inSystem(UnitSystem.Metric))).toBe(true);
  });
});
