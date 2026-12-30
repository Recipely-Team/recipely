import type { Failure, Result } from 'shared-kernel';
import type { GameSession } from '@domain/games/game-session';

/** Opens a game session on Recipely's server for the signed-in user. */
export interface GameSessionRepositoryInterface {
  open(gameId: string): Promise<Result<GameSession, Failure>>;
}
