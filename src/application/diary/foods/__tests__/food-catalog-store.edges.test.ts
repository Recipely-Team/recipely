import { RecentFoodKind } from '@domain/diary/foods/search/recent-food-kind';
import type { RecentFoodType } from '@domain/diary/foods/search/recent-food';
import { nutrientsOf } from '@domain/diary/__fixtures__/nutrients-of';
import { LoggableFood } from '@domain/diary/entry/loggable-food';
import { NetworkFailure, type Failure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import { StoreStatus } from '@application/store/store-status';
import type { FoodDetail } from '@domain/diary/foods/product/food-detail';
import { configureFoodCatalogStore } from '@application/diary/foods/food-catalog-store';
import { ListFoodCategoriesUseCase } from '@application/diary/foods/browse/list-food-categories-use-case';
import { ListFoodProductsUseCase } from '@application/diary/foods/browse/list-food-products-use-case';
import { ListRecentFoodPageUseCase } from '@application/diary/foods/browse/list-recent-food-page-use-case';
import { LoadFoodDetailUseCase } from '@application/diary/foods/detail/load-food-detail-use-case';
import { fakeFoodCatalogRepository, pageOf, productOf } from '@application/diary/foods/__fixtures__/food-fixtures';

const setup = () => {
  const repo = fakeFoodCatalogRepository();
  const store = configureFoodCatalogStore({
    listCategories: new ListFoodCategoriesUseCase(repo),
    listProducts: new ListFoodProductsUseCase(repo),
    listRecent: new ListRecentFoodPageUseCase(repo),
    loadDetail: new LoadFoodDetailUseCase(repo),
  });
  return { repo, store };
};

const detailOf = (row = productOf()): FoodDetail => {
  const detail = row.asDetail();
  if (detail === null) throw new Error('no detail');
  return detail;
};


describe('food catalog store: paging and failures', () => {
  it('pages the shelves on scroll', async () => {
    const { repo, store } = setup();
    repo.listCategories.mockResolvedValue(ok(pageOf([{ key: 'dairy', name: 'Süt ürünleri', productCount: 12 }], 1, 40, 20)));
    await store.getState().loadProducts();

    await store.getState().loadMoreCategories();

    expect(repo.listCategories.mock.calls.map((c) => c[0])).toEqual([1, 2]);
  });

  it('pages the recent foods on scroll', async () => {
    const { repo, store } = setup();
    repo.listRecent.mockResolvedValue(ok(pageOf([], 1, 40, 20)));
    await store.getState().loadRecent();

    await store.getState().loadMoreRecent();

    expect(repo.listRecent.mock.calls.map((c) => c[0])).toEqual([1, 2]);
  });

  it('shows the failure when a product cannot be opened', async () => {
    const { repo, store } = setup();
    repo.getProduct.mockResolvedValue(fail(new NetworkFailure('offline')));

    await store.getState().openProduct(productOf());

    expect(store.getState().detail.status).toBe(StoreStatus.Error);
  });

  it('drops an answer for a product the user closed meanwhile', async () => {
    const { repo, store } = setup();
    let answer: (r: Result<FoodDetail, Failure>) => void = () => undefined;
    repo.getProduct.mockReturnValueOnce(new Promise((r) => (answer = r)));

    const opening = store.getState().openProduct(productOf());
    store.getState().closeProduct();
    answer(ok(detailOf()));
    await opening;

    expect(store.getState().detail.status).toBe(StoreStatus.Idle);
  });

  it('forgets the shelf, the lists and the open product on sign-out', async () => {
    const { repo, store } = setup();
    repo.listProducts.mockResolvedValue(ok(pageOf([productOf()])));
    await store.getState().selectCategory('dairy');
    await store.getState().loadRecent();

    store.getState().clear();

    expect(store.getState().category).toBeNull();
    expect(store.getState().products.status).toBe(StoreStatus.Idle);
    expect(store.getState().recent.status).toBe(StoreStatus.Idle);
  });
});

describe('food catalog store: recent foods across pages', () => {
  const recentFood = (key: string): RecentFoodType => ({
    kind: RecentFoodKind.Food,
    key,
    food: LoggableFood.of({ name: key, perServing: nutrientsOf({ calories: 200 }), recipeId: null, imageUrl: null }),
  });

  it('keeps what was loaded and appends the next page once, in order', async () => {
    const { repo, store } = setup();
    repo.listRecent
      .mockResolvedValueOnce(ok(pageOf([recentFood('a'), recentFood('b')], 1, 4, 2)))
      .mockResolvedValueOnce(ok(pageOf([recentFood('b'), recentFood('c')], 2, 4, 2)));
    await store.getState().loadRecent();

    await store.getState().loadMoreRecent();

    const recent = store.getState().recent;
    expect(recent.status === StoreStatus.Loaded && recent.items.map((r) => r.key)).toEqual(['a', 'b', 'c']);
  });

  // An open Add food sheet sat on its loading blocks after the language was changed by voice.
  it('reads what is open again for a new language, and nothing that is not', async () => {
    const { repo, store } = setup();
    await store.getState().reread();
    expect(repo.listProducts).not.toHaveBeenCalled();
    expect(repo.listRecent).not.toHaveBeenCalled();
    repo.getProduct.mockResolvedValue(ok(detailOf()));
    await store.getState().loadProducts();
    await store.getState().loadRecent();
    await store.getState().openProduct(productOf());
    for (const call of [repo.listProducts, repo.listRecent]) call.mockClear();

    await store.getState().reread();

    expect(repo.listProducts).toHaveBeenCalledTimes(1);
    expect(repo.listRecent).toHaveBeenCalledTimes(1);
    expect(store.getState().detail.status).toBe(StoreStatus.Loaded);
  });
});
