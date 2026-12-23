/**
 * The in-app notification banner (design-spec.md → "In-app notification banner"): what it says, when it
 * leaves, what pauses it, where a tap goes, and where it never shows.
 */
import { AccessibilityInfo, Platform } from 'react-native';
import { act, type ReactTestInstance } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { configureNotificationBannerStore } from '@application/notifications/banner/notification-banner-store';
import { NotificationEntity } from '@domain/notifications/notification-entity';
import { NotificationBannerHost } from '@presentation/base/widgets/notifications/banner/notification-banner-host';
import { durations } from '@presentation/base/theme';
import { en as t } from '@presentation/i18n/locales/en';

const mockPush = jest.fn();
let mockPathname = '/recipes';
let mockHasTopNavigation = false;

jest.mock('expo-router', () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: mockPush }),
}));
jest.mock('@presentation/base/responsive/use-layout', () => ({
  useLayout: () => ({ hasTopNavigation: mockHasTopNavigation }),
}));
jest.mock('@expo/vector-icons/Ionicons', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  const Icon = (props: { name: string }): React.JSX.Element => <Text>{`icon:${props.name}`}</Text>;
  return Icon;
});

const platform = Platform as { OS: string };
const originalOS = platform.OS;
const SESSION_START = Date.parse('2026-06-01T12:00:00.000Z');
const SECOND = 1000;

const row = (id: string, overrides: Partial<{ type: string; message: string | null; createdOffset: number }> = {}): NotificationEntity => {
  const result = NotificationEntity.create({
    id,
    type: overrides.type ?? 'like',
    senderId: 's',
    senderDisplayName: 'Buse',
    senderPhotoUrl: null,
    recipeId: 'recipe-1',
    recipeTitle: 'Panna Cotta',
    commentId: null,
    draftId: null,
    message: overrides.message ?? null,
    sourcePlatform: null,
    sourceHandle: null,
    read: false,
    createdAt: new Date(SESSION_START + (overrides.createdOffset ?? 1) * SECOND),
  });
  if (!result.ok) throw new Error('fixture invalid');
  return result.value;
};

const mount = () => {
  const bannerStore = configureNotificationBannerStore(() => SESSION_START);
  const markOneRead = jest.fn(async () => undefined);
  const notificationsStore = createStore(() => ({ markOneRead }));
  const view = renderComponent(<NotificationBannerHost />, {
    notificationBannerStore: bannerStore,
    notificationsStore,
  } as never);
  return { bannerStore, markOneRead, view };
};

const offer = async (bannerStore: ReturnType<typeof configureNotificationBannerStore>, ...rows: NotificationEntity[]): Promise<void> => {
  await act(async () => bannerStore.getState().offer(rows));
};

const advance = (ms: number): void => {
  act(() => {
    jest.advanceTimersByTime(ms);
  });
};

/** Calls the handler a node carries, the way the platform would. */
const call = (node: ReactTestInstance | undefined, name: string, ...args: unknown[]): void => {
  const handler = node?.props[name];
  if (typeof handler !== 'function') throw new Error(`no ${name} handler`);
  act(() => {
    handler(...args);
  });
};

const cardOf = (root: ReactTestInstance): ReactTestInstance | undefined =>
  root.findAll((n) => typeof n.props['onAccessibilityAction'] === 'function')[0];

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(SESSION_START + 2 * SECOND);
  mockPush.mockClear();
  mockPathname = '/recipes';
  mockHasTopNavigation = false;
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
  platform.OS = originalOS;
});

describe('notification banner host', () => {
  it('says who did what, with the time, for a like', async () => {
    const { bannerStore, view } = mount();
    await offer(bannerStore, row('a'));

    const lines = textContent(view.root);
    expect(lines).toContain('Buse');
    expect(lines.join(' ')).toContain(`${t.notifications.liked} Panna Cotta`);
    expect(lines).toContain(t.relativeTime.justNow);
  });

  it('puts a comment\'s own words under the body in curly quotes', async () => {
    const { bannerStore, view } = mount();
    await offer(bannerStore, row('c', { type: 'comment', message: 'Lovely' }));

    expect(textContent(view.root)).toContain('\u201CLovely\u201D');
  });

  it('leaves by itself after the visible time', async () => {
    const { bannerStore, view } = mount();
    await offer(bannerStore, row('a'));

    advance(durations.bannerVisible - SECOND);
    expect(bannerStore.getState().banners).toHaveLength(1);

    advance(SECOND + durations.bannerExit + SECOND);
    expect(bannerStore.getState().banners).toHaveLength(0);
    expect(textContent(view.root)).toEqual([]);
  });

  it('stays twice as long with a screen reader on', async () => {
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(true);
    const { bannerStore } = mount();
    await offer(bannerStore, row('a'));

    advance(durations.bannerVisible + SECOND);
    expect(bannerStore.getState().banners).toHaveLength(1);

    advance(durations.bannerVisible + durations.bannerExit + SECOND);
    expect(bannerStore.getState().banners).toHaveLength(0);
  });

  it('pauses while the pointer is over the stack and resumes with the time left', async () => {
    mockHasTopNavigation = true;
    const { bannerStore, view } = mount();
    await offer(bannerStore, row('a'));
    const region = view.root.findAll((n) => n.props['aria-live'] === 'polite')[0];

    advance(SECOND * 2);
    call(region, 'onPointerEnter');
    advance(durations.bannerVisible * 3);
    expect(bannerStore.getState().banners).toHaveLength(1);

    call(region, 'onPointerLeave');
    advance(durations.bannerVisible - SECOND * 2 + durations.bannerExit + SECOND);
    // The animation clock lags a long fake-timer jump by a few frames.
    advance(durations.bannerVisible);
    expect(bannerStore.getState().banners).toHaveLength(0);
  });

  it('opens the notification target and marks it read on a tap', async () => {
    const { bannerStore, markOneRead, view } = mount();
    await offer(bannerStore, row('a'));

    call(cardOf(view.root), 'onPress');

    expect(markOneRead).toHaveBeenCalledWith('a');
    expect(mockPush).toHaveBeenCalledWith('/recipes/recipe-1');
    advance(durations.bannerExit + SECOND);
    expect(bannerStore.getState().banners).toHaveLength(0);
  });

  it('removes the card on the accessibility dismiss action', async () => {
    const { bannerStore, view } = mount();
    await offer(bannerStore, row('a'));

    call(cardOf(view.root), 'onAccessibilityAction', { nativeEvent: { actionName: 'dismiss' } });
    advance(durations.bannerExit + SECOND);

    expect(bannerStore.getState().banners).toHaveLength(0);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('shows nothing on the notifications screen, where the list updates itself', async () => {
    mockPathname = '/notifications';
    const { bannerStore, view } = mount();
    await offer(bannerStore, row('a'));

    expect(textContent(view.root)).toEqual([]);
  });

  it('keeps at most three cards in the wide stack, the newest first', async () => {
    mockHasTopNavigation = true;
    const { bannerStore, view } = mount();
    await offer(bannerStore, row('a', { createdOffset: 1 }));
    await offer(bannerStore, row('b', { createdOffset: 2 }));
    await offer(bannerStore, row('c', { createdOffset: 3 }));
    await offer(bannerStore, row('d', { createdOffset: 4 }));

    expect(bannerStore.getState().banners.map((n) => n.id)).toEqual(['d', 'c', 'b']);
    expect(textContent(view.root).filter((line) => line === 'Buse')).toHaveLength(3);
  });

  it('offers a close button only where a pointer exists', async () => {
    mockHasTopNavigation = true;
    platform.OS = 'ios';
    const touch = mount();
    await offer(touch.bannerStore, row('a'));
    expect(touch.view.root.findAll((n) => n.props['accessibilityLabel'] === t.notifications.bannerDismiss)).toHaveLength(0);

    platform.OS = 'web';
    const pointer = mount();
    await offer(pointer.bannerStore, row('b'));
    expect(pointer.view.root.findAll((n) => n.props['accessibilityLabel'] === t.notifications.bannerDismiss && n.props['accessibilityRole'] === 'button').length).toBeGreaterThan(0);
  });
});
