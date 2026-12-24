import { NetworkFailure } from '@core/failure';
import { FoodCatalogRepository } from '@infrastructure/diary/foods/food-catalog-repository';
import { failingHttp } from '@infrastructure/network/http/__fixtures__/failing-http';

describe('FoodCatalogRepository when the request fails', () => {
  it.each([
    ['search', (r: FoodCatalogRepository) => r.search('ayran', 8)],
    ['searchRecipes', (r: FoodCatalogRepository) => r.searchRecipes('menemen', 'saved', 1, 8)],
    ['searchProducts', (r: FoodCatalogRepository) => r.searchProducts('ayran', 1, 8)],
    ['listCategories', (r: FoodCatalogRepository) => r.listCategories(1, 8)],
    ['listProducts', (r: FoodCatalogRepository) => r.listProducts('dairy', 1, 8)],
    ['getProduct', (r: FoodCatalogRepository) => r.getProduct('f1')],
    ['getBrandedProduct', (r: FoodCatalogRepository) => r.getBrandedProduct('869000')],
    ['listRecent', (r: FoodCatalogRepository) => r.listRecent(1, 8)],
  ])('%s hands the failure to the caller instead of an empty page', async (_name, call) => {
    const result = await call(new FoodCatalogRepository(failingHttp()));

    expect(!result.ok && result.failure).toBeInstanceOf(NetworkFailure);
  });
});
