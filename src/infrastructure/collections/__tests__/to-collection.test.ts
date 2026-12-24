import { toCollection, toCollectionChoice } from '@infrastructure/collections/to-collection';

const dto = { id: 'c-1', name: 'Hafta içi', recipeCount: 2, covers: ['a.jpg'], createdAt: '2026-12-20T10:00:00.000Z' };

describe('toCollection', () => {
  it('refuses a blank name, so a corrupt row never reaches the list', () => {
    expect(toCollection({ ...dto, name: '   ' }).ok).toBe(false);
  });
});

describe('toCollectionChoice', () => {
  it('reads hasRecipe true as the recipe already being in the collection', () => {
    const result = toCollectionChoice({ ...dto, hasRecipe: true });

    expect(result.ok && result.value.holdsRecipe).toBe(true);
  });

  it('reads a missing hasRecipe as not holding it', () => {
    const result = toCollectionChoice(dto);

    expect(result.ok && result.value.holdsRecipe).toBe(false);
  });

  it('passes the failure through for an unreadable collection', () => {
    expect(toCollectionChoice({ ...dto, name: '' }).ok).toBe(false);
  });
});
