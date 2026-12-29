/** The verify screen: a code card when opened by hand, a link card when opened from the email, and onward once signed in. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) };
let mockParams: Record<string, string | undefined> = {};
const mockEnterApp = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, useLocalSearchParams: () => mockParams, usePathname: () => '/verify-code' }));
jest.mock('@presentation/navigation/enter-app', () => ({ enterApp: (...args: unknown[]) => mockEnterApp(...args) }));
jest.mock('@presentation/app/verify-code/body/verify-code-card', () => ({ VerifyCodeCard: (props: { email: string; initialExpiresAt: string }) => `code-card:${props.email}:${props.initialExpiresAt}` }));
jest.mock('@presentation/app/verify-code/body/verify-link-card', () => ({ VerifyLinkCard: (props: { token: string }) => `link-card:${props.token}` }));

import { VerifyCodeScreen } from '@presentation/app/verify-code';
import { VerifyHero } from '@presentation/app/verify-code/body/verify-hero';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { userOf } from '@presentation/base/test-support/user-of';
import { t } from '@presentation/i18n';

const shown = (r: ReturnType<typeof renderComponent>): string => JSON.stringify(r.renderer.toJSON());

describe('VerifyCodeScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = {};
  });

  it('shows the code card with the email and expiry it was opened with', () => {
    mockParams = { email: 'ayse@example.com', expiresAt: '2026-12-24T10:00:00Z' };
    const view = renderComponent(<VerifyCodeScreen />, { authStore: authStoreOf(null) });

    expect(shown(view)).toContain('code-card:ayse@example.com:2026-12-24T10:00:00Z');
    expect(shown(view)).not.toContain('link-card');
  });

  it('shows the link card, not the code card, when the email link carried a token', () => {
    mockParams = { token: 'tok-1', email: 'ayse@example.com' };
    const view = renderComponent(<VerifyCodeScreen />, { authStore: authStoreOf(null) });

    expect(shown(view)).toContain('link-card:tok-1');
    expect(shown(view)).not.toContain('code-card');
  });

  it('treats an empty token as no token, and a missing email as an empty one', () => {
    mockParams = { token: '' };
    const view = renderComponent(<VerifyCodeScreen />, { authStore: authStoreOf(null) });

    expect(shown(view)).toContain('code-card::');
  });

  it('goes back from the change-email button', () => {
    const { root } = renderComponent(<VerifyCodeScreen />, { authStore: authStoreOf(null) });

    pressByLabel(root, t().verify.changeEmail);

    expect(mockRouter.back).toHaveBeenCalledTimes(1);
  });

  it('enters the app on the requested page once the user is signed in', () => {
    mockParams = { redirect: '/recipes/abc' };

    renderComponent(<VerifyCodeScreen />, { authStore: authStoreOf(userOf()) });

    expect(mockEnterApp).toHaveBeenCalledWith(mockRouter, '/recipes/abc');
  });

  it('stays put for a guest', () => {
    renderComponent(<VerifyCodeScreen />, { authStore: authStoreOf(null) });

    expect(mockEnterApp).not.toHaveBeenCalled();
  });
});

describe('VerifyHero', () => {
  it('names the address the code went to', () => {
    const { root } = renderComponent(<VerifyHero isLandscapeShell={false} email="ayse@example.com" isLinkMode={false} />);

    expect(textContent(root)).toEqual(expect.arrayContaining([t().verify.title, t().verify.subtitle, 'ayse@example.com']));
  });

  it('leaves out the address line when none is known, and the whole subtitle in link mode', () => {
    const noEmail = renderComponent(<VerifyHero isLandscapeShell email="" isLinkMode={false} />);
    const link = renderComponent(<VerifyHero isLandscapeShell={false} email="ayse@example.com" isLinkMode />);

    expect(textContent(noEmail.root)).toContain(t().verify.subtitle);
    expect(textContent(link.root)).not.toContain(t().verify.subtitle);
    expect(textContent(link.root)).not.toContain('ayse@example.com');
  });
});
