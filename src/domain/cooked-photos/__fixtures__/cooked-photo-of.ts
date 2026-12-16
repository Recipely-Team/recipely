import { CookedPhotoEntity } from '@domain/cooked-photos/cooked-photo-entity';
import type { CookedPhotoEntityProps } from '@domain/cooked-photos/cooked-photo-entity-props';

/** A valid cooked photo for a test, with only the fields the test is about overridden. */
export const cookedPhotoOf = (overrides: Partial<CookedPhotoEntityProps> = {}): CookedPhotoEntity => {
  const created = CookedPhotoEntity.create({
    id: 'p1',
    url: 'https://cdn.example.test/p1.jpg',
    recipeId: 'recipe-1',
    cookId: 'cook-1',
    cookDisplayName: 'Elif K.',
    cookPhotoUrl: null,
    createdAt: new Date(),
    ...overrides,
  });
  if (!created.ok) throw new Error(created.failure.message);
  return created.value;
};
