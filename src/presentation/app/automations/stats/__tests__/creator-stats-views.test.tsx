/** Each face of the creator-stats screen: the hook decides the view, the screen draws the face and wires its one action. */
import { ActivityIndicator } from 'react-native';
import { NetworkFailure } from '@core/failure';
import { statsOf } from '@application/instagram/__fixtures__/instagram-fixtures';
import { StatsRange } from '@domain/instagram/stats/stats-range';
import { InstagramConnectPhase } from '@presentation/base/widgets/instagram/instagram-connect-phase';
import { CreatorStatsScreen } from '@presentation/app/automations/stats';
import { StatsViewKind } from '@presentation/app/automations/stats/model/stats-view-kind';
import type { UseCreatorStatsResult } from '@presentation/app/automations/stats/model/use-creator-stats-result';
import { pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

let mockVm: UseCreatorStatsResult;
jest.mock('@presentation/app/automations/stats/hooks/use-creator-stats', () => ({ useCreatorStats: (): UseCreatorStatsResult => mockVm }));
jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn(), push: jest.fn(), replace: jest.fn(), canGoBack: () => true }), useLocalSearchParams: () => ({}) }));

const vmOf = (overrides: Partial<UseCreatorStatsResult>): UseCreatorStatsResult => ({
  view: StatsViewKind.Stats,
  stats: statsOf(),
  failure: null,
  range: StatsRange.Month,
  nextRange: StatsRange.Quarter,
  handle: '@chef',
  contentWidth: 400,
  phase: InstagramConnectPhase.Idle,
  connect: jest.fn(),
  setRange: jest.fn(),
  onBack: jest.fn(),
  onOpenPost: jest.fn(),
  onCreate: jest.fn(),
  onViewAutomations: jest.fn(),
  onRetry: jest.fn(),
  ...overrides,
});

const mount = (overrides: Partial<UseCreatorStatsResult>) => {
  mockVm = vmOf(overrides);
  return { ...renderComponent(<CreatorStatsScreen />), vm: mockVm };
};

describe('CreatorStatsScreen faces', () => {
  it('asks to connect Instagram when none is linked, and offers no range switch', () => {
    const { root } = mount({ view: StatsViewKind.Locked, stats: null });

    expect(textContent(root)).toContain(t().creatorStats.locked);
    expect(textContent(root)).not.toContain(t().creatorStats.range7);
  });

  it('says Instagram is not configured on this server', () => {
    const { root } = mount({ view: StatsViewKind.Unavailable, stats: null });

    expect(textContent(root)).toContain(t().errors.instagramNotConfigured.title);
  });

  it('shows the failure with a retry that reloads', () => {
    const { root, vm } = mount({ view: StatsViewKind.Error, stats: null, failure: new NetworkFailure('offline') });

    expect(textContent(root)).toContain(t().creatorStats.errorBody);
    pressByText(root, t().creatorStats.tryAgain);
    expect(vm.onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows a spinner rather than an empty error when the failure is not known yet', () => {
    const { root } = mount({ view: StatsViewKind.Error, stats: null, failure: null });

    expect(textContent(root)).not.toContain(t().creatorStats.errorBody);
    expect(root.findAllByType(ActivityIndicator)).toHaveLength(1);
  });

  it('shows a skeleton while loading, with the range switch already usable', () => {
    const { root } = mount({ view: StatsViewKind.Loading, stats: null });

    expect(textContent(root)).toContain(t().creatorStats.range30);
  });

  it('shows a skeleton when the view says stats but they have not arrived', () => {
    const { root } = mount({ view: StatsViewKind.Stats, stats: null });

    expect(textContent(root)).not.toContain(t().creatorStats.byPost);
  });

  it('shows a skeleton when a quiet range has no stats yet', () => {
    const { root } = mount({ view: StatsViewKind.NoSends, stats: null });

    expect(textContent(root)).not.toContain(t().creatorStats.noSendsBody);
  });

  it('offers the next longer range for a quiet one, with the follower trend under it', () => {
    const { root, vm } = mount({ view: StatsViewKind.NoSends, range: StatsRange.Week, nextRange: StatsRange.Month });

    expect(textContent(root)).toContain(t().creatorStats.followers);
    pressByText(root, t().creatorStats.showDays.replace('{n}', '30'));
    expect(vm.setRange).toHaveBeenCalledWith(StatsRange.Month);
  });

  it('switches the range from the tabs', () => {
    const { root, vm } = mount({});

    pressByText(root, t().creatorStats.range7);

    expect(vm.setRange).toHaveBeenCalledWith(StatsRange.Week);
  });

  it('offers to create the first automation when there is none', () => {
    const { root, vm } = mount({ view: StatsViewKind.NoAutomations, stats: null });

    pressByText(root, t().creatorStats.emptyCta);

    expect(vm.onCreate).toHaveBeenCalledTimes(1);
  });
});
