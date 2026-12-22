import { scale } from '@presentation/base/theme/tokens/scale';

/**
 * Collections' measurements (Recipely Prototype → Board · Collections). Shared
 * spacing, radii and type come from the general tokens; these are its own shapes.
 */
export const collectionSizes = {
  /** A tile in the phone strip, which scrolls sideways. */
  tilePhone: scale(120),
  /** A tile on an expanded width, where the strip wraps. */
  tileWide: scale(168),
  /** A Save to row's cover. */
  rowCover: scale(48),
  /** A Save to row's round tick. */
  check: scale(26),
  /** A Save to row's least height: the whole row is the checkbox. */
  rowMinHeight: scale(60),
  /** The empty collection's badge. */
  emptyBadge: scale(64),
  /** The empty collection's message width cap. */
  emptyTextMaxWidth: scale(280),
  /** The Save to dialog's width cap on the web. */
  dialogMaxWidth: 460,
} as const;
