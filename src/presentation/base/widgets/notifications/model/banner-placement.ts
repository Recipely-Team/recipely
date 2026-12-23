/** Where the banner sits: at the top of a phone, or top right under the web header. */
export const BannerPlacement = {
  Phone: 'top-center',
  Wide: 'top-right',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- intentional enum-style value + type pairing
export type BannerPlacement = (typeof BannerPlacement)[keyof typeof BannerPlacement];
