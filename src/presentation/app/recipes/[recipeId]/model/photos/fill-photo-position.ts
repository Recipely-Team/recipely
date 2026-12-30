import { Numbers } from '@shared-kernel/core';

const INDEX_SLOT = '{i}';
const TOTAL_SLOT = '{n}';

/** Fills a "{i} of {n}" template with a zero-based index, shown one-based. */
export const fillPhotoPosition = (template: string, index: number, total: number): string =>
  template.replace(INDEX_SLOT, String(index + Numbers.one)).replace(TOTAL_SLOT, String(total));
