import { CharConstants, ValueConstants } from '@core/constants';
import type { ShoppingItemEntity } from '@domain/shopping/items/shopping-item-entity';
import type { shoppingSections } from '@presentation/app/shopping-list/model/shopping-sections';
import { shoppingAmountText } from '@domain/shopping/items/shopping-amount-text';

/** The boxes a checklist line starts with; every notes and chat app shows them. */
const OPEN_BOX = '☐';
const TICKED_BOX = '☑';

/** The words the shared text carries around the lines. */
interface ShoppingShareWords {
  title: string;
  decimalMark: string;
}

/**
 * **The shopping list as a checklist to paste anywhere** — a title, then the
 * sections on screen: each aisle as open boxes, "Completed" as ticked ones.
 *
 * @remarks
 * - **Plain text, not a format.** A message, a note or an email all keep
 *   `☐ 2 kg potatoes`; Markdown's `- [ ]` only reads as a box in a few apps.
 */
export const shoppingShareText = (sections: ReturnType<typeof shoppingSections>, words: ShoppingShareWords): string => {
  const line = (item: ShoppingItemEntity): string => {
    const amount = shoppingAmountText(item.quantity, item.unit, words.decimalMark);
    const text = amount.length > ValueConstants.zero ? `${amount}${CharConstants.space}${item.label}` : item.label;
    return `${item.checked ? TICKED_BOX : OPEN_BOX}${CharConstants.space}${text}`;
  };
  return [
    words.title,
    ...sections.flatMap(({ title, lines }) => [CharConstants.empty, title, ...lines.map(line)]),
  ].join(CharConstants.newline);
};
