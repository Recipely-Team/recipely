/**
 * What a game opens with. `token` is null for guests or when the session could not be opened (the
 * game then runs as a guest); `guestId` always comes along so a guest who signs in keeps progress.
 */
export interface GameLaunch {
  readonly token: string | null;
  readonly guestId: string | null;
}
