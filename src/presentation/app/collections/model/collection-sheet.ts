/** Which of the collection page's sheets is open. */
export const CollectionSheet = {
  None: 'none',
  Menu: 'menu',
  Rename: 'rename',
  Delete: 'delete',
} as const;

export type CollectionSheetType = (typeof CollectionSheet)[keyof typeof CollectionSheet];
