import { CollectionName } from '@domain/collections/collection-name';
import { CollectionEntity } from '@domain/collections/collection-entity';
import type { CollectionEntityProps } from '@domain/collections/collection-entity-props';

/** A valid collection for a test, with only the fields the test is about overridden. */
export const collectionOf = (overrides: Partial<Omit<CollectionEntityProps, 'name'>> & { name?: string } = {}): CollectionEntity => {
  const { name: rawName = 'Weeknight', ...rest } = overrides;
  const name = CollectionName.create(rawName);
  if (!name.ok) throw new Error(name.failure.message);
  const created = CollectionEntity.create({
    id: 'c-1', recipeCount: 0, covers: [], createdAt: new Date('2026-12-20T10:00:00.000Z'), ...rest, name: name.value,
  });
  if (!created.ok) throw new Error(created.failure.message);
  return created.value;
};
