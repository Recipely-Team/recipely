import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { LoadPremiumStatusUseCase } from '@application/subscriptions/load-premium-status-use-case';
import { PurchasePremiumUseCase } from '@application/subscriptions/purchase-premium-use-case';
import { RestorePremiumUseCase } from '@application/subscriptions/restore-premium-use-case';
import type { SubscriptionStoreInterface } from '@domain/subscriptions/subscription-store-interface';
import type { SubscriptionVerifierInterface } from '@domain/subscriptions/subscription-verifier-interface';

const PURCHASE = { productId: 'premium_yearly', transactionId: 'tx', purchaseToken: null };
const PREMIUM = { isPremium: true, expiresAt: '2027-11-14T00:00:00.000Z' };

const storeWith = (over: Partial<SubscriptionStoreInterface> = {}): SubscriptionStoreInterface => ({
  loadProducts: async () => ok([]),
  purchase: async () => ok(PURCHASE),
  restore: async () => ok([PURCHASE]),
  finish: async () => ok(undefined),
  ...over,
});
const verifierWith = (over: Partial<SubscriptionVerifierInterface> = {}): SubscriptionVerifierInterface => ({
  status: async () => ok(PREMIUM),
  verify: async () => ok(PREMIUM),
  ...over,
});

describe('LoadPremiumStatusUseCase', () => {
  it('answers what the server says the account is entitled to', async () => {
    const result = await new LoadPremiumStatusUseCase(verifierWith()).execute();

    expect(result.ok && result.value.isPremium).toBe(true);
  });

  it('answers the failure when the server cannot be reached', async () => {
    const result = await new LoadPremiumStatusUseCase(verifierWith({ status: async () => fail(new NetworkFailure('offline')) })).execute();

    expect(result.ok).toBe(false);
  });
});

describe('PurchasePremiumUseCase: finishing the transaction', () => {
  it('answers the finish failure when the store cannot close a verified purchase', async () => {
    const finishFailure = new NetworkFailure('store down');
    const useCase = new PurchasePremiumUseCase(storeWith({ finish: async () => fail(finishFailure) }), verifierWith());

    const result = await useCase.execute('premium_yearly');

    expect(!result.ok && result.failure).toBe(finishFailure);
  });
});

describe('RestorePremiumUseCase: restoring', () => {
  it('answers the failure when the store cannot list purchases', async () => {
    const useCase = new RestorePremiumUseCase(storeWith({ restore: async () => fail(new NetworkFailure('store down')) }), verifierWith());

    expect((await useCase.execute()).ok).toBe(false);
  });

  it('answers nothing restored when there are no purchases', async () => {
    const useCase = new RestorePremiumUseCase(storeWith({ restore: async () => ok([]) }), verifierWith());

    const result = await useCase.execute();

    expect(result.ok && result.value).toBeNull();
  });

  it('answers the last verification failure when no purchase could be verified', async () => {
    const useCase = new RestorePremiumUseCase(storeWith(), verifierWith({ verify: async () => fail(new NetworkFailure('offline')) }));

    expect((await useCase.execute()).ok).toBe(false);
  });
});
