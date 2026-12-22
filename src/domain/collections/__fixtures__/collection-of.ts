import { CollectionEntity } from '@domain/collections/collection-entity';
import type { CollectionEntityProps } from '@domain/collections/collection-entity-props';

/** A valid collection for a test, with only the fields the test is about overridden. */
export const collectionOf = (overrides: Partial<CollectionEntityProps> = {}): CollectionEntity => {
  const created = CollectionEntity.create({
    id: 'c-1', name: 'Weeknight', recipeCount: 0, covers: [], createdAt: new Date('2026-12-20T10:00:00.000Z'), ...overrides,
  });
  if (!created.ok) throw new Error(created.failure.message);
  return created.value;
};
