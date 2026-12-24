/**
 * The persistent web header: the right tab is active for the route, guests are
 * sent to the sign-in sheet instead of account pages, and badges follow the stores.
 */
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { createStore } from 'zustand/vanilla';
import type { ApplicationStores } from '@application/di/application-stores';
import { RoutePaths } from '@presentation/base/constants';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { userOf } from '@presentation/base/test-support/user-of';
import { pressByLabel, renderComponent, resolvePressStyles, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { WebHeader } from '@presentation/base/widgets/web-header/web-header';
import { WebShellStateContext } from '@presentation/base/web-shell/web-shell-state';
import { SiteMetadata } from '@presentation/base/constants/site-metadata';
import { opacities } from '@presentation/base/theme';
import { t } from '@presentation/i18n';

const mockRouter = { push: jest.fn(), replace: jest.fn() };
let mockPathname = '/recipes';
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, usePathname: () => mockPathname }));

const storesOf = (user: ReturnType<typeof userOf> | null, toBuy: number | null = 0, unreadCount = 0): Partial<ApplicationStores> => {
  const loadToBuy = jest.fn(async () => undefined);
  return {
    authStore: authStoreOf(user),
    shoppingListStore: createStore(() => ({ toBuy, loadToBuy })),
    notificationsStore: createStore(() => ({ unreadCount })),
  } as unknown as Partial<ApplicationStores>;
};

describe('WebHeader', () => {
  beforeEach(() => {
    mockRouter.push.mockClear();
    mockRouter.replace.mockClear();
    mockPathname = '/recipes';
  });

  it('opens the sign-in sheet instead of the diary when a guest taps the Diary tab', () => {
    const { root } = renderComponent(<WebHeader />, storesOf(null));

    pressByLabel(root, t().navigation.diary);

    expect(mockRouter.replace).not.toHaveBeenCalled();
    expect(textContent(root)).toContain(t().signInPrompt.diary);
  });

  it('navigates a signed-in user to their diary, recipes, chefs and my recipes tabs', () => {
    const { root } = renderComponent(<WebHeader />, storesOf(userOf()));

    pressByLabel(root, t().navigation.diary);
    expect(mockRouter.replace).toHaveBeenLastCalledWith(RoutePaths.diary);
    pressByLabel(root, t().recipes.title);
    expect(mockRouter.replace).toHaveBeenLastCalledWith(RoutePaths.recipes);
    pressByLabel(root, t().navigation.chefs);
    expect(mockRouter.replace).toHaveBeenLastCalledWith(RoutePaths.creators);
    pressByLabel(root, t().myRecipes.title);
    expect(mockRouter.replace).toHaveBeenLastCalledWith(RoutePaths.myRecipes);
  });

  it('loads the shopping to-buy count only for a signed-in user', () => {
    const guest = storesOf(null);
    renderComponent(<WebHeader />, guest);
    expect(guest.shoppingListStore?.getState().loadToBuy).not.toHaveBeenCalled();

    const member = storesOf(userOf());
    renderComponent(<WebHeader />, member);
    expect(member.shoppingListStore?.getState().loadToBuy).toHaveBeenCalledTimes(1);
  });

  it('puts the count in the cart label when something is left to buy', () => {
    const { root } = renderComponent(<WebHeader />, storesOf(userOf(), 3));

    expect(() => pressByLabel(root, t().shopping.cartA11y.replace('{n}', '3'))).not.toThrow();
    expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.shoppingList);
  });

  it('uses the plain cart label when the count is not loaded yet', () => {
    const { root } = renderComponent(<WebHeader />, storesOf(userOf(), null));

    pressByLabel(root, t().shopping.title);

    expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.shoppingList);
  });

  it('shows the unread count on the bell and opens notifications', () => {
    const { root } = renderComponent(<WebHeader />, storesOf(userOf(), 0, 7));

    expect(textContent(root)).toContain('7');
    pressByLabel(root, t().notifications.title);
    expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.notifications);
  });

  it('offers Discover and search to guests on the recipes tab, and not elsewhere', () => {
    const onRecipes = renderComponent(<WebHeader />, storesOf(null));
    expect(textContent(onRecipes.root)).toContain(t().onboarding.discover);
    pressByLabel(onRecipes.root, t().onboarding.discover);
    expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.onboarding);

    mockPathname = '/diary';
    const onDiary = renderComponent(<WebHeader />, storesOf(null));
    expect(textContent(onDiary.root)).not.toContain(t().onboarding.discover);
    expect(onDiary.root.findAll((n) => n.props['placeholder'] === t().recipes.searchPlaceholder)).toHaveLength(0);
  });

  it('hides Discover from a signed-in user on the recipes tab', () => {
    const { root } = renderComponent(<WebHeader />, storesOf(userOf()));

    expect(textContent(root)).not.toContain(t().onboarding.discover);
  });

  it.each(['/my-recipes', '/create-recipe', '/creators/abc', '/diary/2026-01', '/settings', '/unknown'])(
    'renders on %s without crashing and keeps create reachable',
    (path) => {
      mockPathname = path;
      const { root } = renderComponent(<WebHeader />, storesOf(userOf()));

      pressByLabel(root, t().myRecipes.createNew);
      expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.createRecipe);
    },
  );

  it('sends a guest to sign in with the page they wanted after tapping the profile avatar', () => {
    const { root } = renderComponent(<WebHeader />, storesOf(null));

    pressByLabel(root, t().navigation.profile);
    expect(textContent(root)).toContain(t().signInPrompt.profile);
  });

  it('goes home when the logo is pressed', () => {
    mockPathname = '/diary';
    const { root } = renderComponent(<WebHeader />, storesOf(userOf()));

    pressByLabel(root, SiteMetadata.appName);

    expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.recipes);
  });

  it('marks only the tab of the current route as selected', () => {
    mockPathname = '/creators';
    const { root } = renderComponent(<WebHeader />, storesOf(userOf()));

    const selected = root
      .findAll((n) => n.props['accessibilityRole'] === 'tab' && (n.props['accessibilityState'] as { selected?: boolean } | undefined)?.selected === true)
      .map((n) => n.props['accessibilityLabel']);

    expect(new Set(selected)).toEqual(new Set([t().navigation.chefs]));
  });

  it('types into the search box, clears it with the clear button, and hides clear when empty', () => {
    const setSearchQuery = jest.fn();
    const { root } = renderComponent(
      <WebShellStateContext.Provider value={{ searchQuery: 'çorba', setSearchQuery } as never}>
        <WebHeader />
      </WebShellStateContext.Provider>,
      storesOf(userOf()),
    );

    typeIntoLabel(root, t().recipes.searchPlaceholder, 'mercimek');
    expect(setSearchQuery).toHaveBeenLastCalledWith('mercimek');
    pressByLabel(root, t().common.clear);
    expect(setSearchQuery).toHaveBeenLastCalledWith('');

    const empty = renderComponent(<WebHeader />, storesOf(userOf()));
    expect(empty.root.findAll((n) => n.props['accessibilityLabel'] === t().common.clear)).toHaveLength(0);
  });

  it('dims every pressed action control and only hovered tabs react to hover', () => {
    const { root } = renderComponent(<WebHeader />, storesOf(null));
    const opacityOf = (style: unknown): unknown => StyleSheet.flatten(style as StyleProp<ViewStyle>)?.opacity;

    const idle = resolvePressStyles(root, {}).map(opacityOf);
    const pressed = resolvePressStyles(root, { pressed: true }).map(opacityOf);
    const hovered = resolvePressStyles(root, { hovered: true }).map(opacityOf);

    const changedBy = (state: unknown[]): unknown[] => state.filter((opacity, index) => opacity !== idle[index]);
    const dimmed = [opacities.pressedSubtle, opacities.pressedStrong];

    expect(idle).not.toContain(opacities.pressedSubtle);
    expect(changedBy(pressed)).not.toHaveLength(0);
    expect(changedBy(pressed).every((opacity) => dimmed.includes(opacity as number))).toBe(true);
    expect(changedBy(hovered)).not.toHaveLength(0);
    expect(changedBy(hovered).every((opacity) => opacity === opacities.pressedSubtle)).toBe(true);
  });

  it('draws the cart as selected while the shopping list is open', () => {
    mockPathname = '/shopping-list';
    const { root } = renderComponent(<WebHeader />, storesOf(userOf()));

    const cart = root.find((n) => n.props['accessibilityLabel'] === t().shopping.title && n.props['accessibilityState'] !== undefined);

    expect(cart.props['accessibilityState']).toEqual({ selected: true });
  });
});
