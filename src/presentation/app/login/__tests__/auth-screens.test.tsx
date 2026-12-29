/** The login and register screens send a signed-in user on to where they were going, and leave a guest on the form. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true), canDismiss: () => false, dismissAll: jest.fn() };
let mockRedirect: string | undefined;
const mockEnterApp = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => ({ redirect: mockRedirect }),
  usePathname: () => '/login',
}));
jest.mock('@presentation/navigation/enter-app', () => ({ enterApp: (...args: unknown[]) => mockEnterApp(...args) }));

import { LoginScreen } from '@presentation/app/login';
import { RegisterScreen } from '@presentation/app/register';
import { RoutePaths } from '@presentation/base/constants';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { userOf } from '@presentation/base/test-support/user-of';
import { t } from '@presentation/i18n';

describe('LoginScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRedirect = undefined;
  });

  it('stays on the form for a guest and shows the sign-in fields', () => {
    const { root } = renderComponent(<LoginScreen />, { authStore: authStoreOf(null) });

    expect(mockRouter.replace).not.toHaveBeenCalled();
    expect(root.findAll((n) => n.props['placeholder'] === t().login.emailPlaceholder)).not.toHaveLength(0);
  });

  it('sends a signed-in user to the page they asked for', () => {
    mockRedirect = '/recipes/abc';

    renderComponent(<LoginScreen />, { authStore: authStoreOf(userOf()) });

    expect(mockRouter.replace).toHaveBeenCalledWith('/recipes/abc');
  });

  it.each([['//evil.example.com'], ['https://evil.example.com'], [RoutePaths.login]])('does not follow the unsafe redirect %s', (redirect) => {
    mockRedirect = redirect;

    renderComponent(<LoginScreen />, { authStore: authStoreOf(userOf()) });

    expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.recipes);
  });
});

describe('RegisterScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRedirect = undefined;
  });

  it('stays on the form for a guest', () => {
    renderComponent(<RegisterScreen />, { authStore: authStoreOf(null) });

    expect(mockEnterApp).not.toHaveBeenCalled();
  });

  it('enters the app on the requested page for a signed-in user', () => {
    mockRedirect = '/recipes/abc';

    renderComponent(<RegisterScreen />, { authStore: authStoreOf(userOf()) });

    expect(mockEnterApp).toHaveBeenCalledWith(mockRouter, '/recipes/abc');
  });

  it('goes back from the back button', () => {
    const { root } = renderComponent(<RegisterScreen />, { authStore: authStoreOf(null) });

    pressByLabel(root, t().common.back);

    expect(mockRouter.back.mock.calls.length + mockRouter.replace.mock.calls.length).toBe(1);
    expect(textContent(root).length).toBeGreaterThan(0);
  });
});
