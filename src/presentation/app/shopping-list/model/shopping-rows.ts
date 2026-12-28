import type { shoppingSections } from '@presentation/app/shopping-list/model/shopping-sections';
import type { ShoppingRow } from '@presentation/app/shopping-list/model/shopping-row';

const HEADING_KEY = 'heading:';

/** The sections as one flat list of rows, each section under its heading. */
export const shoppingRows = (sections: ReturnType<typeof shoppingSections>): ShoppingRow[] =>
  sections.flatMap(({ key, title, lines }): ShoppingRow[] => [
    { kind: 'heading', key: `${HEADING_KEY}${key}`, title, count: lines.length },
    ...lines.map((item): ShoppingRow => ({ kind: 'item', key: item.id, item })),
  ]);
