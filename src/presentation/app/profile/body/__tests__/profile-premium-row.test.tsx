/**
 * The prototype's phone Profile offers Premium under Edit profile; someone
 * already subscribed is not offered it again.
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

  it('shows nothing to a subscriber', () => {
    const { root } = renderComponent(<ProfilePremiumRow />, { premiumStore: premiumStore(true) } as Partial<ApplicationStores>);

    expect(textContent(root)).not.toContain(t().premium.title);
  });
});
