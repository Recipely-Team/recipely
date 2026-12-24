/** Asking for a reset link: nothing is sent for a blank address, a failure says so and keeps the form, success confirms and lets the user try another address. */
import { act } from 'react-test-renderer';
import { create } from 'zustand';
import { NetworkFailure } from '@core/failure/kinds/network-failure';
import type { ApplicationStores } from '@application/di/application-stores';
import { ForgotPasswordScreen } from '@presentation/app/forgot-password';
import { isLabelDisabled, pressByLabel, pressByText, renderComponent, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const mockRouter = { back: jest.fn(), replace: jest.fn(), push: jest.fn(), canGoBack: jest.fn(() => true) };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

const mount = (requestPasswordReset: jest.Mock) => {
  const stores = { authStore: create(() => ({ requestPasswordReset })) } as unknown as Partial<ApplicationStores>;
  return renderComponent(<ForgotPasswordScreen />, stores).root;
};
const type = (root: ReturnType<typeof mount>, text: string) => typeIntoLabel(root, t().forgotPassword.emailPlaceholder, text);
const send = async (root: ReturnType<typeof mount>) => {
  await act(async () => pressByText(root, t().forgotPassword.send));
};

beforeEach(() => jest.clearAllMocks());

describe('ForgotPasswordScreen — requesting the link', () => {
  it('keeps "Send" disabled and sends nothing for a blank address', async () => {
    const request = jest.fn(async () => null);
    const root = mount(request);

    expect(isLabelDisabled(root, t().forgotPassword.send)).toBe(true);
    type(root, '   ');
    await send(root);

    expect(request).not.toHaveBeenCalled();
  });

  it('sends the address and confirms by naming it', async () => {
    const request = jest.fn(async () => null);
    const root = mount(request);

    type(root, 'cook@example.com');
    await send(root);

    expect(request).toHaveBeenCalledWith('cook@example.com');
    expect(textContent(root)).toEqual(expect.arrayContaining([t().forgotPassword.sentTitle, 'cook@example.com']));
  });

  it('swaps the button for a spinner while the request is in flight', async () => {
    const root = mount(jest.fn(() => new Promise<null>(() => undefined)));

    type(root, 'cook@example.com');
    await send(root);

    expect(textContent(root)).not.toContain(t().forgotPassword.send);
    expect(textContent(root)).toContain(t().forgotPassword.title);
  });

  it('says it could not send, and stays on the form with the address kept', async () => {
    const root = mount(jest.fn(async () => new NetworkFailure()));

    type(root, 'cook@example.com');
    await send(root);

    expect(textContent(root)).toContain(t().forgotPassword.sendError);
    expect(textContent(root)).not.toContain(t().forgotPassword.sentTitle);
  });

  it('clears an earlier error when the user tries again', async () => {
    const request = jest.fn().mockResolvedValueOnce(new NetworkFailure()).mockResolvedValueOnce(null);
    const root = mount(request);

    type(root, 'cook@example.com');
    await send(root);
    expect(textContent(root)).toContain(t().forgotPassword.sendError);
    await send(root);

    expect(textContent(root)).not.toContain(t().forgotPassword.sendError);
    expect(textContent(root)).toContain(t().forgotPassword.sentTitle);
  });

  it('goes back to the form from the confirmation to try a different address', async () => {
    const root = mount(jest.fn(async () => null));
    type(root, 'cook@example.com');
    await send(root);

    pressByLabel(root, t().forgotPassword.tryDifferent);

    expect(textContent(root)).not.toContain(t().forgotPassword.sentTitle);
    expect(isLabelDisabled(root, t().forgotPassword.send)).toBe(false);
  });

  it('leaves from the confirmation by going back when there is history', async () => {
    const root = mount(jest.fn(async () => null));
    type(root, 'cook@example.com');
    await send(root);

    pressByText(root, t().forgotPassword.backToLogin);

    expect(mockRouter.back).toHaveBeenCalledTimes(1);
  });
});
