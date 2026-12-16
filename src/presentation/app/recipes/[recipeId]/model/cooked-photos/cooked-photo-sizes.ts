import { aspectRatios, layoutSizes, scale } from '@presentation/base/theme';

/** Measurements of the cooked photos section, as its board draws them. */
export const cookedPhotoSizes = {
  /** A tile in the phone's strip. */
  tileWidth: scale(124),
  /** The narrowest a tile gets in the web grid before a column is dropped. */
  gridTileMin: scale(132),
  photoRatio: aspectRatios.pagePortrait,
  /** The picked photo in the add sheet. */
  sheetPhotoMaxWidth: scale(260),
  /** The viewer as a dialog on a wide window. */
  viewerMaxWidth: scale(560),
  /** The most of the window's height the dialog's photo takes. */
  viewerPhotoHeightShare: 0.6,
  sheetMaxWidth: layoutSizes.dialogMaxWidth,
  /** Two sheet buttons share a row until large text needs them stacked. */
  sheetButtonMin: scale(130),
} as const;
