import { ValueConstants } from '@core/constants';
import { GroceryAisle, type GroceryAisleType } from '@domain/meal-plan/shopping/grocery-aisle';
import { classifyGrocery } from '@domain/meal-plan/shopping/classify-grocery';
import type { ShoppingItemEntity } from '@domain/shopping/items/shopping-item-entity';

/** The headings the list is read under. */
interface ShoppingSectionTitles {
  aisles: Readonly<Record<GroceryAisleType, string>>;
  completed: string;
}

interface ShoppingSection {
  key: string;
  title: string;
  lines: readonly ShoppingItemEntity[];
}

const COMPLETED = 'completed';

/**
 * The shopping list as it is walked in a shop: what is still to buy, aisle by
 * aisle, then everything already ticked. A section with nothing in it is left out.
 */
export const shoppingSections = (items: readonly ShoppingItemEntity[], titles: ShoppingSectionTitles): ShoppingSection[] => {
  const byAisle = new Map<GroceryAisleType, ShoppingItemEntity[]>();
  for (const item of items) {
    if (item.checked) continue;
    const { aisle } = classifyGrocery(item.label);
    byAisle.set(aisle, [...(byAisle.get(aisle) ?? []), item]);
  }
  return [
    ...Object.values(GroceryAisle).map((aisle) => ({ key: aisle, title: titles.aisles[aisle], lines: byAisle.get(aisle) ?? [] })),
    { key: COMPLETED, title: titles.completed, lines: items.filter((item) => item.checked) },
  ].filter((section) => section.lines.length > ValueConstants.zero);
};
