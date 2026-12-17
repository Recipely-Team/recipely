/** What Expo's script loader says when a page's file does not arrive. */
const MISSING_FILE = /^Loading module .+ failed/;

/** True when the web could not fetch a page's own file, which is a connection problem and not a crash. */
export const isMissingPageError = (error: unknown): boolean =>
  error instanceof Error && MISSING_FILE.test(error.message);
