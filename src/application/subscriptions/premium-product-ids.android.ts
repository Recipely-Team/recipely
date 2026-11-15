/** The premium plans' product ids in Play Console (Play ids are permanent, so they differ from Apple's). */
export const PremiumProductIds = {
  Monthly: 'recipely_premium_monthly',
  Yearly: 'recipely_premium_yearly',
} as const;

/** Both plans, in the order the paywall shows them. */
export const PREMIUM_PRODUCT_IDS: readonly string[] = [PremiumProductIds.Monthly, PremiumProductIds.Yearly];
