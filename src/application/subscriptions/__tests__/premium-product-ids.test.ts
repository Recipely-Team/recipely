import { PremiumProductIds as Apple } from '@application/subscriptions/premium-product-ids';
import { PremiumProductIds as Play, PREMIUM_PRODUCT_IDS as PLAY_PLANS } from '@application/subscriptions/premium-product-ids.android';

/**
 * Play Console's subscription ids are permanent and were created as
 * `recipely_premium_*`, unlike App Store Connect's `premium_*`. One shared id
 * list made the Android paywall ask Play for products that do not exist.
 */
describe('premium product ids', () => {
  it('asks Play for the ids Play Console has', () => {
    expect(Play).toEqual({ Monthly: 'recipely_premium_monthly', Yearly: 'recipely_premium_yearly' });
    expect(PLAY_PLANS).toEqual(['recipely_premium_monthly', 'recipely_premium_yearly']);
  });

  it('asks the App Store for the ids App Store Connect has', () => {
    expect(Apple).toEqual({ Monthly: 'premium_monthly', Yearly: 'premium_yearly' });
  });
});
