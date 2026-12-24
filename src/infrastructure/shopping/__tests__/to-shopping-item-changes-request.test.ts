import { toShoppingItemChangesRequest } from '@infrastructure/shopping/to-shopping-item-changes-request';

describe('toShoppingItemChangesRequest', () => {
  it('sends an empty body when nothing changed, so the PATCH cannot overwrite what the user did not touch', () => {
    expect(toShoppingItemChangesRequest({})).toEqual({});
  });

  it('sends only the label when only it changed', () => {
    expect(toShoppingItemChangesRequest({ label: 'Süt' })).toEqual({ label: 'Süt' });
  });

  it('sends a cleared amount and a cleared unit as null, and an unchecked box as false', () => {
    expect(toShoppingItemChangesRequest({ quantity: null, unit: null, checked: false })).toEqual({ quantity: null, unit: null, checked: false });
  });

  it('sends every field when all changed', () => {
    expect(toShoppingItemChangesRequest({ label: 'Yumurta', quantity: 6, unit: 'adet', checked: true })).toEqual({
      label: 'Yumurta', quantity: 6, unit: 'adet', checked: true,
    });
  });
});
