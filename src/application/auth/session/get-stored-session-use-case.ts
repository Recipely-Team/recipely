import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import type { AuthSessionEntity } from '@domain/auth/auth-session-entity';
import type { AuthRepositoryInterface } from '@domain/auth/auth-repository-interface';

/**
 * The session saved on this device, read without the network.
 *
 * @remarks
 * - **Why it exists.** Start-up drew nothing until the auth status settled, and
 *   with an expired access token settling meant a refresh round trip: 7-10 s of
 *   splash on a slow connection, a timeout offline (docs/regressions.md). A
 *   saved session lets the app open signed in at once; the HTTP client renews
 *   the token on the first 401.
 * - **Expired is still returned**: the access token's age is the client's
 *   business, not a reason to show a signed-in user as a guest.
 */
export class GetStoredSessionUseCase {
  constructor(private readonly repo: AuthRepositoryInterface) {}

  execute(): Promise<Result<AuthSessionEntity | null, Failure>> {
    return this.repo.getStoredSession();
  }
}
