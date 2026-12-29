import type { ShoppingItemEntity } from '@domain/shopping/items/shopping-item-entity';

/** One row of the list: a section's heading (an aisle, "Completed") or a line. */
export type ShoppingRow =
  | { kind: 'heading'; key: string; title: string; count: number }
  | { kind: 'item'; key: string; item: ShoppingItemEntity };
