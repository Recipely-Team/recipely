/**
 * The activity screen of one automation: the list of attempts, an empty state,
 * the failure retry and the way back to editing the rule.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }), usePathname: () => '/automations/activity' }));

import type { UseAutomationActivityResult } from '@presentation/app/automations/activity/model/use-automation-activity-result';

let mockVm: UseAutomationActivityResult;
jest.mock('@presentation/app/automations/activity/hooks/use-automation-activity', () => ({ useAutomationActivity: () => mockVm }));

import { NetworkFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import { dmRuleOf } from '@application/instagram/__fixtures__/instagram-fixtures';
import { DmSendStatus } from '@domain/instagram/activity/dm-send-status';
import AutomationActivityScreen from '@presentation/app/automations/activity';
import { SendFilter } from '@presentation/app/automations/activity/model/send-filter';
import { pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';
import { pinDate } from '@presentation/base/test-support/clock/pin-date';

pinDate();

const send = { id: 's1', commenterUsername: 'ayse_k', commentText: 'tarif', status: DmSendStatus.Sent, reason: null, publicReplied: false, createdAt: new Date() };
const loadedSends = (isLoadingMore = false, moreFailure: NetworkFailure | null = null) => ({
  status: StoreStatus.Loaded as typeof StoreStatus.Loaded,
  items: [send],
  page: 1,
  total: 1,
  hasMore: false,
  isLoadingMore,
  moreFailure,
});

const vmOf = (over: Partial<UseAutomationActivityResult> = {}): UseAutomationActivityResult => ({
  opened: { status: StoreStatus.Loaded, rule: dmRuleOf() },
  sends: loadedSends(),
  shown: [send],
  filter: SendFilter.All,
  isPaused: false,
  setFilter: jest.fn(),
  onBack: jest.fn(),
  onEdit: jest.fn(),
  onToggle: jest.fn(),
  onEndReached: jest.fn(),
  onRetry: jest.fn(),
  ...over,
});

const show = (over: Partial<UseAutomationActivityResult> = {}) => {
  mockVm = vmOf(over);
  return { vm: mockVm, ...renderComponent(<AutomationActivityScreen />) };
};

describe('AutomationActivityScreen', () => {
  it('lists the sends and explains that failures never block the comment', () => {
    const { root } = show();

    expect(textContent(root).join(' ')).toContain('@ayse_k');
    expect(textContent(root)).toContain(t().instagram.failNote);
  });

  it('says there is no activity yet when the list is empty', () => {
    const { root } = show({ shown: [], sends: { ...loadedSends(), items: [], total: 0 } });

    expect(textContent(root)).toContain(t().instagram.noActivity);
  });

  it('shows a spinner, not the empty text, while the sends load', () => {
    const { root } = show({ shown: [], sends: { status: StoreStatus.Loading } });

    expect(textContent(root)).not.toContain(t().instagram.noActivity);
  });

  it('shows the failure and retries when the sends fail to load', () => {
    const { root, vm } = show({ sends: { status: StoreStatus.Error, failure: new NetworkFailure('x') } });

    pressByText(root, t().instagram.tryAgain);

    expect(vm.onRetry).toHaveBeenCalled();
  });

  it('shows the failure when the rule itself fails to open', () => {
    const { root, vm } = show({ opened: { id: 'r1', status: StoreStatus.Error, failure: new NetworkFailure('x') } });

    pressByText(root, t().instagram.tryAgain);

    expect(vm.onRetry).toHaveBeenCalled();
  });

  it('goes to editing the rule from the Edit pill', () => {
    const { root, vm } = show();

    pressByText(root, t().instagram.edit);

    expect(vm.onEdit).toHaveBeenCalled();
  });

  it('retries a failed next page and loads more at the end of the list', () => {
    const { root, vm } = show({ sends: loadedSends(false, new NetworkFailure('x')) });

    pressByText(root, t().errors.retry);
    (root.find((n) => typeof n.props['onEndReached'] === 'function').props['onEndReached'] as () => void)();

    expect(vm.onEndReached).toHaveBeenCalledTimes(2);
  });
});
