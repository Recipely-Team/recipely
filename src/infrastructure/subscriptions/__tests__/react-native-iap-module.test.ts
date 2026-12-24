/**
 * The facade over react-native-iap maps names and shapes only; the library itself is
 * native (StoreKit / Play Billing), so it is replaced at the package boundary.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockFetchProducts = jest.fn();
const mockRequestPurchase = jest.fn();
const mockGetAvailablePurchases = jest.fn();
const mockFinishTransaction = jest.fn();
const mockInitConnection = jest.fn();
let mockOnUpdated: ((purchase: unknown) => void) | null = null;
let mockOnError: ((error: unknown) => void) | null = null;
const mockRemoveUpdated = jest.fn();
const mockRemoveError = jest.fn();

jest.mock('react-native-iap', () => ({
  ErrorCode: { UserCancelled: 'user-cancelled' },
  initConnection: () => mockInitConnection() as unknown,
  fetchProducts: (request: unknown) => mockFetchProducts(request) as unknown,
  requestPurchase: (request: unknown) => mockRequestPurchase(request) as unknown,
  getAvailablePurchases: () => mockGetAvailablePurchases() as unknown,
  finishTransaction: (request: unknown) => mockFinishTransaction(request) as unknown,
  purchaseUpdatedListener: (listener: (purchase: unknown) => void) => {
    mockOnUpdated = listener;
    return { remove: mockRemoveUpdated };
  },
  purchaseErrorListener: (listener: (error: unknown) => void) => {
    mockOnError = listener;
    return { remove: mockRemoveError };
  },
}));

import { reactNativeIapModule } from '@infrastructure/subscriptions/react-native-iap-module';

describe('reactNativeIapModule', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockOnUpdated = null;
    mockOnError = null;
  });

  describe('fetchSubscriptions', () => {
    it('lists each product with its price and the first usable Play offer token', async () => {
      mockFetchProducts.mockResolvedValue([
        {
          id: 'premium.monthly',
          displayPrice: '₺49,99',
          subscriptionOffers: [{ offerTokenAndroid: null }, { offerTokenAndroid: 'tok-2' }, { offerTokenAndroid: 'tok-3' }],
        },
      ]);
      const products = await reactNativeIapModule.fetchSubscriptions(['premium.monthly']);
      expect(products).toEqual([{ id: 'premium.monthly', displayPrice: '₺49,99', androidOfferToken: 'tok-2' }]);
      expect(mockFetchProducts).toHaveBeenCalledWith({ skus: ['premium.monthly'], type: 'subs' });
    });

    it.each([
      ['an iOS product without offers', { id: 'p', displayPrice: '$1' }],
      ['a product with offers but none carrying a token', { id: 'p', displayPrice: '$1', subscriptionOffers: [{ offerTokenAndroid: null }] }],
      ['a product whose offers are missing', { id: 'p', displayPrice: '$1', subscriptionOffers: undefined }],
    ])('has no offer token for %s', async (_name, product) => {
      mockFetchProducts.mockResolvedValue([product]);
      const [first] = await reactNativeIapModule.fetchSubscriptions(['p']);
      expect(first?.androidOfferToken).toBeNull();
    });

    it('answers an empty list when the store returns nothing', async () => {
      mockFetchProducts.mockResolvedValue(null);
      await expect(reactNativeIapModule.fetchSubscriptions(['p'])).resolves.toEqual([]);
    });
  });

  describe('requestSubscription', () => {
    it('buys through the Play offer when one is given, and the plain sku on iOS', async () => {
      await reactNativeIapModule.requestSubscription('p', 'tok');
      expect(mockRequestPurchase).toHaveBeenCalledWith({
        request: { apple: { sku: 'p' }, google: { skus: ['p'], subscriptionOffers: [{ sku: 'p', offerToken: 'tok' }] } },
        type: 'subs',
      });
    });

    it('omits the offer list when the product has no offer token', async () => {
      await reactNativeIapModule.requestSubscription('p', null);
      expect(mockRequestPurchase).toHaveBeenCalledWith({
        request: { apple: { sku: 'p' }, google: { skus: ['p'] } },
        type: 'subs',
      });
    });
  });

  describe('purchase events', () => {
    it('delivers a purchase with the token the store gave, or null when it gave none', () => {
      const listener = jest.fn();
      reactNativeIapModule.onPurchase(listener);
      mockOnUpdated?.({ id: 't1', productId: 'p', purchaseToken: 'receipt', extra: 'dropped' });
      mockOnUpdated?.({ id: 't2', productId: 'p', purchaseToken: undefined });
      expect(listener.mock.calls).toEqual([
        [{ id: 't1', productId: 'p', purchaseToken: 'receipt' }],
        [{ id: 't2', productId: 'p', purchaseToken: null }],
      ]);
    });

    it('stops listening to purchases when the returned unsubscribe runs', () => {
      reactNativeIapModule.onPurchase(jest.fn())();
      expect(mockRemoveUpdated).toHaveBeenCalledTimes(1);
    });

    it('tells a user cancelling apart from a real purchase error', () => {
      const listener = jest.fn();
      reactNativeIapModule.onPurchaseError(listener);
      mockOnError?.({ code: 'user-cancelled', message: 'cancelled' });
      mockOnError?.({ code: 'network-error', message: 'offline' });
      expect(listener.mock.calls).toEqual([
        [{ isCancelled: true, message: 'cancelled' }],
        [{ isCancelled: false, message: 'offline' }],
      ]);
    });

    it('stops listening to purchase errors when the returned unsubscribe runs', () => {
      reactNativeIapModule.onPurchaseError(jest.fn())();
      expect(mockRemoveError).toHaveBeenCalledTimes(1);
    });
  });

  describe('finish and restore', () => {
    it('finishes the matching store transaction as a non-consumable', async () => {
      const raw = { id: 't1', productId: 'p' };
      mockGetAvailablePurchases.mockResolvedValue([{ id: 't0', productId: 'p' }, raw]);
      await reactNativeIapModule.finish({ id: 't1', productId: 'p', purchaseToken: null });
      expect(mockFinishTransaction).toHaveBeenCalledWith({ purchase: raw, isConsumable: false });
    });

    it('finishes nothing when the store no longer lists that transaction', async () => {
      mockGetAvailablePurchases.mockResolvedValue([{ id: 't0', productId: 'p' }]);
      await reactNativeIapModule.finish({ id: 'gone', productId: 'p', purchaseToken: null });
      expect(mockFinishTransaction).not.toHaveBeenCalled();
    });

    it('lists the purchases the store still holds, for restore', async () => {
      mockGetAvailablePurchases.mockResolvedValue([{ id: 't1', productId: 'p', purchaseToken: 'r' }]);
      await expect(reactNativeIapModule.availablePurchases()).resolves.toEqual([{ id: 't1', productId: 'p', purchaseToken: 'r' }]);
    });
  });

  it('opens the store connection', async () => {
    await reactNativeIapModule.connect();
    expect(mockInitConnection).toHaveBeenCalledTimes(1);
  });
});
