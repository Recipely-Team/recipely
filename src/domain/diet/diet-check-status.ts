/** What a diet makes of a recipe. There is no "safe": the reading can miss things. */
export const DietCheckStatus = {
  /** The person avoids nothing, so there is nothing to say. */
  NotAsked: 'notAsked',
  /** The server could not read the ingredients. */
  Unread: 'unread',
  NothingFound: 'nothingFound',
  Found: 'found',
} as const;
