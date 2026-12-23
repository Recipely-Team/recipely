/**
 * The in-app notification banner (design-spec.md → "In-app notification banner"): what it says, when it
 * leaves, what pauses it, where a tap goes, and where it never shows.
 */
import { AccessibilityInfo, Platform, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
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
const mockPathListeners = new Set<() => void>();
const setPathname = (next: string): void => {
  mockPathname = next;
  act(() => mockPathListeners.forEach((listener) => listener()));
};

jest.mock('expo-router', () => ({
  usePathname: () => {
    const { useSyncExternalStore } = jest.requireActual<typeof import('react')>('react');
    return useSyncExternalStore(
      (listener) => {
        mockPathListeners.add(listener);
        return () => mockPathListeners.delete(listener);
      },
      () => mockPathname,
    );
  },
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

type BannerStore = ReturnType<typeof configureNotificationBannerStore>;

/** The first page of a session is only a baseline; it shows nothing. */
const baseline = (bannerStore: BannerStore): void => bannerStore.getState().offer([]);

const mount = () => {
  const bannerStore = configureNotificationBannerStore();
  baseline(bannerStore);
  const markOneRead = jest.fn(async () => undefined);
  const notificationsStore = createStore(() => ({ markOneRead }));
  const view = renderComponent(<NotificationBannerHost />, {
    notificationBannerStore: bannerStore,
    notificationsStore,
  } as never);
  return { bannerStore, markOneRead, view };
};

const offer = async (bannerStore: BannerStore, ...rows: NotificationEntity[]): Promise<void> => {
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

  // Regression: the hover flag lived on the always-mounted host, so a card closed under the pointer
  // (no pointer-leave ever fires) left every later banner paused for good.
  it('times a new banner out after the last card left under the pointer', async () => {
    mockHasTopNavigation = true;
    const { bannerStore, view } = mount();
    await offer(bannerStore, row('a'));
    call(view.root.findAll((n) => n.props['aria-live'] === 'polite')[0], 'onPointerEnter');

    call(cardOf(view.root), 'onPress');
    advance(durations.bannerExit + SECOND);
    expect(bannerStore.getState().banners).toHaveLength(0);

    await offer(bannerStore, row('b', { createdOffset: 2 }));
    advance(durations.bannerVisible + durations.bannerExit + SECOND);
    advance(durations.bannerVisible);
    expect(bannerStore.getState().banners).toHaveLength(0);
  });

  // Regression: leaving /notifications let the page's own load() offer rows the user had just read.
  it('drops held banners when the notifications list opens and adds none while it is open', async () => {
    const { bannerStore, view } = mount();
    await offer(bannerStore, row('a'));

    setPathname('/notifications');
    expect(bannerStore.getState().banners).toHaveLength(0);
    await offer(bannerStore, row('b', { createdOffset: 2 }));
    setPathname('/recipes');

    expect(bannerStore.getState().banners).toHaveLength(0);
    expect(textContent(view.root)).toEqual([]);
  });

  it('shows banners again for rows that arrive after the list was left', async () => {
    const { bannerStore } = mount();
    setPathname('/notifications');
    setPathname('/recipes');
    await offer(bannerStore, row('c', { createdOffset: 3 }));

    expect(bannerStore.getState().banners.map((n) => n.id)).toEqual(['c']);
  });

  it('closes the newest card on Escape', async () => {
    mockHasTopNavigation = true;
    const { bannerStore, view } = mount();
    await offer(bannerStore, row('a', { createdOffset: 1 }));
    await offer(bannerStore, row('b', { createdOffset: 2 }));

    call(view.root.findAll((n) => n.props['aria-live'] === 'polite')[0], 'onKeyDown', { nativeEvent: { key: 'Escape' } });

    expect(bannerStore.getState().banners.map((n) => n.id)).toEqual(['a']);
  });

  it('promotes the next card on a phone when the one in front leaves', async () => {
    const { bannerStore, view } = mount();
    await offer(bannerStore, row('a', { createdOffset: 1, type: 'follow' }));
    await offer(bannerStore, row('b', { createdOffset: 2 }));
    // Only the newest is a card; the older one is an edge beneath it.
    expect(textContent(view.root).filter((line) => line === 'Buse')).toHaveLength(1);
    expect(textContent(view.root).join(' ')).toContain(t.notifications.liked);

    call(cardOf(view.root), 'onAccessibilityAction', { nativeEvent: { actionName: 'dismiss' } });
    advance(durations.bannerExit + SECOND);

    expect(bannerStore.getState().banners.map((n) => n.id)).toEqual(['a']);
    expect(textContent(view.root).join(' ')).not.toContain(t.notifications.liked);
    expect(textContent(view.root)).toContain('Buse');
  });

  it('removes the card after a swipe past a third of its width, and keeps it after a short drag', async () => {
    const { bannerStore, view } = mount();
    await offer(bannerStore, row('a'));
    const surface = (): ReactTestInstance | undefined => view.root.findAll((n) => typeof n.props['onResponderRelease'] === 'function')[0];
    const touches = (x: number, y: number, at: number) => ({
      touchHistory: {
        numberActiveTouches: 1,
        indexOfSingleActiveTouch: 0,
        mostRecentTimeStamp: at,
        touchBank: [{ touchActive: true, startPageX: 0, startPageY: 0, startTimeStamp: 0, currentPageX: x, currentPageY: y, currentTimeStamp: at, previousPageX: 0, previousPageY: 0, previousTimeStamp: 0 }],
      },
    });
    const drag = (dx: number, dy: number): void => {
      call(surface(), 'onResponderGrant', touches(0, 0, 0));
      call(surface(), 'onResponderMove', touches(dx, dy, 1000));
      call(surface(), 'onResponderRelease', touches(dx, dy, 1000));
    };

    drag(10, 0);
    advance(durations.bannerExit + SECOND);
    expect(bannerStore.getState().banners).toHaveLength(1);

    drag(0, -400);
    advance(durations.bannerExit + SECOND);
    expect(bannerStore.getState().banners).toHaveLength(0);
  });

  it('fades instead of sliding with reduce motion on', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    // An earlier spy on the screen reader may outlive its test; pin it so the timer is the plain one.
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
    const { bannerStore, view } = mount();
    await offer(bannerStore, row('a'));
    const translate = (): number => {
      const card = view.root.findAll((n) => n.props['accessibilityLiveRegion'] === 'polite')[0];
      // Animated values serialise to what they currently resolve to.
      const style = JSON.parse(JSON.stringify(StyleSheet.flatten(card?.props['style'] as StyleProp<ViewStyle>))) as { transform: Record<string, number>[] };
      return Object.values(style.transform[0] ?? {})[0] ?? NaN;
    };

    expect(Math.abs(translate())).toBe(0);
    advance(durations.bannerVisible);
    // The animation clock lags a long fake-timer jump, so the fade is stepped through.
    advance(durations.imageFade + SECOND);
    advance(durations.imageFade + SECOND);
    expect(bannerStore.getState().banners).toHaveLength(0);
  });
});
