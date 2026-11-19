import type { GameToHost } from '@presentation/app/games/play/model/game-to-host';

/** Shared by the native (`game-frame.tsx`) and web (`game-frame.web.tsx`) frames (rule 13). */
export interface GameFrameProps {
  /** The game's launch address (its origin + the token/guest fragment). Nothing outside that origin may load. */
  url: string;
  /** The `launch` payload sent once the game says `ready` (the frame stamps the session id then). */
  launch: Readonly<Record<string, unknown>>;
  /** Increments to ask the frame to reload (after an error). */
  reloadKey: number;
  onMessage: (m: GameToHost) => void;
  onLoadError: () => void;
}
