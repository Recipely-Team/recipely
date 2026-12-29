import { UserEntity } from '@domain/auth/user-entity';
import { AuthSessionEntity } from '@domain/auth/auth-session-entity';
import { Email } from '@domain/common/email';

const email = (): Email => {
  const r = Email.create('ayse@example.com');
  if (!r.ok) throw new Error('email');
  return r.value;
};
const userOf = (over: Partial<Parameters<typeof UserEntity.create>[0]> = {}) =>
  UserEntity.create({ id: 'u1', email: email(), displayName: 'Ayşe', ...over });

describe('UserEntity.create', () => {
  it.each([['id', { id: ' ' }], ['displayName', { displayName: '' }]])('returns ValidationFailure when %s is blank', (field, over) => {
    const result = userOf(over);

    expect(!result.ok && result.failure.field).toBe(field);
  });

  it('exposes the profile it was built from', () => {
    const result = userOf({ photoUrl: 'https://img/a.png', bio: 'Çorba ustası' });

    expect(result.ok && [result.value.photoUrl, result.value.bio, result.value.email.value]).toEqual(['https://img/a.png', 'Çorba ustası', 'ayse@example.com']);
  });
});

describe('AuthSessionEntity.create', () => {
  const user = (): UserEntity => {
    const r = userOf();
    if (!r.ok) throw new Error('user');
    return r.value;
  };
  const sessionOf = (over: Record<string, unknown> = {}) =>
    AuthSessionEntity.create({ id: 'u1', accessToken: 'a', expiresAt: new Date('2030-01-01'), user: user(), ...over } as Parameters<typeof AuthSessionEntity.create>[0]);

  it.each([['id', { id: '' }], ['accessToken', { accessToken: ' ' }], ['expiresAt', { expiresAt: new Date('nope') }]])(
    'returns ValidationFailure when %s is invalid',
    (field, over) => {
      const result = sessionOf(over);

      expect(!result.ok && result.failure.field).toBe(field);
    },
  );

  it('keeps tokens and expiry when the user is replaced', () => {
    const session = sessionOf({ refreshToken: 'r1' });
    if (!session.ok) throw new Error('session');
    const other = userOf({ displayName: 'Mehmet' });
    if (!other.ok) throw new Error('user');

    const next = session.value.withUser(other.value);

    expect(next.ok && [next.value.user.displayName, next.value.accessToken, next.value.refreshToken]).toEqual(['Mehmet', 'a', 'r1']);
  });
});
