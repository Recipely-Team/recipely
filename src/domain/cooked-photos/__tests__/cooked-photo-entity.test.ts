import { CookedPhotoEntity } from '@domain/cooked-photos/cooked-photo-entity';
import { cookedPhotoOf } from '@domain/cooked-photos/__fixtures__/cooked-photo-of';

describe('CookedPhotoEntity', () => {
  it('belongs to the cook who added it, never to a guest', () => {
    const photo = cookedPhotoOf({ cookId: 'u1' });
    expect(photo.isCookedBy('u1')).toBe(true);
    expect(photo.isCookedBy('u2')).toBe(false);
    expect(photo.isCookedBy(null)).toBe(false);
  });

  it.each(['id', 'url', 'cookId'] as const)('refuses a blank %s', (field) => {
    const props = { id: 'p', url: 'u', recipeId: 'r', cookId: 'c', cookDisplayName: 'Elif', cookPhotoUrl: null, createdAt: new Date('2026-06-15T12:00:00.000Z') };
    expect(CookedPhotoEntity.create({ ...props, [field]: ' ' }).ok).toBe(false);
  });
});
