import { toShoppingAddResult } from '@infrastructure/shopping/to-shopping-add-result';
import { toShoppingItem } from '@infrastructure/shopping/to-shopping-item';
import type { ShoppingItemDto } from '@infrastructure/shopping/dtos/shopping-item-dto';

const line = (overrides: Partial<ShoppingItemDto> = {}): ShoppingItemDto => ({
  id: 's1', label: 'Süt', quantity: 1, unit: 'l', recipeId: null, recipeName: null, checked: false, position: 0,
  createdAt: '2026-12-20T10:00:00.000Z', updatedAt: '2026-12-21T10:00:00.000Z', ...overrides,
});

describe('toShoppingItem', () => {
  it('maps the line', () => {
    const result = toShoppingItem(line());

    expect(result.ok && [result.value.id, result.value.label, result.value.quantity, result.value.unit]).toEqual(['s1', 'Süt', 1, 'l']);
  });

  it('keeps the line when its timestamps do not parse, since they are informational', () => {
    const result = toShoppingItem(line({ createdAt: 'yesterday-ish' }));

    expect(result.ok && result.value.label).toBe('Süt');
  });

  it('keeps who added it, and reads a server that does not say', () => {
    const named = toShoppingItem(line({ addedBy: 'u2' }));
    const unnamed = toShoppingItem(line());
    expect([named.ok && named.value.addedBy, unnamed.ok && unnamed.value.addedBy]).toEqual(['u2', null]);
  });

  it('refuses a blank label', () => {
    expect(toShoppingItem(line({ label: '' })).ok).toBe(false);
  });
});

describe('toShoppingAddResult', () => {
  it('skips an unreadable row but keeps the others and the server counts', () => {
    const result = toShoppingAddResult({ items: [line(), line({ id: 's2', label: '' }), line({ id: 's3', label: 'Yumurta' })], added: 2, merged: 1 });

    expect(result.ok && [result.value.items.map((i) => i.id), result.value.added, result.value.merged]).toEqual([['s1', 's3'], 2, 1]);
  });
});
