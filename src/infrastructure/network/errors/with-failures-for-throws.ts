import { fail } from '@shared-kernel/core';
import { DiagnosticMessage } from '@core/failure/diagnostic-message';
import { UnknownFailure } from '@core/failure';

/**
 * The same repository, with every exception in its async methods turned into a `Failure`.
 *
 * @remarks
 * - **Why.** Mappers read the answer the backend promises. An empty body, a proxy's
 *   HTML page or a missing `items` made them throw, the promise rejected, and the
 *   store that awaited it stayed "loading" for good: no error state, no Retry.
 * - **One place instead of a check per mapper.** `registerInfrastructure` wraps every
 *   repository (`check:structure` rule BL), so a new mapper cannot forget.
 * - **Reported, because it is a bug on one side of the wire.** The reported error is
 *   the exception itself: it names the field and never holds what the user typed.
 */
export const withFailuresForThrows = <T extends object>(repository: T, report: (error: unknown) => void): T =>
  new Proxy(repository, {
    get: (target, key) => {
      const member: unknown = Reflect.get(target, key, target);
      if (typeof member !== 'function') return member;
      return (...args: unknown[]): unknown => {
        const answer: unknown = Reflect.apply(member, target, args);
        if (!(answer instanceof Promise)) return answer;
        return answer.catch((error: unknown) => {
          report(error);
          return fail(new UnknownFailure(DiagnosticMessage.network.unreadableAnswer(String(error))));
        });
      };
    },
  });
