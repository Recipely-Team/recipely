import { PremiumProductIds, PREMIUM_PRODUCT_IDS } from '@application/subscriptions/premium-product-ids';

/** App Store Connect and Play Console share these ids; a store-specific id would leave that store's paywall empty. */
describe('premium product ids', () => {
  it('are the ids both stores have', () => {
    expect(PremiumProductIds).toEqual({ Monthly: 'premium_monthly', Yearly: 'premium_yearly' });
    expect(PREMIUM_PRODUCT_IDS).toEqual(['premium_monthly', 'premium_yearly']);
  });
});
