/** Games hub measurements that belong to this page only. */
export const GamesMetrics = {
  /** The card's art panel keeps a wide picture shape at every width. */
  artAspect: 16 / 7,
  /** Covers fade in as they arrive. */
  coverFadeMs: 180,
  /** A wide window shows the cards in two columns. */
  columnsWide: 2,
  /** A game that has not said `ready` by then is shown as failed, with a retry (a blocked frame never errors). */
  loadTimeoutMs: 20_000,
} as const;
