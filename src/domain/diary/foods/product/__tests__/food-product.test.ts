import { nutrientsOf } from '@domain/diary/__fixtures__/nutrients-of';
import { FoodProduct } from '@domain/diary/foods/product/food-product';
import { FoodDetail } from '@domain/diary/foods/product/food-detail';
import { LoggableProduct } from '@domain/diary/foods/loggable-product';
import { FoodQuantity } from '@domain/diary/foods/units/food-quantity';
import type { FoodProductProps } from '@domain/diary/foods/product/food-product-props';

const per100 = nutrientsOf({ calories: 26, protein: 1.5 });
const propsOf = (over: Partial<FoodProductProps> = {}): FoodProductProps => ({
  source: 'curated', foodId: 'f1', foodVariantId: 'v2', offBarcode: null, kind: 'drink', category: 'dairy', name: 'Ayran',
  variantName: 'Az yağlı', variantCount: 3, brand: 'Sütaş', packSize: '1 L', unit: 'ml',
  per100, servingUnits: [{ key: 'glass', amount: 200 }], imageUrl: 'https://img/ayran.png', ...over,
});

describe('FoodProduct', () => {
  it('exposes what it was built from', () => {
    const product = FoodProduct.of(propsOf());

    expect(product).toMatchObject({
      foodId: 'f1', foodVariantId: 'v2', offBarcode: null, kind: 'drink', variantCount: 3,
      brand: 'Sütaş', packSize: '1 L', unit: 'ml', imageUrl: 'https://img/ayran.png',
    });
    expect(product.per100).toBe(per100);
  });

  it('is branded only when it comes from Open Food Facts', () => {
    expect(FoodProduct.of(propsOf({ source: 'openfoodfacts' })).isBranded).toBe(true);
    expect(FoodProduct.of(propsOf()).isBranded).toBe(false);
  });

  describe('key', () => {
    it('prefers the variant id', () => {
      expect(FoodProduct.of(propsOf()).key).toBe('curated:v2');
    });

    it('falls back to the barcode, then the food id, then the name', () => {
      expect(FoodProduct.of(propsOf({ foodVariantId: null, offBarcode: '869' })).key).toBe('curated:869');
      expect(FoodProduct.of(propsOf({ foodVariantId: null })).key).toBe('curated:f1');
      expect(FoodProduct.of(propsOf({ foodVariantId: null, foodId: null })).key).toBe('curated:Ayran');
    });
  });

  it('shows the display name with its variant and brand', () => {
    expect(FoodProduct.of(propsOf()).displayName).toBe('Sütaş Ayran · Az yağlı');
  });

  describe('asDetail', () => {
    it('becomes a one-variant detail that picks the same product', () => {
      const detail = FoodProduct.of(propsOf()).asDetail();

      expect(detail).toBeInstanceOf(FoodDetail);
      expect(detail?.variants).toHaveLength(1);
      expect(detail?.productAt(0).per100).toBe(per100);
    });
  });

  describe('loggable', () => {
    it('offers serving units first and the base unit last', () => {
      const loggable = FoodProduct.of(propsOf()).loggable();

      expect(loggable.units.map((u) => u.key)).toEqual(['glass', 'ml']);
      expect(loggable.baseUnit).toBe('ml');
    });
  });
});

describe('FoodDetail', () => {
  const variant = (id: string | null, name: string) => ({ foodVariantId: id, name, per100, servingUnits: [] });
  const detailOf = (variants: ReturnType<typeof variant>[]) => FoodDetail.create({
    source: 'curated', foodId: 'f1', offBarcode: null, kind: 'food', category: null, name: 'Süt', brand: null,
    packSize: null, unit: 'ml', imageUrl: null, variants,
  });

  it('refuses a food without variants', () => {
    const result = detailOf([]);

    expect(result.ok).toBe(false);
  });

  it('finds the index of a variant id and answers the first when it is unknown', () => {
    const result = detailOf([variant('a', 'Tam yağlı'), variant('b', 'Yarım yağlı')]);
    if (!result.ok) throw new Error('detail');

    expect(result.value.name).toBe('Süt');
    expect(result.value.variantIndexOf('b')).toBe(1);
    expect(result.value.variantIndexOf('zzz')).toBe(0);
    expect(result.value.variantIndexOf(null)).toBe(0);
  });

  it('picks the product of a variant and falls back to the first for an index out of range', () => {
    const result = detailOf([variant('a', 'Tam yağlı'), variant('b', 'Yarım yağlı')]);
    if (!result.ok) throw new Error('detail');

    expect(result.value.productAt(1).name).toBe('Süt · Yarım yağlı');
    expect(result.value.productAt(9).name).toBe('Süt · Tam yağlı');
  });
});

describe('LoggableProduct', () => {
  const loggable = FoodProduct.of(propsOf()).loggable();

  it('exposes what it was built from', () => {
    expect(loggable).toMatchObject({ name: 'Sütaş Ayran · Az yağlı', imageUrl: 'https://img/ayran.png', kind: 'drink', brand: 'Sütaş', packSize: '1 L' });
    expect(loggable.per100).toBe(per100);
    expect(loggable.isBranded).toBe(false);
  });

  it('starts at its default quantity', () => {
    expect(loggable.defaultQuantity()).toEqual(FoodQuantity.defaultFor(loggable.units));
  });

  describe('fromLogged', () => {
    const logged = (unitKey: string, unitAmount: number) =>
      ({ source: 'curated', foodVariantId: 'v1', offBarcode: null, unitKey, unitAmount }) as Parameters<typeof LoggableProduct.fromLogged>[1];

    it('rebuilds per-100 figures from the figures of one unit', () => {
      const product = LoggableProduct.fromLogged('Ayran', logged('glass', 200), nutrientsOf({ calories: 52 }));

      expect(product.per100.calories).toBeCloseTo(26);
      expect(product.baseUnit).toBeNull();
    });

    it('treats a unit with no amount as one, so nothing divides by zero', () => {
      const product = LoggableProduct.fromLogged('Ayran', logged('ml', 0), nutrientsOf({ calories: 50 }));

      expect(product.per100.calories).toBeCloseTo(5000);
      expect(product.baseUnit).toBe('ml');
      expect(product.units).toEqual([{ key: 'ml', amount: 1 }]);
    });
  });
});
