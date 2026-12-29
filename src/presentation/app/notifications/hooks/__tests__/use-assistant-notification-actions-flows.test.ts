import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import type { NotifItem } from '@presentation/base/widgets/notifications/model/notif-item';
import { ListState } from '@presentation/base/hooks/assistant/args/describing/list-state';
import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';
import { useAssistantNotificationActions } from '@presentation/app/notifications/hooks/use-assistant-notification-actions';

const item = (id: string, actor: string, read: boolean, recipeName?: string) => ({ id, actor, read, recipeName }) as unknown as NotifItem;

const ITEMS = [item('n1', 'Ayşe', false, 'Menemen'), item('n2', 'Mehmet', true)];

const mount = (items: NotifItem[] = ITEMS, unreadCount = 1) => {
  const spies = { onMarkAllRead: jest.fn(), onMarkOneRead: jest.fn(), onReload: jest.fn() };
  const { registry } = renderAssistantHook(() =>
    useAssistantNotificationActions({ unreadCount, items, listState: ListState.Ready, ...spies }),
  );
  return { registry, spies };
};

describe('useAssistantNotificationActions', () => {
  it('names each row by who and which recipe, on the screen line and in the full reading', () => {
    const { registry } = mount();

    expect(registry.screenContext).toContain('Ayşe - Menemen');
    expect(registry.screenContext).toContain('unread=1');
    expect(registry.screenReading).toContain('Ayşe - Menemen');
    expect(registry.screenReading).toContain('Mehmet');
    expect(registry.screenReading).toContain('unread=1');
  });

  describe('marking everything read', () => {
    it('marks them and reports none unread', async () => {
      const { registry, spies } = mount();

      expect(await registry.run(AssistantAction.MarkAllRead)).toMatchObject({ ok: true, n: { unread: 0 } });
      expect(spies.onMarkAllRead).toHaveBeenCalledTimes(1);
    });

    it('says the page is not ready, rather than "nothing unread", before anything has loaded', async () => {
      const { registry, spies } = mount([], 0);

      expect(await registry.run(AssistantAction.MarkAllRead)).toMatchObject({ ok: false, error: AssistantActionError.NotReady });
      expect(spies.onMarkAllRead).not.toHaveBeenCalled();
    });

    it('succeeds without asking the server when everything is already read', async () => {
      const { registry, spies } = mount(ITEMS, 0);

      expect(await registry.run(AssistantAction.MarkAllRead)).toMatchObject({ ok: true, n: { unread: 0 } });
      expect(spies.onMarkAllRead).not.toHaveBeenCalled();
    });
  });

  describe('marking one read', () => {
    it('marks the unread one named', async () => {
      const { registry, spies } = mount();

      expect(await registry.run(AssistantAction.MarkRead, 'menemen')).toMatchObject({ ok: true, title: 'Ayşe - Menemen' });
      expect(spies.onMarkOneRead).toHaveBeenCalledWith('n1');
    });

    it('counts an already read one as done, without marking it again', async () => {
      const { registry, spies } = mount();

      expect(await registry.run(AssistantAction.MarkRead, '2')).toMatchObject({ ok: true, title: 'Mehmet' });
      expect(spies.onMarkOneRead).not.toHaveBeenCalled();
    });

    it('says not_found for a notification that is not listed', async () => {
      const { registry, spies } = mount();

      expect(await registry.run(AssistantAction.MarkRead, 'Zeynep')).toMatchObject({ ok: false, error: AssistantActionError.NotFound });
      expect(spies.onMarkOneRead).not.toHaveBeenCalled();
    });
  });

  it('reloads the list on refresh', async () => {
    const { registry, spies } = mount();

    expect(await registry.run(AssistantAction.Refresh)).toMatchObject({ ok: true });
    expect(spies.onReload).toHaveBeenCalledTimes(1);
  });
});
