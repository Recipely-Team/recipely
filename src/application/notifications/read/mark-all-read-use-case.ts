import type { Failure, Result } from '@shared-kernel/core';
import type { NotificationRepositoryInterface } from '@domain/notifications/notification-repository-interface';

/** Marks every notification for the current user as read in a single request. */
export class MarkAllReadUseCase {
  constructor(private readonly repo: NotificationRepositoryInterface) {}

  execute(): Promise<Result<void, Failure>> {
    return this.repo.markAllRead();
  }
}
