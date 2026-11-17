/**
 * Premium is always findable from Profile (App Review could not find it
 * behind the AI limit); a subscriber is welcomed rather than sold to.
 */
import { createStore } from 'zustand/vanilla';
import { ok } from '@core/result/result-helpers';
import type { PremiumStore } from '@application/subscriptions/premium-store-contract';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { ProfilePremiumRow } from '@presentation/app/profile/body/profile-premium-row';
import { t } from '@presentation/i18n';

jest.mock('expo-router', () => ({ useRouter: jest.fn(() => ({ push: jest.fn() })) }));
jest.mock('@presentation/base/hooks/auth/use-is-signed-in', () => ({ useIsSignedIn: () => true }));

const premiumStore = (isPremium: boolean) =>
  createStore<PremiumStore>(() => ({
    entitlement: { isPremium, expiresAt: null },
    hasChecked: true,
    refresh: async () => undefined,
    loadPlans: async () => ok([]),
    purchase: async () => ok({ isPremium: true, expiresAt: null }),
    restore: async () => ok(null),
    clear: () => undefined,
  }));

describe('ProfilePremiumRow', () => {
  it('offers Premium to a user without it', () => {
    const { root } = renderComponent(<ProfilePremiumRow />, { premiumStore: premiumStore(false) } as Partial<ApplicationStores>);

    expect(textContent(root)).toContain(t().premium.title);
  });

  it('stays visible for a subscriber, welcoming them instead of selling', () => {
    const { root } = renderComponent(<ProfilePremiumRow />, { premiumStore: premiumStore(true) } as Partial<ApplicationStores>);

    const text = textContent(root);
    expect(text).toContain(t().premium.title);
    expect(text).toContain(t().premium.welcome);
    expect(text).not.toContain(t().premium.subtitle);
  });
});
