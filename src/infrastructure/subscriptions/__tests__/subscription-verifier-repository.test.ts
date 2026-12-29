import { NetworkFailure } from '@core/failure';
import { ok } from '@core/result/result-helpers';
import { DevicePlatform } from '@domain/notifications/device-platform';
import { SubscriptionVerifierRepository } from '@infrastructure/subscriptions/subscription-verifier-repository';
import { failingHttp } from '@infrastructure/network/http/__fixtures__/failing-http';
import { withHttpVerbs } from '@infrastructure/network/http/__fixtures__/with-http-verbs';

const mockPlatform = jest.fn();
jest.mock('@infrastructure/device/current-device-platform', () => ({ currentDevicePlatform: () => mockPlatform() }));

const purchase = { productId: 'premium_monthly', transactionId: 't1', purchaseToken: 'tok' };

describe('SubscriptionVerifierRepository', () => {
  beforeEach(() => mockPlatform.mockReset().mockReturnValue(DevicePlatform.Ios));

  it('sends the purchase with the platform it was bought on and answers the entitlement', async () => {
    const calls: { url?: string; data?: unknown }[] = [];
    const http = withHttpVerbs((config: { url?: string; data?: unknown }) => { calls.push(config); return Promise.resolve(ok({ isPremium: true, expiresAt: '2027-01-01T00:00:00Z' })); });

    const result = await new SubscriptionVerifierRepository(http).verify(purchase);

    expect(result).toEqual({ ok: true, value: { isPremium: true, expiresAt: '2027-01-01T00:00:00Z' } });
    expect(JSON.stringify(calls[0]?.data)).toContain('ios');
  });

  it('reports a web or unknown platform as Android, the only other store', async () => {
    mockPlatform.mockReturnValue(DevicePlatform.Web);
    const calls: { data?: unknown }[] = [];
    const http = withHttpVerbs((config: { data?: unknown }) => { calls.push(config); return Promise.resolve(ok({ isPremium: false })); });

    await new SubscriptionVerifierRepository(http).verify(purchase);

    expect(JSON.stringify(calls[0]?.data)).toContain('android');
  });

  it('reads a missing expiry as none', async () => {
    const http = withHttpVerbs(() => Promise.resolve(ok({ isPremium: false })));

    expect(await new SubscriptionVerifierRepository(http).status()).toEqual({ ok: true, value: { isPremium: false, expiresAt: null } });
  });

  it('hands the failure to the caller when verifying or reading the status fails', async () => {
    const repo = new SubscriptionVerifierRepository(failingHttp());

    const verified = await repo.verify(purchase);
    const status = await repo.status();

    expect(!verified.ok && verified.failure).toBeInstanceOf(NetworkFailure);
    expect(!status.ok && status.failure).toBeInstanceOf(NetworkFailure);
  });
});
