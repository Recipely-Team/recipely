/** Where the games catalogue is: being fetched, in hand, or unreachable with nothing to show. */
export const GamesCatalogStatus = {
  Loading: 'loading',
  Loaded: 'loaded',
  Failed: 'failed',
} as const;
