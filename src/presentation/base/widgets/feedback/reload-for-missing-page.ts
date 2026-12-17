/** Only the web fetches pages one by one; an installed app carries them all. */
export const reloadForMissingPage = (..._asked: [error: unknown, wasAsked: boolean]): boolean => false;
