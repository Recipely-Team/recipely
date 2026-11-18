import { GameLinks } from '@infrastructure/constants/games';

/**
 * The games the hub lists, in order, with the copy section each one uses.
 * The hosting details (URL, orientation) stay in `GameLinks`; each cover is `<url>/cover.jpg`.
 */
export const GameEntries = [
  { link: GameLinks.tinyDiner, copy: 'tinyDiner' },
  { link: GameLinks.kitchenDash, copy: 'kitchenDash' },
  { link: GameLinks.catchAndCook, copy: 'catchAndCook' },
] as const;
