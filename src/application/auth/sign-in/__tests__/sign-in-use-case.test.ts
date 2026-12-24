import { FakeAuthRepository } from '@application/__fixtures__/fake-auth-repository';
import { SignInUseCase } from '@application/auth/sign-in/sign-in-use-case';
import { FailureCode, UnauthorizedFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { AuthSessionEntity } from '@domain/auth/auth-session-entity';
import { UserEntity } from '@domain/auth/user-entity';
import { Email } from '@domain/common/email';

/** A date far from any real clock reading, so the session is valid whenever the test runs. */
const FUTURE = new Date('2099-01-01T00:00:00.000Z');

const buildSession = (): AuthSessionEntity => {
  const email = Email.create('u@example.com');
  if (!email.ok) throw new Error();
  const user = UserEntity.create({ id: 'u1', email: email.value, displayName: 'U' });
  if (!user.ok) throw new Error();
  const session = AuthSessionEntity.create({
    id: 's1',
    accessToken: 'tok',
    expiresAt: FUTURE,
    user: user.value,
  });
  if (!session.ok) throw new Error();
  return session.value;
};

describe('SignInUseCase', () => {
  it('propagates success from the repository', async () => {
    const session = buildSession();
    const repo = new FakeAuthRepository({ signInResult: ok(session) });
    const useCase = new SignInUseCase(repo);

    const r = await useCase.execute('emilys@example.com', 'emilyspass');

    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value).toBe(session);
  });

  it('propagates failure from the repository', async () => {
    const failure = new UnauthorizedFailure('nope');
    const repo = new FakeAuthRepository({ signInResult: fail(failure) });
    const useCase = new SignInUseCase(repo);

    const r = await useCase.execute('bad@example.com', 'creds');

    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.failure).toBe(failure);
  });

  it('trims the address before it reaches the repository', async () => {
    const calls: string[] = [];
    const repo = new (class extends FakeAuthRepository {
      override signIn(email: string, _password: string) {
        calls.push(email);
        return Promise.resolve(ok(buildSession()));
      }
    })();

    await new SignInUseCase(repo).execute(' u@example.com ', 'pw');

    expect(calls).toEqual(['u@example.com']);
  });

  it('fails a malformed address client-side as a ValidationFailure, without a request', async () => {
    const calls: string[] = [];
    const repo = new (class extends FakeAuthRepository {
      override signIn(email: string, _password: string) {
        calls.push(email);
        return Promise.resolve(ok(buildSession()));
      }
    })();

    const r = await new SignInUseCase(repo).execute('emilys', 'pw');

    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.failure.code).toBe(FailureCode.Validation);
    expect(calls).toEqual([]);
  });
});
