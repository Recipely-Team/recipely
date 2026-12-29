import { NetworkFailure } from '@core/failure';
import { CollectionName } from '@domain/collections/collection-name';
import { CollectionRepository } from '@infrastructure/collections/collection-repository';
import { failingHttp } from '@infrastructure/network/http/__fixtures__/failing-http';

const name = (): CollectionName => {
  const created = CollectionName.create('Weeknight');
  if (!created.ok) throw new Error(created.failure.message);
  return created.value;
};

describe('CollectionRepository when the request fails', () => {
  it.each([
    ['list', (r: CollectionRepository) => r.list(1, 20)],
    ['listChoices', (r: CollectionRepository) => r.listChoices('recipe-1', 1, 20)],
    ['get', (r: CollectionRepository) => r.get('c-1')],
    ['create', (r: CollectionRepository) => r.create(name())],
    ['rename', (r: CollectionRepository) => r.rename('c-1', name())],
    ['delete', (r: CollectionRepository) => r.delete('c-1')],
    ['addRecipe', (r: CollectionRepository) => r.addRecipe('c-1', 'recipe-1')],
    ['removeRecipe', (r: CollectionRepository) => r.removeRecipe('c-1', 'recipe-1')],
    ['listRecipes', (r: CollectionRepository) => r.listRecipes('c-1', 1, 20)],
  ])('%s hands the failure to the caller', async (_name, call) => {
    const result = await call(new CollectionRepository(failingHttp()));

    expect(!result.ok && result.failure).toBeInstanceOf(NetworkFailure);
  });
});
