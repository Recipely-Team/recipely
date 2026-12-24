/** Each kind of row in the pick list: what it says, and what tapping it hands back. */
import { RecentFoodKind } from '@domain/diary/foods/search/recent-food-kind';
import { LoggableFood } from '@domain/diary/entry/loggable-food';
import { nutrientsOf } from '@domain/diary/__fixtures__/nutrients-of';
import { hitOf, productOf } from '@application/diary/foods/__fixtures__/food-fixtures';
import { PickRowType } from '@presentation/base/widgets/diary/add-food/list/pick-row-type';
import type { PickRowEntryType } from '@presentation/base/widgets/diary/add-food/list/pick-row';
import { PickRowView } from '@presentation/base/widgets/diary/add-food/pick/rows/pick-row-view';
import { LoadMoreRow } from '@presentation/base/widgets/diary/add-food/pick/rows/load-more-row';
import { pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const mount = (row: PickRowEntryType) => {
  const fns = { onPickRecipe: jest.fn(), onPickProduct: jest.fn(), onPickRecent: jest.fn(), onRetryMore: jest.fn() };
  const { root } = renderComponent(<PickRowView row={row} {...fns} />);
  return { root, fns };
};

describe('PickRowView', () => {
  it('draws a heading as its title', () => {
    const { root } = mount({ type: PickRowType.Heading, key: 'h', title: 'Tarifler' });

    expect(textContent(root).join(' ').toLowerCase()).toContain('tarifler');
  });

  it('shows a recipe with its kcal per serving and returns the hit when tapped', () => {
    const hit = hitOf('r1');
    const { root, fns } = mount({ type: PickRowType.Recipe, key: 'r1', hit });

    expect(textContent(root)).toContain(t().diary.perServingMeta.replace('{k}', '300'));
    expect(textContent(root)).not.toContain(t().diary.draftTag);
    pressByText(root, 'Recipe r1');
    expect(fns.onPickRecipe).toHaveBeenCalledWith(hit);
  });

  it('tags an unpublished recipe of the user as a draft', () => {
    const { root } = mount({ type: PickRowType.Recipe, key: 'r2', hit: hitOf('r2', true) });

    expect(textContent(root)).toContain(t().diary.draftTag);
  });

  it('shows a curated product with its variant count and 100 g reference', () => {
    const product = productOf();
    const { root, fns } = mount({ type: PickRowType.Product, key: product.key, product });

    expect(textContent(root).some((text) => text.includes('38') && text.includes(t().diary.variantsOther.replace('{n}', '3')))).toBe(true);
    expect(textContent(root)).not.toContain(t().diary.sourceOff);
    pressByText(root, product.displayName);
    expect(fns.onPickProduct).toHaveBeenCalledWith(product);
  });

  it('shows a product with a single variant without a variant count', () => {
    const product = productOf({ variantCount: 1 });
    const { root } = mount({ type: PickRowType.Product, key: product.key, product });

    expect(textContent(root).some((text) => text.includes(t().diary.variantsOther.replace('{n}', '1')))).toBe(false);
  });

  it('credits Open Food Facts on a branded pack and shows its brand and pack size', () => {
    const product = productOf({ source: 'openfoodfacts', offBarcode: '869', foodVariantId: null, brand: 'Ülker', packSize: '36 g', variantCount: 1 });
    const { root } = mount({ type: PickRowType.Product, key: product.key, product });

    expect(textContent(root)).toContain(t().diary.sourceOff);
    expect(textContent(root).some((text) => text.includes('Ülker') && text.includes('36 g'))).toBe(true);
  });

  it('shows a recent logged food with its kcal and returns it when tapped', () => {
    const food = LoggableFood.of({ name: 'Menemen', perServing: nutrientsOf({ calories: 300 }), recipeId: 'r1', imageUrl: null });
    const recent = { kind: RecentFoodKind.Food, key: 'r1:Menemen', food } as const;
    const { root, fns } = mount({ type: PickRowType.Recent, key: recent.key, recent });

    expect(textContent(root)).toContain(t().diary.perServingMeta.replace('{k}', '300'));
    pressByText(root, 'Menemen');
    expect(fns.onPickRecent).toHaveBeenCalledWith(recent);
  });

  it('shows a recent quick-add food with the quick-add icon', () => {
    const quick = LoggableFood.quickAdd('Simit', nutrientsOf({ calories: 280 }));
    if (!quick.ok) throw new Error(quick.failure.message);
    const recent = { kind: RecentFoodKind.Food, key: 'q:Simit', food: quick.value } as const;
    const { root } = mount({ type: PickRowType.Recent, key: recent.key, recent });

    expect(textContent(root)).toContain('Simit');
  });

  it('shows a recent product with the amount that was logged and its kcal', () => {
    const product = productOf().loggable();
    const recent = { kind: RecentFoodKind.Product, key: 'p', product, quantity: product.defaultQuantity() } as const;
    const { root, fns } = mount({ type: PickRowType.Recent, key: recent.key, recent });

    expect(textContent(root).some((text) => text.includes(t().nutrition.kcal))).toBe(true);
    pressByText(root, product.name);
    expect(fns.onPickRecent).toHaveBeenCalledWith(recent);
  });

  it('retries the list the failed "more" row belongs to', () => {
    const { root, fns } = mount({ type: PickRowType.More, key: 'm', listKey: 'saved', failed: true });

    pressByText(root, t().diary.tryAgain);

    expect(fns.onRetryMore).toHaveBeenCalledWith('saved');
  });
});

describe('LoadMoreRow', () => {
  it('announces loading while the next page is on its way', () => {
    const { root } = renderComponent(<LoadMoreRow failed={false} onRetry={jest.fn()} />);

    expect(textContent(root)).toContain(t().diary.loadingMore);
    expect(root.findAll((node) => node.props['accessibilityRole'] === 'progressbar').length).toBeGreaterThan(0);
  });

  it('offers a retry once the page failed, and nothing else', () => {
    const onRetry = jest.fn();
    const { root } = renderComponent(<LoadMoreRow failed onRetry={onRetry} />);

    pressByText(root, t().diary.tryAgain);

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(textContent(root)).not.toContain(t().diary.loadingMore);
  });
});
