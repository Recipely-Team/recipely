/**
 * The wardrobe's sizes, from Board · Chef (ChefWardrobeScreen).
 *
 * @remarks
 * - **Large text** (font scale above `largeTextScale`) shrinks the preview and
 *   drops a grid column so names never truncate.
 */
export const WardrobeMetrics = {
  previewPhone: 210,
  previewLargeText: 170,
  previewWide: 280,
  previewPanelWide: 360,
  tileChefPhone: 84,
  tileChefWide: 104,
  tileArtPhone: 104,
  tileArtWide: 124,
  columnsPhone: 3,
  columnsPhoneLargeText: 2,
  columnsWide: 4,
  columnsWideLargeText: 3,
  largeTextScale: 1.2,
} as const;
