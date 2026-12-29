import { reactNativeIapModule } from '@infrastructure/subscriptions/react-native-iap-module.web';

/** The web half: there is no store in a browser, so every store call fails with a message the paywall can show. */
describe('reactNativeIapModule (web)', () => {
  it.each([
    ['connect', () => reactNativeIapModule.connect()],
    ['fetchSubscriptions', () => reactNativeIapModule.fetchSubscriptions(['premium'])],
    ['requestSubscription', () => reactNativeIapModule.requestSubscription('premium', null)],
    ['finish', () => reactNativeIapModule.finish({ id: 't1', productId: 'premium', purchaseToken: null })],
    ['availablePurchases', () => reactNativeIapModule.availablePurchases()],
  ])('%s rejects with the "use the apps" message', async (_name, call) => {
    await expect(call()).rejects.toThrow('Store purchases run in the iOS and Android apps.');
  });

  it('purchase listeners are inert and unsubscribe cleanly', () => {
    expect(reactNativeIapModule.onPurchase(jest.fn())()).toBeUndefined();
    expect(reactNativeIapModule.onPurchaseError(jest.fn())()).toBeUndefined();
  });
});
