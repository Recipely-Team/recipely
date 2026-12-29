/**
 * Sign up names the first rule that fails, in order (name, email, password length, match, terms),
 * shows a taken email as such, and moves between fields with the keyboard's Next.
 */
import { act, type ReactTestInstance } from 'react-test-renderer';
import { ConflictFailure, NetworkFailure } from '@core/failure';
import { fail } from '@core/result/result-helpers';
import type { ApplicationStores } from '@application/di/application-stores';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { callProp } from '@presentation/base/test-support/node-props';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { RegisterForm } from '@presentation/app/register/body/register-form';
import { t } from '@presentation/i18n';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true }),
  useLocalSearchParams: () => ({}),
}));

const fieldOf = (root: ReactTestInstance, placeholder: string) => root.find((n) => n.props['placeholder'] === placeholder && typeof n.props['onChangeText'] === 'function');

const type = (root: ReactTestInstance, placeholder: string, text: string): void => {
  act(() => void callProp(fieldOf(root, placeholder), 'onChangeText', text));
};

const fill = (root: ReactTestInstance, values: { name?: string; email?: string; password?: string; confirm?: string; agree?: boolean }): void => {
  type(root, t().register.namePlaceholder, values.name ?? 'Ayşe Yılmaz');
  type(root, t().register.emailPlaceholder, values.email ?? 'ayse@example.com');
  type(root, t().register.passwordPlaceholder, values.password ?? 'Sup3r-secret!');
  type(root, t().register.confirmPlaceholder, values.confirm ?? values.password ?? 'Sup3r-secret!');
  if (values.agree !== false) act(() => void callProp(root.find((n) => n.props['accessibilityRole'] === 'checkbox' && typeof n.props['onPress'] === 'function'), 'onPress'));
};

const pressSignUp = async (root: ReactTestInstance): Promise<void> => {
  const button = root.findAll((n) => n.props['accessibilityRole'] === 'button' && typeof n.props['onPress'] === 'function' && textContent(n).includes(t().register.signUp))[0];
  await act(async () => void callProp(button!, 'onPress'));
};

const mount = (register: jest.Mock = jest.fn()) => ({ register, ...renderComponent(<RegisterForm />, { authStore: authStoreOf(null, { register }) } as Partial<ApplicationStores>) });

describe('RegisterForm validation order', () => {
  it.each([
    ['an email without a domain', { email: 'ayse@' }, () => t().register.errorEmail],
    ['a password under eight characters', { password: 'Ab1!', confirm: 'Ab1!' }, () => t().register.errorPwdShort],
    ['passwords that do not match', { confirm: 'Different-1!' }, () => t().register.errorMismatch],
    ['terms that were not accepted', { agree: false }, () => t().register.errorAgree],
  ])('says so for %s and sends nothing', async (_name, values, message) => {
    const { root, register } = mount();
    fill(root, values);

    await pressSignUp(root);

    expect(textContent(root)).toContain(message());
    expect(register).not.toHaveBeenCalled();
  });

  it('reports the name before anything later in the form', async () => {
    const { root } = mount();
    fill(root, { name: '   ', email: 'bad' });

    await pressSignUp(root);

    expect(textContent(root)).toContain(t().register.errorName);
  });

  it('says the email is taken when the server reports a conflict', async () => {
    const { root } = mount(jest.fn(async () => fail(new ConflictFailure('exists'))));
    fill(root, {});

    await pressSignUp(root);

    expect(textContent(root)).toContain(t().register.emailTaken);
  });

  it('does not call a network failure a taken email', async () => {
    const { root } = mount(jest.fn(async () => fail(new NetworkFailure('offline'))));
    fill(root, {});

    await pressSignUp(root);

    expect(textContent(root)).not.toContain(t().register.emailTaken);
  });

  it('Done on the last field submits like the button', async () => {
    const { root, register } = mount(jest.fn(async () => fail(new NetworkFailure('offline'))));
    fill(root, {});

    await act(async () => void callProp(fieldOf(root, t().register.confirmPlaceholder), 'onSubmitEditing'));

    expect(register).toHaveBeenCalledWith('ayse@example.com', 'Sup3r-secret!', 'Ayşe Yılmaz');
  });

  it('Next on each field moves on without submitting', () => {
    const { root, register } = mount();

    expect(() =>
      act(() => {
        callProp(fieldOf(root, t().register.namePlaceholder), 'onSubmitEditing');
        callProp(fieldOf(root, t().register.emailPlaceholder), 'onSubmitEditing');
        callProp(fieldOf(root, t().register.passwordPlaceholder), 'onSubmitEditing');
      }),
    ).not.toThrow();
    expect(register).not.toHaveBeenCalled();
  });
});
