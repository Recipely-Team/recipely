/** Where a picked photo stands before it is on the recipe. */
export const CookedPhotoDraftStatus = {
  Ready: 'ready',
  Checking: 'checking',
  /** The server will not show this picture; only another one helps. */
  Rejected: 'rejected',
  /** Not shared for another reason; the same picture can be tried again. */
  Failed: 'failed',
} as const;

export type CookedPhotoDraftStatusType = (typeof CookedPhotoDraftStatus)[keyof typeof CookedPhotoDraftStatus];
