import { NetworkFailure } from '@core/failure';
import { ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import { ShoppingListRepository } from '@infrastructure/shopping/shopping-list-repository';
import { failingHttp } from '@infrastructure/network/http/__fixtures__/failing-http';
import { withHttpVerbs } from '@infrastructure/network/http/__fixtures__/with-http-verbs';

describe('ShoppingListRepository when the request fails', () => {
  it.each([
    ['list', (r: ShoppingListRepository) => r.list(1, 20)],
    ['countToBuy', (r: ShoppingListRepository) => r.countToBuy()],
    ['add', (r: ShoppingListRepository) => r.add([{ label: 'süt', quantity: 1, unit: 'l', recipeId: null, recipeName: null }])],
    ['update', (r: ShoppingListRepository) => r.update('i1', { checked: true })],
    ['remove', (r: ShoppingListRepository) => r.remove('i1')],
    ['removeChecked', (r: ShoppingListRepository) => r.removeChecked()],
    ['removeAll', (r: ShoppingListRepository) => r.removeAll()],
  ])('%s hands the failure to the caller', async (_name, call) => {
    const result = await call(new ShoppingListRepository(failingHttp()));

    expect(!result.ok && result.failure).toBeInstanceOf(NetworkFailure);
  });
});

describe('ShoppingListRepository.countToBuy', () => {
  const answering = (answer: Result<unknown, unknown>) =>
    new ShoppingListRepository(withHttpVerbs(() => Promise.resolve(answer)));

  it('answers how many items are still unchecked', async () => {
    expect(await answering(ok({ unchecked: 4 })).countToBuy()).toEqual({ ok: true, value: 4 });
  });

  it.each([-1, 1.5, Number.NaN])('refuses a count of %p from the server', async (unchecked) => {
    expect((await answering(ok({ unchecked })).countToBuy()).ok).toBe(false);
  });

  it('answers how many items clearing deleted', async () => {
    expect(await answering(ok({ deleted: 3 })).removeChecked()).toEqual({ ok: true, value: 3 });
    expect(await answering(ok({ deleted: 9 })).removeAll()).toEqual({ ok: true, value: 9 });
  });

  it('removes one item', async () => {
    expect((await answering(ok(undefined)).remove('i1')).ok).toBe(true);
  });
});
