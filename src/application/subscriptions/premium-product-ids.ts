/** The premium plans' product ids in App Store Connect; Android reads `premium-product-ids.android.ts`. */
export const PremiumProductIds = {
  Monthly: 'premium_monthly',
  Yearly: 'premium_yearly',
} as const;

/** Both plans, in the order the paywall shows them. */
export const PREMIUM_PRODUCT_IDS: readonly string[] = [PremiumProductIds.Monthly, PremiumProductIds.Yearly];
