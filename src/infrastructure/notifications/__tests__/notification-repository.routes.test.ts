import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import { withHttpVerbs } from '@infrastructure/network/http/__fixtures__/with-http-verbs';
import { NotificationRepository } from '@infrastructure/notifications/notification-repository';
import { DevicePlatform } from '@domain/notifications/device-platform';

interface Call { method?: string; url?: string; data?: unknown; params?: unknown }

const answering = (answer: Result<unknown, unknown>) => {
  const calls: Call[] = [];
  const http = withHttpVerbs(jest.fn((config: Call) => { calls.push(config); return Promise.resolve(answer); }));
  return { repo: new NotificationRepository(http), calls };
};

const ITEM = {
  id: 'n1', type: 'like', senderId: 's1', senderDisplayName: 'Ayşe', senderPhotoUrl: null, recipeId: 'r1', recipeTitle: 'Çorba',
  read: false, createdAt: '2026-09-28T12:00:00Z',
};

describe('NotificationRepository', () => {
  it('asks for the requested page and carries the unread count', async () => {
    const { repo, calls } = answering(ok({ items: [ITEM], total: 41, unreadCount: 3 }));

    const result = await repo.list(2, 20);

    expect(calls[0]?.params).toMatchObject({ limit: 20, offset: 20 });
    expect(result.ok && [result.value.unreadCount, result.value.page.page, result.value.page.items[0]?.id]).toEqual([3, 2, 'n1']);
  });

  it('reads a notification with no message, comment or draft as having none', async () => {
    const { repo } = answering(ok({ items: [ITEM], total: 1, unreadCount: 1 }));

    const result = await repo.list(1, 20);

    expect(result.ok && result.value.page.items[0]).toMatchObject({ message: null, commentId: null });
  });

  it('marks everything read', async () => {
    const { repo, calls } = answering(ok(undefined));

    expect((await repo.markAllRead()).ok).toBe(true);
    expect(calls[0]).toMatchObject({ method: 'POST', url: '/me/notifications/read-all' });
  });

  it('marks one read by id', async () => {
    const { repo, calls } = answering(ok(undefined));

    expect((await repo.markOneRead('n1')).ok).toBe(true);
    expect(calls[0]?.url).toContain('n1');
  });

  it('registers a device token with its platform', async () => {
    const { repo, calls } = answering(ok(undefined));

    expect((await repo.registerDeviceToken('tok', DevicePlatform.Android)).ok).toBe(true);
    expect(calls[0]?.data).toEqual({ token: 'tok', platform: DevicePlatform.Android });
  });

  it.each([
    ['list', (r: NotificationRepository) => r.list(1, 20)],
    ['markAllRead', (r: NotificationRepository) => r.markAllRead()],
    ['markOneRead', (r: NotificationRepository) => r.markOneRead('n1')],
    ['registerDeviceToken', (r: NotificationRepository) => r.registerDeviceToken('t', DevicePlatform.Ios)],
  ])('%s passes the network failure through', async (_name, call) => {
    const { repo } = answering(fail(new NetworkFailure('offline')));

    const result = await call(repo);

    expect(!result.ok && result.failure).toBeInstanceOf(NetworkFailure);
  });
});
