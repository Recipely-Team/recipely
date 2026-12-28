/** Tells a write that began in one session whether that session is still going. */
export interface SessionEndCounterInterface {
  /** How many sessions ended since the app started. */
  endedSessions(): number;
}
