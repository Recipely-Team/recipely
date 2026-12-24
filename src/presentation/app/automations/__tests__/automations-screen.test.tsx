/**
 * The automations screen: one body per connection state (loading, error with
 * retry, unavailable, locked, rules) and the delete confirmation.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }), usePathname: () => '/automations' }));

import type { UseAutomationsResult } from '@presentation/app/automations/model/use-automations-result';

let mockVm: UseAutomationsResult;
jest.mock('@presentation/app/automations/hooks/use-automations', () => ({ useAutomations: () => mockVm }));

import { NetworkFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import { dmRuleOf } from '@application/instagram/__fixtures__/instagram-fixtures';
import { AutomationsScreen } from '@presentation/app/automations';
import { AutomationsViewKind } from '@presentation/app/automations/model/automations-view-kind';
import { pressByLabel, pressByText, resolvePressStyles, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { t } from '@presentation/i18n';

const vmOf = (over: Partial<UseAutomationsResult> = {}): UseAutomationsResult => ({
  view: AutomationsViewKind.Rules,
  connectionFailure: null,
  onRetryConnection: jest.fn(),
  rules: { status: StoreStatus.Loaded, items: [], page: 1, total: 0, hasMore: false, isLoadingMore: false, moreFailure: null },
  isPaused: false,
  handle: '@mert',
  phase: 'idle',
  connect: jest.fn(),
  onBack: jest.fn(),
  onNew: jest.fn(),
  hasRules: false,
  onStats: jest.fn(),
  onOpen: jest.fn(),
  onToggle: jest.fn(),
  pendingDelete: null,
  isDeleting: false,
  onAskDelete: jest.fn(),
  onConfirmDelete: jest.fn(),
  onCloseDelete: jest.fn(),
  onEndReached: jest.fn(),
  onRetry: jest.fn(),
  ...over,
});

const show = (over: Partial<UseAutomationsResult> = {}) => {
  mockVm = vmOf(over);
  return { vm: mockVm, ...renderComponent(<AutomationsScreen />) };
};

describe('AutomationsScreen', () => {
  it('shows a spinner and no actions while the connection is loading', () => {
    const { root } = show({ view: AutomationsViewKind.Loading });

    expect(textContent(root)).not.toContain(`+ ${t().instagram.newShort}`);
  });

  it('tells the user Instagram is not configured when the feature is unavailable', () => {
    const { root } = show({ view: AutomationsViewKind.Unavailable });

    expect(textContent(root)).toContain(t().errors.instagramNotConfigured.title);
  });

  it('asks to connect when the account is not linked yet', () => {
    const { root, vm } = show({ view: AutomationsViewKind.Locked });

    expect(textContent(root)).toContain(t().instagram.lockedTitle);
    pressByText(root, t().instagram.connect);
    expect(vm.connect).toHaveBeenCalled();
  });

  it('shows the connection failure with a retry', () => {
    const { root, vm } = show({ view: AutomationsViewKind.Error, connectionFailure: new NetworkFailure('x') });

    pressByText(root, t().instagram.tryAgain);

    expect(vm.onRetryConnection).toHaveBeenCalled();
  });

  it('still renders an error view when the failure is unknown', () => {
    const { root } = show({ view: AutomationsViewKind.Error, connectionFailure: null });

    expect(root.findAll((n) => typeof n.props['onPress'] === 'function').length).toBeGreaterThan(0);
  });

  it('offers a first-rule button on an empty list and no stats button', () => {
    const { root, vm } = show();

    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().creatorStats.title)).toHaveLength(0);
    pressByText(root, t().instagram.emptyCta);
    expect(vm.onNew).toHaveBeenCalled();
  });

  it('lists rules, opens one, and shows the stats button once there are rules', () => {
    const rule = dmRuleOf();
    const { root, vm } = show({
      hasRules: true,
      rules: { status: StoreStatus.Loaded, items: [rule], page: 1, total: 1, hasMore: false, isLoadingMore: false, moreFailure: null },
    });

    pressByLabel(root, 'Menemen, tarif');
    pressByText(root, `+ ${t().instagram.newShort}`);

    expect(vm.onOpen).toHaveBeenCalledWith(rule);
    expect(vm.onNew).toHaveBeenCalled();
    pressByLabel(root, t().creatorStats.title);
    expect(vm.onStats).toHaveBeenCalled();
  });

  it('shows the rules error with a retry that reloads the rules', () => {
    const { root, vm } = show({ rules: { status: StoreStatus.Error, failure: new NetworkFailure('x') } });

    pressByText(root, t().instagram.tryAgain);

    expect(vm.onRetry).toHaveBeenCalled();
  });

  it('shows a spinner for the rules while they load', () => {
    const { root } = show({ rules: { status: StoreStatus.Loading } });

    expect(textContent(root)).not.toContain(t().instagram.emptyCta);
  });

  it('asks before deleting a rule and confirms it', () => {
    const { root, vm } = show({ pendingDelete: dmRuleOf() });

    expect(textContent(root)).toContain(t().instagram.deleteQ);
    pressByLabel(root, t().instagram.deleteRule);
    expect(vm.onConfirmDelete).toHaveBeenCalled();
  });

  it('disables creating a rule while the connection is paused', () => {
    const { root } = show({ isPaused: true });

    const locked = root.findAll((n) => n.props['accessibilityRole'] === 'button' && n.props['disabled'] === true);

    expect(locked.length).toBeGreaterThan(0);
  });

  it('offers a retry for a failed next page and asks for more at the end of the list', () => {
    const { root, vm } = show({
      rules: { status: StoreStatus.Loaded, items: [dmRuleOf(), dmRuleOf({ id: 'r2' })], page: 1, total: 9, hasMore: true, isLoadingMore: false, moreFailure: new NetworkFailure('x') },
    });

    pressByText(root, t().errors.retry);
    const list = root.find((n) => typeof n.props['onEndReached'] === 'function');
    (list.props['onEndReached'] as () => void)();

    expect(vm.onEndReached).toHaveBeenCalledTimes(2);
  });

  it('shows the stats entry as a labelled pill on a wide window', () => {
    mockVm = vmOf({ hasRules: true });
    const { root } = renderComponent(inLayout(<AutomationsScreen />));

    expect(textContent(root)).toContain(t().creatorStats.statsButton);
  });

  it('dims the stats button while it is pressed', () => {
    const { root } = show({ hasRules: true });

    const dimmed = resolvePressStyles(root, { pressed: true });

    expect(dimmed.length).toBeGreaterThan(0);
  });
});
