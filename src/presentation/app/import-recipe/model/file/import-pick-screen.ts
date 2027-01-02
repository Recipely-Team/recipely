/** What the import screen already holds when a picker opens; kept so a restart does not lose it. */
export interface ImportPickScreen {
  /** The photo pages picked so far, in reading order. */
  pageUris: readonly string[];
  note: string;
}
