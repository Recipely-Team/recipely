/** The shopping list's destructive actions: each asks first with its own wording, and the layout puts the bar where the width wants it. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  usePathname: () => '/shopping-list',
  useFocusEffect: (callback: () => void) => {
    jest.requireActual<typeof import('react')>('react').useEffect(callback, [callback]);
  },
}));
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { act } from 'react-test-renderer';
import { ok } from '@core/result/result-helpers';
import { fakeShoppingRepository, shoppingItemOf, shoppingStoreOf } from '@application/shopping/__fixtures__/shopping-fixtures';
import { fakeHouseholdRepository } from '@application/__fixtures__/fake-household-repository';
import { householdStoreOf } from '@application/__fixtures__/household-store-of';
import { householdOfPeople } from '@domain/households/__fixtures__/household-of-people';
import type { ApplicationStores } from '@application/di/application-stores';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { ShoppingListScreen } from '@presentation/app/shopping-list';
import { t } from '@presentation/i18n';

const mount = async (isExpanded: boolean) => {
  const items = [shoppingItemOf({ id: 'a', label: 'Milk', position: 0 }), shoppingItemOf({ id: 'b', label: 'Eggs', checked: true, position: 1 })];
  const repo = fakeShoppingRepository();
  repo.list.mockResolvedValue(ok({ items, total: 2, page: 1, pageSize: 20, hasMore: false }));
  const view = renderComponent(inLayout(<ShoppingListScreen />, { isExpanded, hasTopNavigation: isExpanded }), { shoppingListStore: shoppingStoreOf(repo) } as unknown as Partial<ApplicationStores>);
  await act(async () => undefined);
  return { repo, ...view };
};

const sheet = (root: ReturnType<typeof renderComponent>['root']) => root.find((n) => typeof n.props['onConfirm'] === 'function');

describe('ShoppingListScreen confirmations', () => {
  it('asks before clearing the completed lines, in the completed wording', async () => {
    const { root } = await mount(false);
    expect(sheet(root).props['visible']).toBe(false);

    pressByText(root, t().shopping.clearCompleted);

    expect(sheet(root).props['visible']).toBe(true);
    expect(sheet(root).props['title']).toBe(t().shopping.clearCompleted);
    expect(sheet(root).props['message']).toBe(t().shopping.clearCompletedQ);
  });

  it('asks before clearing everything, in the clear-all wording', async () => {
    const { root } = await mount(false);

    pressByText(root, t().shopping.clearAll);

    expect(sheet(root).props['title']).toBe(t().shopping.clearAll);
    expect(sheet(root).props['message']).toBe(t().shopping.clearAllQ);
    expect(sheet(root).props['confirmLabel']).toBe(t().shopping.clearAll);
  });

  it('on a shared list names who added a line, and says clearing is for everyone', async () => {
    const repo = fakeShoppingRepository();
    repo.list.mockResolvedValue(ok({ items: [shoppingItemOf({ id: 'a', label: 'Milk', recipeName: 'Pilaf', addedBy: 'u2' })], total: 1, page: 1, pageSize: 20, hasMore: false }));
    const householdStore = householdStoreOf(fakeHouseholdRepository(householdOfPeople(['Cook', 'Ada'])));
    await householdStore.getState().load();
    const { root } = renderComponent(<ShoppingListScreen />, { shoppingListStore: shoppingStoreOf(repo), householdStore });
    await act(async () => undefined);
    expect(textContent(root)).toContain('From Pilaf · Added by Ada');

    pressByText(root, t().shopping.clearAll);

    expect(sheet(root).props['message']).toBe(`${t().shopping.clearAllQ} ${t().household.clearBody}`);
  });

  it('clears the completed lines only after the user confirms, and nothing when they back out', async () => {
    const { root, repo } = await mount(false);
    pressByText(root, t().shopping.clearCompleted);

    act(() => (sheet(root).props['onClose'] as () => void)());
    expect(sheet(root).props['visible']).toBe(false);
    expect(repo.removeChecked).not.toHaveBeenCalled();

    pressByText(root, t().shopping.clearCompleted);
    await act(async () => (sheet(root).props['onConfirm'] as () => void)());

    expect(repo.removeChecked).toHaveBeenCalledTimes(1);
  });

  it('shows the title, the list and its actions on a wide window too', async () => {
    const wide = await mount(true);

    expect(textContent(wide.root)).toEqual(expect.arrayContaining([t().shopping.title, t().shopping.clearAll, expect.stringContaining('Milk'), expect.stringContaining('Eggs')]));
  });
});
