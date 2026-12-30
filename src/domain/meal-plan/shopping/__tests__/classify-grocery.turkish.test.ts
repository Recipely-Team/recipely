import { classifyGrocery } from '@domain/meal-plan/shopping/classify-grocery';
import { GroceryAisle } from '@domain/meal-plan/shopping/grocery-aisle';
import { groceryKey } from '@domain/meal-plan/shopping/grocery-key';

/**
 * The dotless "ı" is a letter of its own, not an "i" with a mark, so stripping
 * marks left it in and "patlıcan" never met the keyword "patlican".
 */
describe('a Turkish ingredient spelled with "ı" landed in the Pantry aisle', () => {
  it.each([
    ['Patlıcan', GroceryAisle.Produce],
    ['PATLICAN', GroceryAisle.Produce],
    ['Sarımsak', GroceryAisle.Produce],
    ['Balık', GroceryAisle.Protein],
    ['Kıyma', GroceryAisle.Protein],
    ['Kırmızı toz biber', GroceryAisle.Spices],
  ])('%s is in %s', (name, aisle) => {
    expect(classifyGrocery(name).aisle).toBe(aisle);
  });

  it('treats sıvı yağ as a staple', () => {
    expect(classifyGrocery('Sıvı yağ').isStaple).toBe(true);
  });

  it('gives both spellings one key, so they merge into one line', () => {
    expect(groceryKey('Fındık')).toBe(groceryKey('findik'));
  });
});
