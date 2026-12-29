/** Resetting a password from the emailed link: a missing token is a dead link, a good one a form, a success a way back. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
let mockToken: string | string[] | undefined;
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, useLocalSearchParams: () => ({ token: mockToken }) }));

import { act } from 'react-test-renderer';
import { NetworkFailure, NotFoundFailure } from '@core/failure';
import type { AuthStore } from '@application/auth/auth-store-contract';
import { ResetPasswordScreen } from '@presentation/app/reset-password';
import { RoutePaths } from '@presentation/base/constants';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { isLabelDisabled, pressByLabel, pressByText, renderComponent, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const GOOD_PASSWORD = 'Sup3rSecret!';

const mount = (resetPassword: AuthStore['resetPassword'] = jest.fn(async () => null)): ReturnType<typeof renderComponent> =>
  renderComponent(<ResetPasswordScreen />, { authStore: authStoreOf(null, { resetPassword }) });

const fill = (root: ReturnType<typeof renderComponent>['root'], a: string, b: string): void => {
  typeIntoLabel(root, t().resetPassword.newPasswordPlaceholder, a);
  typeIntoLabel(root, t().resetPassword.confirmPlaceholder, b);
};

describe('ResetPasswordScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockToken = 'token-123';
  });

  it.each([[undefined], [''], ['   ']])('shows a dead-link message and a way back when the token is %p', (token) => {
    mockToken = token as string | undefined;
    const { root } = mount();

    expect(textContent(root)).toContain(t().resetPassword.invalidLinkTitle);
    pressByText(root, t().resetPassword.backToLogin);
    expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.login);
  });

  it('cannot submit until both fields have text', () => {
    const { root } = mount();
    expect(isLabelDisabled(root, t().resetPassword.submit)).toBe(true);

    fill(root, GOOD_PASSWORD, '');
    expect(isLabelDisabled(root, t().resetPassword.submit)).toBe(true);
    fill(root, GOOD_PASSWORD, GOOD_PASSWORD);

    expect(isLabelDisabled(root, t().resetPassword.submit)).toBe(false);
  });

  it('rejects a too-short password before calling the server', async () => {
    const reset = jest.fn(async () => null);
    const { root } = mount(reset);
    fill(root, 'abc', 'abc');

    await act(async () => pressByLabel(root, t().resetPassword.submit));

    expect(textContent(root)).toContain(t().resetPassword.tooShort);
    expect(reset).not.toHaveBeenCalled();
  });

  it('rejects two different passwords before calling the server', async () => {
    const reset = jest.fn(async () => null);
    const { root } = mount(reset);
    fill(root, GOOD_PASSWORD, `${GOOD_PASSWORD}x`);

    await act(async () => pressByLabel(root, t().resetPassword.submit));

    expect(textContent(root)).toContain(t().resetPassword.mismatch);
    expect(reset).not.toHaveBeenCalled();
  });

  it('sends the token and the new password, then shows success with a way back to login', async () => {
    const reset = jest.fn(async () => null);
    const { root } = mount(reset);
    fill(root, GOOD_PASSWORD, GOOD_PASSWORD);

    await act(async () => pressByLabel(root, t().resetPassword.submit));

    expect(reset).toHaveBeenCalledWith('token-123', GOOD_PASSWORD);
    expect(textContent(root)).toContain(t().resetPassword.successTitle);
    pressByText(root, t().resetPassword.backToLogin);
    expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.login);
  });

  it('says the link no longer works when the server does not know the token', async () => {
    const { root } = mount(jest.fn(async () => new NotFoundFailure('token')));
    fill(root, GOOD_PASSWORD, GOOD_PASSWORD);

    await act(async () => pressByLabel(root, t().resetPassword.submit));

    expect(textContent(root)).toContain(t().resetPassword.invalidOrExpired);
    expect(textContent(root)).not.toContain(t().resetPassword.successTitle);
  });

  it('shows a general failure as a banner and keeps the form for another try', async () => {
    const { root } = mount(jest.fn(async () => new NetworkFailure('offline')));
    fill(root, GOOD_PASSWORD, GOOD_PASSWORD);

    await act(async () => pressByLabel(root, t().resetPassword.submit));

    expect(textContent(root)).not.toContain(t().resetPassword.successTitle);
    expect(isLabelDisabled(root, t().resetPassword.submit)).toBe(false);
  });

  it('goes back to login from the form', () => {
    const { root } = mount();

    pressByText(root, t().resetPassword.backToLogin);

    expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.login);
  });
});
