import type { Result } from '@core/result/result';
import { ok } from '@core/result/result-helpers';
import type { Failure } from '@core/failure';
import type { GameSession } from '@domain/games/game-session';
import type { GameSessionRepositoryInterface } from '@domain/games/game-session-repository-interface';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';
import { ApiRoutes } from '@infrastructure/constants/api/api-routes';
import type { GameSessionDto } from '@infrastructure/games/dtos/game-session-dto';

/** Game sessions on the backend (`/games/:gameId/session`). */
export class GameSessionRepository implements GameSessionRepositoryInterface {
  constructor(private readonly http: AxiosHttpClient) {}

  async open(gameId: string): Promise<Result<GameSession, Failure>> {
    const result = await this.http.post<GameSessionDto>(ApiRoutes.games.session(gameId), {});
    return result.ok ? ok({ token: result.value.token, expiresIn: result.value.expiresIn }) : result;
  }
}
