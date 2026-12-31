import type { Failure, Result } from '@shared-kernel/core';
import type { Page } from '@domain/common/page';
import type { PageDto } from '@infrastructure/network/paging/page-dto';
import { readableItems } from '@infrastructure/network/paging/readable-items';

/**
 * Any `PageResult` envelope → `Page<T>`, mapping each item with `mapItem`.
 *
 * @remarks
 * - **An unreadable item is skipped, not fatal** — one odd row must not empty
 *   a list.
 * - **`hasMore` is `page * pageSize < total`**, the backend's own counts, so a
 *   skipped row cannot make the list look finished.
 */
export const toPage = <D, T>(dto: PageDto<D>, mapItem: (item: D) => Result<T, Failure>): Page<T> => ({
  items: readableItems(dto.items, mapItem),
  total: dto.total,
  page: dto.page,
  pageSize: dto.pageSize,
  hasMore: dto.page * dto.pageSize < dto.total,
});
