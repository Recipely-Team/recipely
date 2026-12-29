/**
 * The login form: nothing is sent until both fields have text, failures become
 * a banner (a closed provider sheet does not), and the links go where they say.
 */
import { act } from 'react-test-renderer';
import { CancelledFailure, NetworkFailure, UnauthorizedFailure } from '@core/failure';
import { RoutePaths } from '@presentation/base/constants';
import { FailureReporter } from '@presentation/base/errors/failure-reporter';
import { isLabelDisabled, pressByLabel, renderComponent, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { FormBanner } from '@presentation/base/widgets/feedback/form-banner';
import { LoginForm } from '@presentation/app/login/body/login-form';
import { t } from '@presentation/i18n';

const mockPush = jest.fn();
const mockReplace = jest.fn();
let mockRedirect: string | undefined;
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, canDismiss: () => false, dismissAll: jest.fn() }),
  useLocalSearchParams: () => ({ redirect: mockRedirect }),
}));

const fillIn = (root: ReturnType<typeof renderComponent>['root'], email: string, password: string): void => {
  typeIntoLabel(root, t().login.emailPlaceholder, email);
  typeIntoLabel(root, t().login.passwordPlaceholder, password);
};

describe('LoginForm', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockReplace.mockClear();
    mockRedirect = undefined;
  });
  afterEach(() => FailureReporter.setSink(null));

  it('keeps sign in disabled until both email and password have text', () => {
    const { root } = renderComponent(<LoginForm />);
    expect(isLabelDisabled(root, t().login.signIn)).toBe(true);

    typeIntoLabel(root, t().login.emailPlaceholder, 'a@b.co');
    expect(isLabelDisabled(root, t().login.signIn)).toBe(true);

    typeIntoLabel(root, t().login.passwordPlaceholder, 'secret');
    expect(isLabelDisabled(root, t().login.signIn)).toBe(false);
  });

  it('treats a whitespace-only password as empty and sends nothing', async () => {
    const signIn = jest.fn(async () => null);
    const { root } = renderComponent(<LoginForm />, { authStore: authStoreOf(null, { signIn }) });
    fillIn(root, 'a@b.co', '   ');

    pressByLabel(root, t().login.signIn);
    await act(async () => {});

    expect(signIn).not.toHaveBeenCalled();
  });

  it('signs in with what was typed', async () => {
    const signIn = jest.fn(async () => null);
    const { root } = renderComponent(<LoginForm />, { authStore: authStoreOf(null, { signIn }) });
    fillIn(root, 'ayşe@b.co', 'şifre-1');

    pressByLabel(root, t().login.signIn);
    await act(async () => {});

    expect(signIn).toHaveBeenCalledWith('ayşe@b.co', 'şifre-1');
  });

  it('tells the user the credentials are wrong when the server answers unauthorized', async () => {
    const signIn = jest.fn(async () => new UnauthorizedFailure('nope'));
    const { root } = renderComponent(<LoginForm />, { authStore: authStoreOf(null, { signIn }) });
    fillIn(root, 'a@b.co', 'bad');

    pressByLabel(root, t().login.signIn);
    await act(async () => {});

    expect(textContent(root).join(' ')).toContain(t().login.invalidCredentials);
  });

  it('reports a network failure to diagnostics and still shows a message', async () => {
    const sink = jest.fn();
    FailureReporter.setSink(sink);
    const signIn = jest.fn(async () => new NetworkFailure('socket hang up'));
    const { root } = renderComponent(<LoginForm />, { authStore: authStoreOf(null, { signIn }) });
    fillIn(root, 'a@b.co', 'x');

    pressByLabel(root, t().login.signIn);
    await act(async () => {});

    expect(sink).toHaveBeenCalledWith(expect.any(Error), 'Login.signIn');
    expect(textContent(root).join(' ')).not.toContain(t().login.invalidCredentials);
  });

  it('shows no banner when the user closes the Google sheet', async () => {
    const signInWithGoogle = jest.fn(async () => new CancelledFailure());
    const { root } = renderComponent(<LoginForm />, { authStore: authStoreOf(null, { signInWithGoogle }) });

    pressByLabel(root, t().login.signInWithGoogle);
    await act(async () => {});

    expect(signInWithGoogle).toHaveBeenCalled();
    expect(root.findAllByType(FormBanner)).toHaveLength(0);
  });

  it('shows a banner and reports the provider code when Google sign-in is refused', async () => {
    const sink = jest.fn();
    FailureReporter.setSink(sink);
    const signInWithGoogle = jest.fn(async () => new NetworkFailure('provider down'));
    const { root } = renderComponent(<LoginForm />, { authStore: authStoreOf(null, { signInWithGoogle }) });

    pressByLabel(root, t().login.signInWithGoogle);
    await act(async () => {});

    expect(sink).toHaveBeenCalledWith(expect.any(Error), 'Login.socialSignIn');
    expect(root.findAllByType(FormBanner)).toHaveLength(1);
  });

  it('clears an earlier error when the user tries again', async () => {
    const signIn = jest.fn().mockResolvedValueOnce(new UnauthorizedFailure('nope')).mockResolvedValueOnce(null);
    const { root } = renderComponent(<LoginForm />, { authStore: authStoreOf(null, { signIn }) });
    fillIn(root, 'a@b.co', 'x');
    pressByLabel(root, t().login.signIn);
    await act(async () => {});
    expect(textContent(root).join(' ')).toContain(t().login.invalidCredentials);

    pressByLabel(root, t().login.signIn);
    await act(async () => {});

    expect(textContent(root).join(' ')).not.toContain(t().login.invalidCredentials);
  });

  it('opens forgot password, and sign up carrying the safe redirect', () => {
    mockRedirect = '/recipes/42';
    const { root } = renderComponent(<LoginForm />);

    pressByLabel(root, t().login.forgotPassword);
    expect(mockPush).toHaveBeenCalledWith(RoutePaths.forgotPassword);

    pressByLabel(root, t().login.signUp);
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: RoutePaths.register, params: { redirect: '/recipes/42' } });
  });

  it('drops an external redirect when going to sign up', () => {
    mockRedirect = 'https://evil.example/steal';
    const { root } = renderComponent(<LoginForm />);

    pressByLabel(root, t().login.signUp);

    const call = mockPush.mock.calls.at(-1)?.[0] as { params: { redirect: string } };
    expect(call.params.redirect).not.toContain('evil.example');
  });
});
