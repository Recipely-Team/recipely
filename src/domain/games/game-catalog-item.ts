import type { GameOrientationType } from '@domain/games/game-orientation';

/**
 * One game the hub lists, as the backend's catalogue describes it (`GET /games`), already in the
 * reader's language. The game itself is hosted on its own origin (`url`); a new game reaches every
 * installed app through the catalogue, with no app release.
 */
export interface GameCatalogItem {
  readonly id: string;
  /** The game's own https origin; the player only ever loads pages from it. */
  readonly url: string;
  readonly orientation: GameOrientationType;
  readonly coverUrl: string;
  readonly name: string;
  readonly blurb: string;
  readonly kind: string;
}
