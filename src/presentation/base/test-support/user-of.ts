import { Email } from '@domain/common/email';
import { UserEntity } from '@domain/auth/user-entity';

/** A valid signed-in user for a component test; throws if the fixture itself is invalid. */
export const userOf = (displayName: string = 'Ada Lovelace', photoUrl?: string): UserEntity => {
  const email = Email.create('cook@example.com');
  if (!email.ok) throw new Error('fixture email invalid');
  const user = UserEntity.create({ id: 'user-1', email: email.value, displayName, ...(photoUrl === undefined ? {} : { photoUrl }) });
  if (!user.ok) throw new Error('fixture user invalid');
  return user.value;
};
