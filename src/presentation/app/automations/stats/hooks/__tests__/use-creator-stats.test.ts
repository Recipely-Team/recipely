/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { back: jest.fn(), replace: jest.fn(), push: jest.fn(), canGoBack: jest.fn(() => true) };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useFocusEffect: (run: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(run, [run]),
}));
const mockLayout = { width: 400 };
jest.mock('@presentation/base/responsive/use-layout', () => ({ useLayout: () => mockLayout }));
const mockConnect = { phase: 'idle', connect: jest.fn() };
jest.mock('@presentation/base/hooks/instagram/use-instagram-connect', () => ({ useInstagramConnect: () => mockConnect }));

import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { StatsRange } from '@domain/instagram/stats/stats-range';
import { RoutePaths } from '@presentation/base/constants';
import { spacing } from '@presentation/base/theme';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { StatsViewKind } from '@presentation/app/automations/stats/model/stats-view-kind';
import { useCreatorStats } from '@presentation/app/automations/stats/hooks/use-creator-stats';

const offline = new NetworkFailure('offline');
const linked = (over: Record<string, unknown> = {}) => ({
  status: StoreStatus.Loaded,
  connection: { isConnected: true, isAvailable: true, displayHandle: '@recipely', ...over },
});
const statsOf = (posts: number, matched: number) => ({ status: StoreStatus.Loaded, stats: { posts: Array.from({ length: posts }, (_, i) => ({ ruleId: `r${i}` })), totals: { matched } } });

const mount = (connection: unknown = linked(), state: unknown = statsOf(2, 5), range: number = StatsRange.Week) => {
  const instagram = { load: jest.fn(async () => undefined) };
  const stats = { load: jest.fn(async () => undefined), setRange: jest.fn() };
  const instagramStore = createStore(() => ({ connection, ...instagram }));
  const creatorStatsStore = createStore(() => ({ range, byRange: { [range]: state }, ...stats }));
  const hook = renderHookIn(useCreatorStats, { instagramStore, creatorStatsStore } as unknown as Partial<ApplicationStores>);
  return { hook, instagram, stats };
};

describe('useCreatorStats', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLayout.width = 400;
    mockRouter.canGoBack.mockReturnValue(true);
  });

  describe('which view the page shows', () => {
    it.each([
      ['a link that could not be read', { status: StoreStatus.Error, failure: offline }, undefined, StatsViewKind.Error],
      ['stats that failed to load', linked(), { status: StoreStatus.Error, failure: offline }, StatsViewKind.Error],
      ['a link not read yet', { status: StoreStatus.Loading }, undefined, StatsViewKind.Loading],
      ['a feature that is switched off', linked({ isAvailable: false }), undefined, StatsViewKind.Unavailable],
      ['an account that is not linked', linked({ isConnected: false }), undefined, StatsViewKind.Locked],
      ['stats still loading', linked(), { status: StoreStatus.Loading }, StatsViewKind.Loading],
      ['an account with no automation yet', linked(), statsOf(0, 0), StatsViewKind.NoAutomations],
      ['automations that matched no comment yet', linked(), statsOf(2, 0), StatsViewKind.NoSends],
      ['automations with matches', linked(), statsOf(2, 9), StatsViewKind.Stats],
    ])('for %s', (_name, connection, state, view) => {
      expect(mount(connection, state).hook.current.view).toBe(view);
    });

    it('carries the failure of the link before that of the stats', () => {
      const { hook } = mount({ status: StoreStatus.Error, failure: offline }, { status: StoreStatus.Error, failure: new NetworkFailure('other') });

      expect(hook.current.failure).toBe(offline);
    });
  });

  describe('loading', () => {
    it('reads the link on focus, and the stats for the range once linked', () => {
      const { instagram, stats } = mount();

      expect(instagram.load).toHaveBeenCalled();
      expect(stats.load).toHaveBeenCalledWith(StatsRange.Week);
    });

    it('asks for no stats while the account is not linked', () => {
      const { stats } = mount(linked({ isConnected: false }));

      expect(stats.load).not.toHaveBeenCalled();
    });

    it('retries the link when that is what failed, and the stats when they are', () => {
      const broken = mount({ status: StoreStatus.Error, failure: offline });
      broken.instagram.load.mockClear();
      broken.hook.current.onRetry();
      expect(broken.instagram.load).toHaveBeenCalledTimes(1);
      expect(broken.stats.load).not.toHaveBeenCalled();

      const noStats = mount(linked(), { status: StoreStatus.Error, failure: offline }, StatsRange.Month);
      noStats.stats.load.mockClear();
      noStats.hook.current.onRetry();
      expect(noStats.stats.load).toHaveBeenCalledWith(StatsRange.Month);
    });
  });

  describe('the range picker', () => {
    it.each([
      [StatsRange.Week, StatsRange.Month],
      [StatsRange.Month, StatsRange.Quarter],
      [StatsRange.Quarter, null],
    ])('after %s days the next range is %s', (range, next) => {
      expect(mount(linked(), statsOf(1, 1), range).hook.current.nextRange).toBe(next);
    });

    it('changes the range through the store', () => {
      const { hook, stats } = mount();

      hook.current.setRange(StatsRange.Quarter);

      expect(stats.setRange).toHaveBeenCalledWith(StatsRange.Quarter);
    });
  });

  describe('layout and account', () => {
    it('fits the content to a narrow window minus the page padding', () => {
      mockLayout.width = 400;

      expect(mount().hook.current.contentWidth).toBe(400 - spacing.lg * 2);
    });

    it('caps the content on a wide window', () => {
      mockLayout.width = 3000;

      expect(mount().hook.current.contentWidth).toBe(960 - spacing.lg * 2);
    });

    it('shows the linked handle, or none before the link is read', () => {
      expect(mount().hook.current.handle).toBe('@recipely');
      expect(mount({ status: StoreStatus.Loading }).hook.current.handle).toBeNull();
    });
  });

  describe('navigation', () => {
    it('goes back when it can, and to Automations when opened cold', () => {
      const { hook } = mount();

      hook.current.onBack();
      expect(mockRouter.back).toHaveBeenCalled();

      mockRouter.canGoBack.mockReturnValue(false);
      hook.current.onBack();
      expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.automations);
    });

    it('opens a post, creates an automation and views the automations', () => {
      const { hook } = mount();

      hook.current.onOpenPost('r1');
      hook.current.onCreate();
      hook.current.onViewAutomations();

      expect(mockRouter.push).toHaveBeenNthCalledWith(1, RoutePaths.automationActivity('r1'));
      expect(mockRouter.push).toHaveBeenNthCalledWith(2, RoutePaths.automationEdit);
      expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.automations);
    });
  });
});
