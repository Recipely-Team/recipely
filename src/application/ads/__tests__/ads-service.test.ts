import { container } from '@core/di/container';
import { TOKENS } from '@application/di/tokens';
import type { AdsServiceInterface } from '@domain/ads/ads-service-interface';
import { getAdsService } from '@application/ads/get-ads-service';
import { noopAdsService } from '@application/ads/noop-ads-service';

describe('getAdsService', () => {
  afterEach(() => container.reset());

  it('answers the inert service when none is registered, which never allows an ad', async () => {
    const service = getAdsService();

    expect(service).toBe(noopAdsService);
    expect(await service.prepare()).toBe(false);
  });

  it('answers the registered service once the composition root ran', () => {
    const registered: AdsServiceInterface = { prepare: async () => true };
    container.register(TOKENS.AdsService, () => registered);

    expect(getAdsService()).toBe(registered);
  });
});
