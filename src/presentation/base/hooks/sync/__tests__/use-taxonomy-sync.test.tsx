import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import type { AuthStore } from '@application/auth/auth-store-contract';
import type { TaxonomyStore } from '@application/recipes/taxonomy/taxonomy-store-contract';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useTaxonomySync } from '@presentation/base/hooks/sync/use-taxonomy-sync';
import { getLocaleService } from '@application/i18n/get-locale-service';

const taxonomyOf = () => {
  const load = jest.fn(async () => undefined);
  const reload = jest.fn(async () => undefined);
  return { load, reload, store: createStore<TaxonomyStore>(() => ({ load, reload }) as unknown as TaxonomyStore) };
};

describe('useTaxonomySync', () => {
  it('loads the categories on mount and again each time the signed-in user changes', () => {
    const { store, load } = taxonomyOf();
    const auth = createStore<AuthStore>(() => ({ n: 0 }) as unknown as AuthStore);
    renderHookIn(() => useTaxonomySync(store, auth));
    expect(load).toHaveBeenCalledTimes(1);

    act(() => auth.setState({ n: 1 } as unknown as Partial<AuthStore>));

    expect(load).toHaveBeenCalledTimes(2);
  });

  it('does not reload for the language the app started in, only when it changes', () => {
    const { store, reload } = taxonomyOf();
    const auth = createStore<AuthStore>(() => ({}) as unknown as AuthStore);
    const initial = getLocaleService().getLocale();
    renderHookIn(() => useTaxonomySync(store, auth));
    expect(reload).not.toHaveBeenCalled();

    act(() => getLocaleService().setLocale(initial === 'tr' ? 'en' : 'tr'));

    expect(reload).toHaveBeenCalledTimes(1);
    act(() => getLocaleService().setLocale(initial));
  });
});
