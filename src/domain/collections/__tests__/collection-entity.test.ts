import { ValidationFailure } from '@core/failure';
import { CollectionEntity } from '@domain/collections/collection-entity';
import type { CollectionEntityProps } from '@domain/collections/collection-entity-props';
import { CollectionName } from '@domain/collections/collection-name';

const props = (overrides: Partial<CollectionEntityProps> = {}): CollectionEntityProps => ({
  id: 'c-1', name: 'Weeknight', recipeCount: 3, covers: ['a.jpg'], createdAt: new Date('2026-12-20T10:00:00.000Z'), ...overrides,
});

describe('CollectionEntity.create', () => {
  it('builds a collection from valid props', () => {
    const created = CollectionEntity.create(props());
    expect(created.ok).toBe(true);
    if (created.ok) expect(created.value).toMatchObject({ id: 'c-1', name: 'Weeknight', recipeCount: 3 });
  });

  it('returns ValidationFailure on id when the id is blank', () => {
    const created = CollectionEntity.create(props({ id: '  ' }));
    expect(created.ok).toBe(false);
    if (!created.ok) {
      expect(created.failure).toBeInstanceOf(ValidationFailure);
      expect(created.failure.field).toBe('id');
    }
  });

  it('returns ValidationFailure on name when the name is blank', () => {
    const created = CollectionEntity.create(props({ name: ' ' }));
    expect(created.ok).toBe(false);
    if (!created.ok) {
      expect(created.failure).toBeInstanceOf(ValidationFailure);
      expect(created.failure.field).toBe('name');
    }
  });
});

describe('CollectionEntity.isNamed', () => {
  const nameOf = (raw: string): CollectionName => {
    const name = CollectionName.create(raw);
    if (!name.ok) throw new Error(name.failure.message);
    return name.value;
  };

  it('finds "desserts" when the collection is called "Desserts"', () => {
    const created = CollectionEntity.create(props({ name: 'Desserts' }));
    expect(created.ok && created.value.isNamed(nameOf('  desserts '))).toBe(true);
  });

  it('does not match a different name', () => {
    const created = CollectionEntity.create(props({ name: 'Desserts' }));
    expect(created.ok && created.value.isNamed(nameOf('Dessert'))).toBe(false);
  });
});
