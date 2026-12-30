import { Numbers, type RequestMapper } from '@shared-kernel/core';
import type { NotificationsQueryDto } from '@infrastructure/notifications/dtos/notifications-query-dto';

/** A 1-based page of the feed. */
interface NotificationsPageRequest {
  page: number;
  pageSize: number;
}

/** A 1-based page → the endpoint's `limit` / `offset` query. */
export const toNotificationsQuery: RequestMapper<NotificationsPageRequest, NotificationsQueryDto> = ({ page, pageSize }) => ({
  limit: pageSize,
  offset: (page - Numbers.one) * pageSize,
});
