import { ValidationFailure } from '@core/failure';
import { CollectionLimits } from '@domain/collections/collection-limits';
import { CollectionName } from '@domain/collections/collection-name';

describe('CollectionName.create', () => {
  it('trims the ends and folds inner runs of space the way the server does', () => {
    const name = CollectionName.create('  Sunday \t  baking \n ');
    expect(name.ok && name.value.value).toBe('Sunday baking');
  });

  it('returns ValidationFailure on the name field when the name is only spaces', () => {
    const name = CollectionName.create(' \t\n ');
    expect(name.ok).toBe(false);
    if (!name.ok) {
      expect(name.failure).toBeInstanceOf(ValidationFailure);
      expect(name.failure.field).toBe('name');
    }
  });

  it('accepts a name of exactly the maximum length', () => {
    expect(CollectionName.create('a'.repeat(CollectionLimits.nameMaxLength)).ok).toBe(true);
  });

  it('refuses a name one character over the maximum length', () => {
    const name = CollectionName.create('a'.repeat(CollectionLimits.nameMaxLength + 1));
    expect(name.ok).toBe(false);
    if (!name.ok) expect(name.failure).toBeInstanceOf(ValidationFailure);
  });

  it('measures the length after cleaning, so padding does not push a valid name over', () => {
    expect(CollectionName.create(`   ${'a'.repeat(CollectionLimits.nameMaxLength)}   `).ok).toBe(true);
  });

  it('is equal to another name that cleans to the same text', () => {
    const a = CollectionName.create('Sunday  baking');
    const b = CollectionName.create(' Sunday baking ');
    expect(a.ok && b.ok && a.value.equals(b.value)).toBe(true);
  });
});
