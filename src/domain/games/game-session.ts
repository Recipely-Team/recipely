/** A short-lived pass into one game, issued by Recipely for the signed-in user. */
export interface GameSession {
  readonly token: string;
  readonly expiresIn: number;
}
