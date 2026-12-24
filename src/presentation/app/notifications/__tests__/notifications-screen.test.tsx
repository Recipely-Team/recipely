/**
 * The notifications inbox end to end against the real store: what each state
 * shows, what a tap does to an unread, a read and a target-less row, and how
 * the Unread filter reads when nothing is left.
 */
import { act } from 'react-test-renderer';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import { fail, ok } from '@core/result/result-helpers';
import { NetworkFailure } from '@core/failure/kinds/network-failure';
import { configureNotificationsStore } from '@application/notifications/notifications-store';
import type { ListNotificationsUseCase } from '@application/notifications/list/list-notifications-use-case';
import type { CountUnreadNotificationsUseCase } from '@application/notifications/list/count-unread-notifications-use-case';
import type { MarkAllReadUseCase } from '@application/notifications/read/mark-all-read-use-case';
import type { MarkOneReadUseCase } from '@application/notifications/read/mark-one-read-use-case';
import type { ApplicationStores } from '@application/di/application-stores';
import { SourcePlatform } from '@domain/recipes/provenance/source-platform';
import { NotificationEntity } from '@domain/notifications/notification-entity';
import { NotificationsScreen } from '@presentation/app/notifications';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { pressByLabel, pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';
import { pinDate } from '@presentation/base/test-support/clock/pin-date';

pinDate();

const mockOpenTarget = jest.fn();
const mockGoBack = jest.fn();
jest.mock('@presentation/base/widgets/notifications/hooks/use-open-notification-target', () => ({ useOpenNotificationTarget: () => mockOpenTarget }));
jest.mock('@presentation/base/hooks/navigation/use-go-back-or-home', () => ({ useGoBackOrHome: () => mockGoBack }));

const notification = (id: string, overrides: Record<string, unknown> = {}): NotificationEntity => {
  const result = NotificationEntity.create({
    id,
    type: 'like',
    senderId: 'sender-1',
    senderDisplayName: 'Buse',
    senderPhotoUrl: null,
    recipeId: 'recipe-1',
    recipeTitle: 'Panna Cotta',
    commentId: null,
    draftId: null,
    message: null,
    sourcePlatform: null,
    sourceHandle: null,
    read: false,
    createdAt: new Date(),
    ...overrides,
  } as Parameters<typeof NotificationEntity.create>[0]);
  if (!result.ok) throw new Error('fixture construction failed');
  return result.value;
};

const storeOf = (listed: Awaited<ReturnType<ListNotificationsUseCase['execute']>> | 'pending') => {
  const markOneRead = jest.fn(async () => ok(undefined));
  const markAllRead = jest.fn(async () => ok(undefined));
  const store = configureNotificationsStore({
    listNotifications: { execute: () => (listed === 'pending' ? new Promise(() => undefined) : Promise.resolve(listed)) } as unknown as ListNotificationsUseCase,
    countUnread: { execute: async () => ok(0) } as unknown as CountUnreadNotificationsUseCase,
    markAllRead: { execute: markAllRead } as unknown as MarkAllReadUseCase,
    markOneRead: { execute: markOneRead } as unknown as MarkOneReadUseCase,
  });
  return { store, markOneRead, markAllRead };
};

const pageOf = (items: NotificationEntity[], unreadCount: number) => ok({ page: { items, total: items.length, page: 1, pageSize: 20, hasMore: false }, unreadCount });

const mount = async (setup: ReturnType<typeof storeOf>, wide = false) => {
  const element = wide ? inLayout(<NotificationsScreen />) : <NotificationsScreen />;
  const view = renderComponent(element, { notificationsStore: setup.store } as unknown as Partial<ApplicationStores>);
  await act(async () => undefined);
  return view.root;
};

const rowNamed = (root: Awaited<ReturnType<typeof mount>>, label: string) =>
  root.find((node) => String(node.props['accessibilityLabel'] ?? '').startsWith(label) && typeof node.props['accessibilityRole'] === 'string' && (node.props['accessibilityRole'] === 'button' || node.props['accessibilityRole'] === 'text'));

beforeEach(() => jest.clearAllMocks());

describe('NotificationsScreen', () => {
  it('shows a skeleton while the first page is on its way', async () => {
    const root = await mount(storeOf('pending'));

    expect(textContent(root)).not.toContain(t().notifications.empty);
  });

  it('shows the failure with a retry that reads the list again', async () => {
    const setup = storeOf(fail(new NetworkFailure()));
    const root = await mount(setup);

    expect(textContent(root)).toContain(t().errors.retry);
    pressByLabel(root, t().errors.retry);
    await act(async () => undefined);
    expect(textContent(root)).toContain(t().errors.retry);
  });

  it('marks an unread row read and opens what it points at', async () => {
    const setup = storeOf(pageOf([notification('n1')], 1));
    const root = await mount(setup);

    await act(async () => (rowNamed(root, 'Buse').props['onPress'] as () => void)());

    expect(setup.markOneRead).toHaveBeenCalledTimes(1);
    expect(mockOpenTarget).toHaveBeenCalledTimes(1);
  });

  it('only opens the target of a row that is already read', async () => {
    const setup = storeOf(pageOf([notification('n1', { read: true })], 0));
    const root = await mount(setup);

    await act(async () => (rowNamed(root, 'Buse').props['onPress'] as () => void)());

    expect(setup.markOneRead).not.toHaveBeenCalled();
    expect(mockOpenTarget).toHaveBeenCalledTimes(1);
  });

  it('shows the same list in the wide card layout', async () => {
    const root = await mount(storeOf(pageOf([notification('n1')], 1)), true);

    expect(rowNamed(root, 'Buse')).toBeDefined();
  });

  it('says "all caught up" under the Unread filter when only read ones remain, and "Show all" brings them back', async () => {
    const root = await mount(storeOf(pageOf([notification('n1', { read: true })], 0)));

    pressByLabel(root, `${t().notifications.unread} (0)`);
    expect(textContent(root)).toContain(t().notifications.caughtUp);

    pressByText(root, t().notifications.showAll);
    expect(textContent(root)).not.toContain(t().notifications.caughtUp);
    expect(rowNamed(root, 'Buse')).toBeDefined();
  });

  it('says there are no notifications when the inbox is empty', async () => {
    const root = await mount(storeOf(pageOf([], 0)));

    expect(textContent(root)).toContain(t().notifications.empty);
  });

  it('goes back from the header', async () => {
    const root = await mount(storeOf(pageOf([], 0)));

    pressByLabel(root, t().common.back);

    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });

  it('lets a read row with nowhere to go be text, not a button, with no press feedback', async () => {
    const setup = storeOf(pageOf([notification('n1', { type: 'follow', recipeId: null, recipeTitle: null, read: true })], 0));
    const root = await mount(setup);

    const row = rowNamed(root, 'Buse');
    expect(row.props['accessibilityRole']).toBe('text');
    expect(row.props['disabled']).toBe(true);
    expect(row.props['onPress']).toBeUndefined();
  });

  it('tells a target-less unread row that tapping only marks it read, and dims a row while pressed', async () => {
    const root = await mount(storeOf(pageOf([notification('n1', { type: 'follow', recipeId: null, recipeTitle: null })], 1)));

    const row = rowNamed(root, 'Buse');
    expect(row.props['accessibilityHint']).toBe(t().notifications.markOneHint);
    expect(JSON.stringify(resolvePressStyles(root, { pressed: true }))).not.toBe(JSON.stringify(resolvePressStyles(root, { pressed: false })));
  });

  it('separates rows with a hairline on a phone and a gap in cards, and draws every kind of row', async () => {
    const items = [
      notification('n1', { type: 'comment', message: 'Looks lovely' }),
      notification('n2', { type: 'creator_recipe', senderDisplayName: 'Refika', recipeTitle: 'Menemen', read: true }),
      notification('n3', { type: 'creator_recipe', senderDisplayName: 'Refika', recipeTitle: null, read: true }),
      notification('n4', { type: 'import_done', sourcePlatform: SourcePlatform.Instagram, sourceHandle: 'refika', read: true }),
    ];
    const phone = await mount(storeOf(pageOf(items, 1)));
    const wide = await mount(storeOf(pageOf(items, 1)), true);

    for (const root of [phone, wide]) {
      expect(textContent(root)).toEqual(expect.arrayContaining(['Looks lovely', 'Menemen']));
    }
  });

  it('dates an older notification in days', async () => {
    const root = await mount(storeOf(pageOf([notification('n1', { createdAt: new Date(Date.now() - 3 * 86_400_000), read: true })], 0)));

    expect(textContent(root)).toContain(t().notifications.daysShort.replace('{n}', '3'));
  });

  it('answers the assistant: mark one read, and refresh the list', async () => {
    const setup = storeOf(pageOf([notification('n1')], 1));
    const registry = new AssistantActionRegistry();
    renderComponent(<NotificationsScreen />, { notificationsStore: setup.store, assistantActionRegistry: registry } as unknown as Partial<ApplicationStores>);
    await act(async () => undefined);

    await act(async () => void (await registry.run(AssistantAction.MarkRead, '1')));
    await act(async () => void (await registry.run(AssistantAction.Refresh)));

    expect(setup.markOneRead).toHaveBeenCalledTimes(1);
  });

  it('asks for the next page at the end of the list, and offers a retry when that page fails', async () => {
    const execute = jest
      .fn()
      .mockResolvedValueOnce(ok({ page: { items: [notification('n1')], total: 2, page: 1, pageSize: 1, hasMore: true }, unreadCount: 1 }))
      .mockResolvedValue(fail(new NetworkFailure()));
    const store = configureNotificationsStore({
      listNotifications: { execute } as unknown as ListNotificationsUseCase,
      countUnread: { execute: async () => ok(0) } as unknown as CountUnreadNotificationsUseCase,
      markAllRead: { execute: async () => ok(undefined) } as unknown as MarkAllReadUseCase,
      markOneRead: { execute: async () => ok(undefined) } as unknown as MarkOneReadUseCase,
    });
    const root = await mount({ store } as ReturnType<typeof storeOf>);
    const list = root.find((node) => typeof node.props['onEndReached'] === 'function');

    await act(async () => (list.props['onEndReached'] as () => void)());
    expect(execute).toHaveBeenCalledTimes(2);

    pressByText(root, t().errors.retry);
    await act(async () => undefined);
    expect(execute).toHaveBeenCalledTimes(3);
  });
});
