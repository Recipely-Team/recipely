/** `POST /games/:gameId/session` response. */
export interface GameSessionDto {
  token: string;
  expiresIn: number;
  playerId: string;
}
