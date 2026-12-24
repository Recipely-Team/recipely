/** The Products tab: shelves as chips, the selected shelf's products, and the loading, empty and failed faces. */
import { act } from 'react-test-renderer';
import { fail, ok } from '@core/result/result-helpers';
import { NetworkFailure } from '@core/failure';
import { configureFoodCatalogStore } from '@application/diary/foods/food-catalog-store';
import { ListFoodCategoriesUseCase } from '@application/diary/foods/browse/list-food-categories-use-case';
import { ListFoodProductsUseCase } from '@application/diary/foods/browse/list-food-products-use-case';
import { ListRecentFoodPageUseCase } from '@application/diary/foods/browse/list-recent-food-page-use-case';
import { LoadFoodDetailUseCase } from '@application/diary/foods/detail/load-food-detail-use-case';
import { fakeFoodCatalogRepository, pageOf, productOf } from '@application/diary/foods/__fixtures__/food-fixtures';
import type { ApplicationStores } from '@application/di/application-stores';
import { pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { CategoryChips } from '@presentation/base/widgets/diary/add-food/pick/category-chips';
import { ProductsTabBody } from '@presentation/base/widgets/diary/add-food/pick/products-tab-body';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { t } from '@presentation/i18n';

const shelves = [
  { key: 'dairy', name: 'Süt ürünleri', productCount: 4 },
  { key: 'bread', name: 'Ekmek', productCount: 2 },
];

const setup = async (configure: (repo: ReturnType<typeof fakeFoodCatalogRepository>) => void = () => undefined) => {
  const repo = fakeFoodCatalogRepository();
  repo.listCategories.mockResolvedValue(ok(pageOf(shelves)));
  repo.listProducts.mockResolvedValue(ok(pageOf([productOf()])));
  configure(repo);
  const foodCatalogStore = configureFoodCatalogStore({
    listCategories: new ListFoodCategoriesUseCase(repo),
    listProducts: new ListFoodProductsUseCase(repo),
    listRecent: new ListRecentFoodPageUseCase(repo),
    loadDetail: new LoadFoodDetailUseCase(repo),
  });
  const onChooseProduct = jest.fn();
  const view = renderComponent(<ProductsTabBody onChooseProduct={onChooseProduct} />, { foodCatalogStore } as unknown as Partial<ApplicationStores>);
  await act(async () => undefined);
  return { repo, view, onChooseProduct, foodCatalogStore };
};

describe('ProductsTabBody', () => {
  it('lists the shelves after "All" and the products of the first page', async () => {
    const { view } = await setup();

    const texts = textContent(view.root);
    expect(texts).toEqual(expect.arrayContaining([t().diary.allShelves, 'Süt ürünleri', 'Ekmek']));
    expect(texts).toContain('Ayran · Klasik');
  });

  it('shows the products of a tapped shelf and marks that chip selected', async () => {
    const { view, repo, foodCatalogStore } = await setup();

    await act(async () => pressByText(view.root, 'Ekmek'));

    expect(repo.listProducts).toHaveBeenLastCalledWith('bread', 1, expect.any(Number));
    expect(foodCatalogStore.getState().category).toBe('bread');
  });

  it('says there is nothing on an empty shelf', async () => {
    const { view } = await setup((repo) => repo.listProducts.mockResolvedValue(ok(pageOf([]))));

    expect(textContent(view.root)).toContain(t().diary.productsEmpty);
  });

  it('says the load failed and tries the shelf again from the button', async () => {
    const { view, repo } = await setup((fake) => fake.listProducts.mockResolvedValue(fail(new NetworkFailure('offline'))));
    expect(textContent(view.root)).toContain(t().diary.loadFailed);

    repo.listProducts.mockResolvedValue(ok(pageOf([productOf()])));
    await act(async () => pressByText(view.root, t().diary.tryAgain));

    expect(textContent(view.root)).toContain('Ayran · Klasik');
  });

  it('hands the tapped product to the flow', async () => {
    const { view, onChooseProduct } = await setup();

    await act(async () => pressByText(view.root, 'Ayran · Klasik'));

    expect(onChooseProduct).toHaveBeenCalledTimes(1);
  });
});

describe('CategoryChips', () => {
  const mount = (selected: string | null) => {
    const fns = { onSelect: jest.fn(), onEndReached: jest.fn() };
    const { root } = renderComponent(<CategoryChips categories={shelves} selected={selected} {...fns} />);
    return { root, fns };
  };
  const checkedOf = (root: ReturnType<typeof mount>['root']): string[] =>
    root
      .findAll((node) => node.props['accessibilityRole'] === 'radio' && (node.props['accessibilityState'] as { checked?: boolean } | undefined)?.checked === true && typeof node.props['onPress'] === 'function')
      .flatMap((node) => textContent(node))
      .filter((text, index, all) => all.indexOf(text) === index);

  it('selects "All" when no shelf is chosen', () => {
    const { root } = mount(null);

    expect(checkedOf(root)).toEqual([t().diary.allShelves]);
  });

  it('selects only the chosen shelf', () => {
    const { root } = mount('bread');

    expect(checkedOf(root)).toEqual(['Ekmek']);
  });

  it('reports null for "All" and the key for a shelf', () => {
    const { root, fns } = mount('bread');

    pressByText(root, t().diary.allShelves);
    pressByText(root, 'Süt ürünleri');

    expect(fns.onSelect).toHaveBeenNthCalledWith(1, null);
    expect(fns.onSelect).toHaveBeenNthCalledWith(2, 'dairy');
  });

  it('draws the same chips under the wide top navigation', () => {
    const { root } = renderComponent(inLayout(<CategoryChips categories={shelves} selected="dairy" onSelect={jest.fn()} onEndReached={jest.fn()} />));

    expect(textContent(root)).toEqual(expect.arrayContaining([t().diary.allShelves, 'Süt ürünleri', 'Ekmek']));
  });
});
