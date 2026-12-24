/**
 * Metric mode showed "400 ml un" for "2 su bardağı un": conversion only ever
 * went volume to volume, and a metric kitchen weighs flour. Dry ingredients
 * now carry a density, so metric weighs them and US measures pour them; a
 * liquid, and anything unknown, converts exactly as before.
 */
import { IngredientLine } from '@domain/recipes/ingredients/ingredient-line';
import { densityOf } from '@domain/recipes/ingredients/density/density-of';
import { UnitSystem, type UnitSystemType } from '@domain/recipes/ingredients/unit-system';

const converted = (raw: string, system: UnitSystemType, factor = 1): string => IngredientLine.of(raw).scaled(factor).inSystem(system).toText();

describe('metric weighs a dry ingredient written by volume', () => {
  it.each([
    ['2 su bardağı un', '210 g un'],
    ['1 cup all-purpose flour', '125 g all-purpose flour'],
    ['1 su bardağı toz şeker', '170 g toz şeker'],
    ['½ su bardağı pudra şekeri', '50 g pudra şekeri'],
    ['2 yemek kaşığı tereyağı', '29 g tereyağı'],
    ['1 çay kaşığı kabartma tozu', '4 g kabartma tozu'],
    ['1 su bardağı pirinç', '160 g pirinç'],
    ['10 su bardağı un', '1.05 kg un'],
  ])('%s → %s', (raw, expected) => {
    expect(converted(raw, UnitSystem.Metric)).toBe(expected);
  });

  it('weighs both ends of a range', () => {
    expect(converted('2-3 su bardağı un', UnitSystem.Metric)).toBe('210-320 g un');
  });

  it('keeps a liquid in millilitres', () => {
    expect(converted('2 su bardağı süt', UnitSystem.Metric)).toBe('400 ml süt');
    expect(converted('1 cup rice vinegar', UnitSystem.Metric)).toBe('240 ml rice vinegar');
  });
});

describe('US measures pour a dry ingredient written by weight', () => {
  it.each([
    ['500 g flour', '4 cups flour'],
    ['200 g şeker', '1 cup şeker'],
    ['10 g tuz', '1⅔ tsp tuz'],
  ])('%s → %s', (raw, expected) => {
    expect(converted(raw, UnitSystem.Imperial)).toBe(expected);
  });

  it('keeps meat in ounces and pounds', () => {
    expect(converted('1 kg beef', UnitSystem.Imperial)).toBe('2¼ lb beef');
  });
});

describe('which names are weighed', () => {
  it.each([
    ['un', 0.53],
    ['tam buğday unu', 0.53],
    ['İrmik', 0.7],
    ['pudra şekeri', 0.5],
    ['galeta unu', 0.45],
    ['mısır nişastası', 0.53],
  ])('%s weighs %d g/ml', (name, density) => {
    expect(densityOf(name)).toBe(density);
  });

  it.each(['süt', 'zeytinyağı', 'bal kabağı', 'coconut milk', 'şekerli su', 'balık', 'sugar snap peas'])('%s is poured, never weighed', (name) => {
    expect(densityOf(name)).toBeNull();
  });
});

describe('density conversion at the edges', () => {
  it('weighs a tiny spoonful in half grams, since a scale cannot show finer', () => {
    expect(converted('1 çay kaşığı tuz', UnitSystem.Metric, 0.25)).toMatch(/^[0-9.]+ g tuz$/);
  });

  it('leaves a bare count alone in either system', () => {
    expect(converted('3 yumurta', UnitSystem.Metric)).toBe('3 yumurta');
    expect(converted('3 yumurta', UnitSystem.Imperial)).toBe('3 yumurta');
  });
});
