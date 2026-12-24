import { createStore } from 'zustand/vanilla';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { CUISINE_KEY_VALUES } from '@domain/recipes/taxonomy/cuisine-key';
import { RECIPE_CATEGORY_VALUES } from '@domain/recipes/taxonomy/recipe-category';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useTaxonomyOptions } from '@presentation/app/recipes/hooks/use-taxonomy-options';

const mount = (status: string, cuisines: { key: string }[], categories: { key: string }[]) =>
  renderHookIn(useTaxonomyOptions, { taxonomyStore: createStore(() => ({ status, cuisines, categories })) } as unknown as Partial<ApplicationStores>).current;

describe('useTaxonomyOptions', () => {
  it('offers what the server taxonomy lists once it has loaded', () => {
    const options = mount(StoreStatus.Ready, [{ key: 'TURKISH' }, { key: 'ITALIAN' }], [{ key: 'SOUP' }]);

    expect(options).toEqual({ cuisineKeys: ['TURKISH', 'ITALIAN'], categoryKeys: ['SOUP'] });
  });

  it('offers the built-in lists before the taxonomy has loaded, even if a stale copy is held', () => {
    const options = mount(StoreStatus.Loading, [{ key: 'TURKISH' }], [{ key: 'SOUP' }]);

    expect(options).toEqual({ cuisineKeys: CUISINE_KEY_VALUES, categoryKeys: RECIPE_CATEGORY_VALUES });
  });

  it('offers the built-in list for whichever side the server sent empty', () => {
    expect(mount(StoreStatus.Ready, [], [{ key: 'SOUP' }])).toEqual({ cuisineKeys: CUISINE_KEY_VALUES, categoryKeys: ['SOUP'] });
    expect(mount(StoreStatus.Ready, [{ key: 'TURKISH' }], [])).toEqual({ cuisineKeys: ['TURKISH'], categoryKeys: RECIPE_CATEGORY_VALUES });
  });
});
