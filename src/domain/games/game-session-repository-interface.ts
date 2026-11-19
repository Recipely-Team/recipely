import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import type { GameSession } from '@domain/games/game-session';

/** Opens a game session on Recipely's server for the signed-in user. */
export interface GameSessionRepositoryInterface {
  open(gameId: string): Promise<Result<GameSession, Failure>>;
}
