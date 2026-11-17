import { scale } from '@presentation/base/theme/tokens/scale';

/**
 * Measurements only the wide web Profile uses (Board · Profile, web; specs/profile-web-rn-spec.md).
 *
 * @remarks
 * - **`twoColumnMinWidth`**: at 860 and below the prototype stacks the identity
 *   card over the settings; above it they sit side by side.
 * - **The card sticks at `pageTop`**: the page scrolls below the web header,
 *   so the prototype's 88 (header plus 20) would double-count the header.
 */
export const profileWebMetrics = {
  twoColumnMinWidth: 861,
  leftColumnWidth: scale(320),
  columnGap: scale(32),
  cardRadius: scale(22),
  cardPaddingVertical: scale(28),
  pageTop: scale(36),
  signOutHeight: scale(42),
  modeControlMinWidth: scale(240),
  helpCopyMinWidth: scale(200),
  helpButtonHeight: scale(42),
} as const;
