import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import type { GameSession } from '@domain/games/game-session';
import type { GameSessionRepositoryInterface } from '@domain/games/game-session-repository-interface';

/** A 10-minute pass into one game for the signed-in user; the game's own server verifies it. */
export class OpenGameSessionUseCase {
  constructor(private readonly sessions: GameSessionRepositoryInterface) {}

  execute(gameId: string): Promise<Result<GameSession, Failure>> {
    return this.sessions.open(gameId);
  }
}
